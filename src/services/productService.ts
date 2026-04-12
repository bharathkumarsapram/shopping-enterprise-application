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

  static async bulkAddProducts(products: { name: string; price: number; image_url?: string; stock?: number }[]) {
    const newProducts: Product[] = products.map(p => ({
      id: uuidv4(),
      name: p.name,
      price: p.price,
      image_url: p.image_url,
      stock: p.stock ?? 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      sync_status: 'pending_insert'
    }));

    await db.transaction('rw', db.products, db.sync_queue, async () => {
      await db.products.bulkAdd(newProducts);
      
      const syncTasks = newProducts.map(product => ({
        id: uuidv4(),
        entity: 'products' as const,
        operation: 'INSERT' as const,
        payload: product,
        created_at: new Date().toISOString(),
        status: 'pending' as const,
        retry_count: 0
      }));

      await db.sync_queue.bulkAdd(syncTasks);
    });

    syncEngine.syncNow();
    return newProducts;
  }

  static async updateProduct(id: string, updates: Partial<Product>) {
    const product = await db.products.get(id);
    if (!product) throw new Error("Product not found");

    const updatedProduct = {
      ...product,
      ...updates,
      updated_at: new Date().toISOString(),
      sync_status: 'pending_update' as const
    };

    await db.transaction('rw', db.products, db.sync_queue, async () => {
      await db.products.put(updatedProduct);
      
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
    return updatedProduct;
  }

  static async deleteProduct(id: string) {
    const product = await db.products.get(id);
    if (!product) throw new Error("Product not found");

    await db.transaction('rw', db.products, db.sync_queue, async () => {
      await db.products.delete(id);
      
      await db.sync_queue.add({
        id: uuidv4(),
        entity: 'products',
        operation: 'DELETE',
        payload: { id },
        created_at: new Date().toISOString(),
        status: 'pending',
        retry_count: 0
      });
    });

    syncEngine.syncNow();
  }
}
