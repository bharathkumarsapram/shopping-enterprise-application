# Task List – Product Deletion Edge‑Case Handling

## 1️⃣ UI – New Dialog Component
- **File:** `src/components/views/products/ClearInventoryDialog.tsx`
- Create a shadcn **Dialog** component.
  - Props: `open: boolean`, `onOpenChange: (open: boolean) => void`, `product: Product`, `onClearSuccess: () => void`.
  - Show current stock, warning text, and **Clear Inventory** button.
  - On confirm: call `await ProductService.clearInventory(product.id)` then invoke `onClearSuccess`.
  - Styling should follow existing dark/light theme.

## 2️⃣ Service Layer Enhancements
- **File:** `src/services/productService.ts`
  1. Add `static async clearInventory(productId: string)`:
     - Fetch product, set `stock = 0`.
     - Update Dexie record with `sync_status: 'pending_update'`.
     - Add a sync‑queue task for the product update.
  2. Add `static async markPendingSyncTasksFailed(productId: string)`:
     - Query `db.sync_queue.where('entity').anyOf(['stock_entries', 'sales']).filter(task => (task.payload as any)?.product_id === productId).delete()` or update status to `failed`.
  3. Update `deleteProduct(id)`:
     - Check for existing sales (`await db.sales.where('product_id').equals(id).count()`).
     - If sales > 0 → throw error / return false (UI will disable button).
     - Call `await this.clearInventory(id)` to ensure stock is zero.
     - Delete the product record (`await db.products.delete(id)`).
     - Add a `DELETE` sync‑queue task for the product.
     - Call `await this.markPendingSyncTasksFailed(id)` to clean up pending tasks.

## 3️⃣ UI – Products Page Adjustments
- **File:** `src/app/(dashboard)/products/page.tsx`
  1. Import `ClearInventoryDialog`.
  2. Use `useLiveQuery` to fetch **sales** and build a `Set<string>` of product IDs that have sales.
  3. Pass `hasSales` flag to `ProductList` / `ProductCard`.
  4. Update `handleDelete`:
     - If product has sales → do nothing (button disabled already).
     - If product stock > 0 → open `ClearInventoryDialog`.
     - Else → call `ProductService.deleteProduct(id)` directly.
  5. Add state for dialog (`selectedProductForClear`, `isClearDialogOpen`).

## 4️⃣ UI – Product Card Modification
- **File:** `src/components/views/products/ProductCard.tsx`
  - Add new prop `hasSales?: boolean`.
  - Disable the Delete button (`disabled={hasSales}`) and optionally show a tooltip "Product has sales – cannot delete".
  - Adjust button styling for disabled state.

## 5️⃣ Sync Engine Adjustments
- **File:** `src/core/sync/syncEngine.ts`
  1. When processing a `DELETE` for a product:
     - Before the Supabase delete, call a helper that:
       * Marks any pending `stock_entries` or `sales` sync‑queue tasks referencing the product as `failed` and removes them.
       * Leaves existing `stock_entries` untouched (historical data).
  2. Ensure the engine does not attempt to delete dependent `stock_entries` on Supabase (remove that logic if present).

## 6️⃣ Tests
- **Unit Tests** for `ProductService.clearInventory` and `deleteProduct` (mock Dexie).
- **Integration Test** for the full UI flow (can be manual but add a Cypress test skeleton).

## 7️⃣ Documentation
- Update `README.md` and developer docs with the new deletion workflow, UI description, and sync considerations.

## 8️⃣ Final Verification
- Run `npm test`.
- Manual UI test: try deleting a product with stock & sales, ensure modal appears / button disabled.
- Offline/online sync test to confirm no errors.

---
*All steps are atomic and ordered to allow incremental commits and easy rollback.*
