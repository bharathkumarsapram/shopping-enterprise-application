import Dexie, { type EntityTable } from 'dexie';

export type SyncStatus = 'synced' | 'pending_insert' | 'pending_update' | 'pending_delete';

export interface Product {
  id: string;
  name: string;
  price: number;
  image_url?: string;
  stock: number;
  shop_id?: string;
  created_at: string;
  updated_at: string;
  sync_status: SyncStatus;
}

export interface Sale {
  id: string;
  product_id: string;
  quantity: number;
  total_price: number;
  created_at: string;
  sync_status: SyncStatus;
}

export interface StockEntry {
  id: string;
  product_id: string;
  quantity_added: number;
  created_at: string;
  sync_status: SyncStatus;
}

export interface SyncQueueTask {
  id: string;
  entity: 'products' | 'sales' | 'stock_entries';
  operation: 'INSERT' | 'UPDATE' | 'DELETE';
  payload: Product | Sale | StockEntry | (Record<string, unknown> & { id?: string });
  created_at: string;
  status: 'pending' | 'failed';
  retry_count: number;
}

const db = new Dexie('ShopManagementDB') as Dexie & {
  products: EntityTable<Product, 'id'>,
  sales: EntityTable<Sale, 'id'>,
  stock_entries: EntityTable<StockEntry, 'id'>,
  sync_queue: EntityTable<SyncQueueTask, 'id'>
};

// Declare schema
db.version(1).stores({
  products: 'id, name, sync_status', // id is primary key
  sales: 'id, product_id, created_at, sync_status',
  stock_entries: 'id, product_id, created_at, sync_status',
  sync_queue: 'id, entity, status, created_at'
});

export { db };
