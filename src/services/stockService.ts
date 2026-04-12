import { v4 as uuidv4 } from 'uuid';
import { db, StockEntry } from '../core/db/dexie';
import { syncEngine } from '../core/sync/syncEngine';

export class StockService {
  static async addStock(product_id: string, quantity_added: number) {
    const entryId = uuidv4();
    const stockEntry: StockEntry = {
      id: entryId,
      product_id,
      quantity_added,
      created_at: new Date().toISOString(),
      sync_status: 'pending_insert'
    };

    await db.transaction('rw', db.stock_entries, db.products, db.sync_queue, async () => {
      // 1. Get current product
      const product = await db.products.get(product_id);
      if (!product) {
        throw new Error("Product not found");
      }

      // 2. Add History
      await db.stock_entries.add(stockEntry);

      // 3. Update Product Stock
      const updatedProduct = {
        ...product,
        stock: product.stock + quantity_added,
        updated_at: new Date().toISOString(),
        sync_status: 'pending_update' as const
      };
      await db.products.put(updatedProduct);

      // 4. Queue Syncs
      await db.sync_queue.add({
        id: uuidv4(),
        entity: 'stock_entries',
        operation: 'INSERT',
        payload: stockEntry,
        created_at: new Date().toISOString(),
        status: 'pending',
        retry_count: 0
      });

      await db.sync_queue.add({
        id: uuidv4(),
        entity: 'products',
        operation: 'UPDATE',
        payload: updatedProduct,
        created_at: new Date().toISOString(),
        status: 'pending',
        retry_count: 0
      });
    });

    syncEngine.syncNow();
    return stockEntry;
  }
}
