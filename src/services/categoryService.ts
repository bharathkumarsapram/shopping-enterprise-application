import { v4 as uuidv4 } from 'uuid';
import { db, Category } from '../core/db/dexie';
import { syncEngine } from '../core/sync/syncEngine';
import { CATEGORIES as INITIAL_CATEGORIES } from '../constants/categories';

export class CategoryService {
  static async getAllCategories(): Promise<Category[]> {
    let categories = await db.categories.toArray();
    
    // Cleanup duplicates based on name
    const nameMap = new Set<string>();
    const duplicateIds: string[] = [];
    
    for (const category of categories) {
      if (nameMap.has(category.name)) {
        duplicateIds.push(category.id);
      } else {
        nameMap.add(category.name);
      }
    }
    
    if (duplicateIds.length > 0) {
      await db.transaction('rw', db.categories, db.sync_queue, async () => {
        await db.categories.bulkDelete(duplicateIds);
        const syncTasks = await db.sync_queue.toArray();
        const tasksToDelete = syncTasks
          .filter(t => t.payload?.id && duplicateIds.includes(t.payload.id))
          .map(t => t.id);
        if (tasksToDelete.length > 0) {
          await db.sync_queue.bulkDelete(tasksToDelete);
        }
      });
      categories = await db.categories.toArray();
    }

    // Seed database if empty
    if (categories.length === 0) {
      const newCategories = INITIAL_CATEGORIES.map(c => ({
        id: uuidv4(),
        name: c.name,
        subcategories: c.subcategories,
        created_at: new Date().toISOString(),
        sync_status: 'pending_insert' as const
      }));

      await db.transaction('rw', db.categories, db.sync_queue, async () => {
        // Prevent race conditions (e.g. from React Strict Mode)
        const count = await db.categories.count();
        if (count > 0) return;

        await db.categories.bulkAdd(newCategories);
        
        const syncTasks = newCategories.map(category => ({
          id: uuidv4(),
          entity: 'categories' as const,
          operation: 'INSERT' as const,
          payload: category,
          created_at: new Date().toISOString(),
          status: 'pending' as const,
          retry_count: 0
        }));

        await db.sync_queue.bulkAdd(syncTasks);
      });

      categories = await db.categories.toArray();
      syncEngine.syncNow();
    }

    return categories;
  }

  static async addCategory(name: string, subcategories: string[] = []) {
    const newCategory: Category = {
      id: uuidv4(),
      name,
      subcategories,
      created_at: new Date().toISOString(),
      sync_status: 'pending_insert'
    };

    await db.transaction('rw', db.categories, db.sync_queue, async () => {
      await db.categories.add(newCategory);
      
      await db.sync_queue.add({
        id: uuidv4(),
        entity: 'categories',
        operation: 'INSERT',
        payload: newCategory,
        created_at: new Date().toISOString(),
        status: 'pending',
        retry_count: 0
      });
    });

    syncEngine.syncNow();
    return newCategory;
  }
}
