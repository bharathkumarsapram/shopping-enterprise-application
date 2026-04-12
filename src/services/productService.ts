import { v4 as uuidv4 } from 'uuid';
import { db, Product } from '../core/db/dexie';
import { syncEngine } from '../core/sync/syncEngine';

export class ProductService {
  static async getAllProducts(): Promise<Product[]> {
    return await db.products.toArray();
  }

  static async getProductById(id: string): Promise<Product | undefined> {
    return await db.products.get(id);
  }

  static async addProduct(name: string, price: number, image_url?: string) {
    const newProduct: Product = {
      id: uuidv4(),
      name,
      price,
      image_url,
      stock: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      sync_status: 'pending_insert'
    };

    await db.transaction('rw', db.products, db.sync_queue, async () => {
      await db.products.add(newProduct);
      
      await db.sync_queue.add({
        id: uuidv4(),
        entity: 'products',
        operation: 'INSERT',
        payload: newProduct,
        created_at: new Date().toISOString(),
        status: 'pending',
        retry_count: 0
      });
    });

    syncEngine.syncNow();
    return newProduct;
  }
}
