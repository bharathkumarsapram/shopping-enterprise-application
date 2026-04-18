# Product Deletion Edge Case Handling Plan

## Goal Description

When a user attempts to delete a product that already has inventory (stock) associated with it, the current behavior simply deletes the product. This can lead to data inconsistencies, orphaned stock entries, and a poor user experience. The goal is to implement a robust workflow that:

1. Detects if a product has any inventory (stock count > 0 or related `stock_entries`).
2. Shows a modal prompting the user with options to:
   - **Clear Inventory**: Reset the product's stock to 0 and optionally delete related `stock_entries`.
   - **Proceed with Deletion**: Only after clearing inventory.
3. Handles the deletion safely in both the local Dexie DB and during sync with Supabase, ensuring dependent records (sales, stock entries) are considered.
4. Identify and document other similar edge cases across the app.

---

## User Review Required

> [!IMPORTANT]
> Please review the proposed changes and confirm the desired UX flow for the inventory‑clearance modal:
> - Should the modal automatically clear **all** related `stock_entries` when the user clicks *Clear Inventory*?
> - Do you want a separate confirmation step after clearing inventory before final deletion?
> - Preferred button labels and styling (e.g., *Clear Inventory & Delete* vs. two-step process).

---

## Open Questions

> [!WARNING]
> - **Cascade Deletion**: Should deleting a product also automatically delete its associated `stock_entries` in the database, or should we keep them for historical purposes?
> - **Pending Sync Queue**: How should we handle pending sync tasks (`sync_queue`) that reference the product being deleted? Should we purge them or mark them as failed?
> - **Sales References**: If there are existing `sales` records referencing the product, should we prevent deletion entirely, or allow it with a warning?
> - **UI Consistency**: Do you want the modal to follow the existing design system (shadcn UI) and theme (dark/light) used elsewhere?

---

## Proposed Changes

### UI Components

- **[NEW]** `ClearInventoryDialog` component (shadcn Dialog) that:
  - Displays current stock quantity.
  - Provides *Clear Inventory* button which sets product stock to `0` and deletes associated `stock_entries` locally.
  - After clearing, optionally proceeds to delete the product.
  - Uses Tailwind/modern styling to match dashboard aesthetics.

- **[MODIFY]** `ProductsPage` in `src/app/(dashboard)/products/page.tsx`:
  - Update `handleDelete` to first check `product.stock` and `stock_entries`.
  - If inventory exists, open `ClearInventoryDialog` instead of direct deletion.

### Service Layer

- **[MODIFY]** `ProductService` (`src/services/productService.ts`):
  - Add `static async clearInventory(productId: string)` that:
    - Sets product stock to `0` and updates `sync_status` to `pending_update`.
    - Deletes all `stock_entries` for that product (or marks them as deleted).
  - Ensure this operation creates appropriate sync queue tasks.

- **[MODIFY]** `StockService` (if exists) to provide a method for bulk deleting stock entries.

### Sync Engine Adjustments (`src/core/sync/syncEngine.ts`)

- When processing a `DELETE` for a product, ensure dependent `stock_entries` are also deleted **first** to avoid foreign‑key conflicts.
- Add logic to purge/mark pending sync tasks that reference the deleted product (both `stock_entries` and `sales`).

### Database Schema (`src/core/db/dexie.ts`)

- No schema changes required, but verify that cascade‑like deletions are handled in Dexie (use `where('product_id').equals(id).delete()`).

### Tests & Validation

- Add unit tests for `clearInventory` ensuring stock resets and entries removed.
- Add integration test for the deletion flow:
  1. Create product with stock.
  2. Attempt delete → modal appears.
  3. Clear inventory → product deleted successfully.

### Documentation

- Update README / developer docs to describe the new deletion workflow and sync considerations.

---

## Verification Plan

### Automated Tests

- Run existing test suite (`npm test` or `npm run test` if configured) after adding new tests.
- Verify that `ProductService.deleteProduct` now fails when stock > 0 unless inventory is cleared.

### Manual Verification

1. **UI Test**: Open the Products page, add a product with a non‑zero stock, click delete, ensure the modal appears with correct information.
2. **Clear Inventory**: Click *Clear Inventory* and confirm stock resets to 0 and product is removed.
3. **Sync Test**: After deletion, toggle offline/online mode and ensure sync engine processes the delete and any related stock entry deletions without errors.
4. **Edge Cases**:
   - Attempt deletion when there are pending sync tasks for the product.
   - Attempt deletion when sales reference the product – verify appropriate warning or prevention.

---

**Next Steps**:
- Await user clarification on open questions.
- Upon approval, create task list (`task.md`) and proceed with implementation.
