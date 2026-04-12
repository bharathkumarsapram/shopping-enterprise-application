import { Table } from 'dexie';
import { db, SyncQueueTask, Product, Sale, StockEntry } from '../db/dexie';
import { supabase } from '../supabase/client';
import { getErrorMessage } from '@/lib/utils';

class SyncEngine {
  public isSyncing = false;

  async getPendingCount() {
    return await db.sync_queue.where('status').equals('pending').count();
  }

  async syncNow() {
    // Always reset stuck flag – can get stuck on hot-reload in dev
    if (this.isSyncing) {
      console.warn('SyncEngine: Already syncing, skipping duplicate call.');
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      console.warn('SyncEngine: Offline, skipping sync.');
      return;
    }

    this.isSyncing = true;
    console.log('SyncEngine: Starting sync...');

    try {
      // Step 1: Unblock deadlocked chains.
      // If a sale/stock_entry is waiting for a product that has a FAILED insert,
      // reset the product insert to 'pending' so the full chain can retry.
      await this.unblockFailedDependencies();

      // Step 2: Fetch pending tasks sorted by entity priority:
      // products FIRST, then stock_entries, then sales.
      // This ensures dependencies are satisfied in the right order.
      const ENTITY_PRIORITY: Record<string, number> = {
        products: 0,
        stock_entries: 1,
        sales: 2,
      };

      const pendingTasks = await db.sync_queue
        .where('status').equals('pending')
        .sortBy('created_at');

      pendingTasks.sort(
        (a, b) => (ENTITY_PRIORITY[a.entity] ?? 0) - (ENTITY_PRIORITY[b.entity] ?? 0)
      );

      console.log(`SyncEngine: Found ${pendingTasks.length} pending task(s).`);

      if (pendingTasks.length === 0) {
        console.log('SyncEngine: Nothing to sync.');
        return;
      }

      for (const task of pendingTasks) {
        console.log(`SyncEngine: Processing task [${task.id}] – ${task.operation} on ${task.entity}`);
        const success = await this.processTask(task);
        if (!success) {
          console.warn(`SyncEngine: Paused at task [${task.id}]. Remaining tasks will wait.`);
          break;
        }
      }
    } catch (error: unknown) {
      console.error('SyncEngine: Sync process crashed:', getErrorMessage(error));
    } finally {
      this.isSyncing = false;
      console.log('SyncEngine: Sync cycle complete.');
    }
  }

  /**
   * Finds any product INSERT tasks that are 'failed' and resets them to 'pending'
   * so that dependent sales/stock_entries are no longer permanently blocked.
   */
  private async unblockFailedDependencies() {
    const failedProductInserts = await db.sync_queue
      .where('status').equals('failed')
      .filter(t => t.entity === 'products' && t.operation === 'INSERT')
      .toArray();

    if (failedProductInserts.length > 0) {
      console.warn(
        `SyncEngine: Resetting ${failedProductInserts.length} failed product INSERT(s) to 'pending' to unblock dependents.`
      );
      for (const task of failedProductInserts) {
        await db.sync_queue.update(task.id, { status: 'pending', retry_count: 0 });
      }
    }
  }

  /**
   * Returns false if the task has an unmet dependency and should be deferred.
   * Returns true if the task is safe to process.
   */
  private async checkDependency(task: SyncQueueTask): Promise<boolean> {
    const { entity, payload } = task;
    if (entity !== 'stock_entries' && entity !== 'sales') return true;

    const product_id = (payload as { product_id?: string }).product_id;
    if (!product_id) return true; // malformed — skip check

    const product = await db.products.get(product_id);
    if (!product) {
      console.warn(`SyncEngine: Dependency missing: product ${product_id} not found locally.`);
      return false;
    }

    const blockingTask = await db.sync_queue
      .where('entity').equals('products')
      .filter(
        t => t.operation === 'INSERT' &&
        (t.payload as { id: string }).id === product_id &&
        (t.status === 'pending' || t.status === 'failed')
      )
      .first();

    if (blockingTask) {
      console.warn(
        `SyncEngine: Deferred ${entity} ${payload.id}: ` +
        `product ${product_id} INSERT is '${blockingTask.status}'. Waiting.`
      );
      return false;
    }

    // No blocking task — product was already synced. Fix stale status if needed.
    if (product.sync_status === 'pending_insert') {
      console.warn(`SyncEngine: Fixing stale sync_status for product ${product_id}.`);
      await db.products.update(product_id, { sync_status: 'synced' });
    }

    return true;
  }

  private async processTask(task: SyncQueueTask): Promise<boolean> {
    try {
      const { entity, operation, payload } = task;

      // 0. Check dependencies (e.g. Sales/Stock need a synced Product first)
      const dependencyMet = await this.checkDependency(task);
      if (!dependencyMet) return false;

      console.log(`Syncing ${operation} on ${entity}...`, payload.id);
      
      // Strip local-only fields before sending to Supabase
      const supabasePayload = { ...(payload as Record<string, unknown>) };
      delete supabasePayload.sync_status;
      
      let error = null;

      if (operation === 'INSERT') {
        const { error: sbError } = await supabase.from(entity).insert(supabasePayload);
        error = sbError;
      } else if (operation === 'UPDATE') {
        const { error: sbError } = await supabase.from(entity).update(supabasePayload).eq('id', payload.id);
        error = sbError;
      } else if (operation === 'DELETE') {
        const { error: sbError } = await supabase.from(entity).delete().eq('id', payload.id);
        error = sbError;
      }

      if (error) {
        // Handle "Already Exists" (Unique Violation) - this record likely synced partially before a network drop
        if (error.code === '23505' && operation === 'INSERT') {
          console.info(`Record ${payload.id} already exists on Supabase. Treating as success locally.`);
          // Proceed to mark as synced below
        } else {
          throw new Error(`Supabase error [${error.code}]: ${error.message} (${error.details || 'no details'})`);
        }
      }

      // Mark as synced locally
      await db.transaction('rw', db.sync_queue, db[task.entity], async () => {
        // Remove from queue
        await db.sync_queue.delete(task.id);
        // Update entity status
        if (operation !== 'DELETE') {
          const dbEntity = db[task.entity] as Table<Product | Sale | StockEntry, string>;
          await dbEntity.update(payload.id as string, { sync_status: 'synced' });
        }
      });

      console.log(`Successfully synced ${entity} ${payload.id}`);
      return true;
    } catch (error: unknown) {
      const msg = getErrorMessage(error);
      console.error(`Task ${task.id} (${task.entity} ${task.operation}) failed:`, msg);
      
      await db.sync_queue.update(task.id, {
        retry_count: task.retry_count + 1,
        status: task.retry_count >= 5 ? 'failed' : 'pending'
      });
      
      return false;
    }
  }

  startListening() {
    if (globalThis.window !== undefined) {
      globalThis.window.addEventListener('online', () => {
        console.log('Online! Triggering sync...');
        this.syncNow();
      });
    }
  }
}

export const syncEngine = new SyncEngine();
