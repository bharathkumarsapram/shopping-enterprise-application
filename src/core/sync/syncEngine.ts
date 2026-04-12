import { Table } from 'dexie';
import { db, SyncQueueTask } from '../db/dexie';
import { supabase } from '../supabase/client';
import { getErrorMessage } from '@/lib/utils';

class SyncEngine {
  private isSyncing = false;

  async syncNow() {
    if (this.isSyncing || typeof navigator !== 'undefined' && !navigator.onLine) {
      return;
    }

    this.isSyncing = true;
    try {
      const pendingTasks = await db.sync_queue
        .where('status').equals('pending')
        .sortBy('created_at');

      for (const task of pendingTasks) {
        await this.processTask(task);
      }
    } catch (error: unknown) {
      console.error('Sync failed', getErrorMessage(error));
    } finally {
      this.isSyncing = false;
    }
  }

  private async processTask(task: SyncQueueTask) {
    try {
      const { entity, operation, payload } = task;
      let error = null;

      if (operation === 'INSERT') {
        const { error: sbError } = await supabase.from(entity).insert(payload);
        error = sbError;
      } else if (operation === 'UPDATE') {
        const { error: sbError } = await supabase.from(entity).update(payload).eq('id', payload.id);
        error = sbError;
      } else if (operation === 'DELETE') {
        const { error: sbError } = await supabase.from(entity).delete().eq('id', payload.id);
        error = sbError;
      }

      if (error) {
        throw new Error(error.message);
      }

      // Mark as synced locally
      await db.transaction('rw', db.sync_queue, db[task.entity] as Table<any, any>, async () => {
        // Remove from queue
        await db.sync_queue.delete(task.id);
        // Update entity status
        if (operation !== 'DELETE') {
          const dbEntity: any = db[task.entity];
          await dbEntity.update(payload.id, { sync_status: 'synced' });
        }
      });
    } catch (error: unknown) {
      console.error(`Task ${task.id} failed:`, getErrorMessage(error));
      await db.sync_queue.update(task.id, {
        retry_count: task.retry_count + 1,
        status: task.retry_count >= 5 ? 'failed' : 'pending'
      });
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
