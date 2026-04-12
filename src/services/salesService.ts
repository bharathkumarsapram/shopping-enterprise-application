import { v4 as uuidv4 } from 'uuid';
import { db, Sale, Product } from '../core/db/dexie';
import { syncEngine } from '../core/sync/syncEngine';

export class SalesService {
  static async makeSale(product_id: string, quantity: number, total_price: number) {
    const saleId = uuidv4();
    const newSale: Sale = {
      id: saleId,
      product_id,
      quantity,
      total_price,
      created_at: new Date().toISOString(),
      sync_status: 'pending_insert'
    };

    await db.transaction('rw', db.sales, db.products, db.sync_queue, async () => {
      // 1. Check stock
      const product = await db.products.get(product_id);
      if (!product || product.stock < quantity) {
        throw new Error("Not enough stock");
      }

      // 2. Reduce local stock
      const newStock = product.stock - quantity;
      const updatedProduct = { ...product, stock: newStock, updated_at: new Date().toISOString(), sync_status: 'pending_update' as const };
      await db.products.put(updatedProduct);

      // 3. Record Sale
      await db.sales.add(newSale);

      // 4. Queue Syncs
      await db.sync_queue.add({
        id: uuidv4(),
        entity: 'sales',
        operation: 'INSERT',
        payload: newSale,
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
    return newSale;
  }

  static async getTodaysSales(): Promise<Sale[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return await db.sales.filter(s => new Date(s.created_at) >= today).toArray();
  }
}
