"use client";

import { useState, useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { ProductService } from "@/services/productService";
import { CategoryService } from "@/services/categoryService";
import { db, Product } from "@/core/db/dexie";

// Modular Components
import { ProductList } from "@/components/views/products/ProductList";
import { AddProductDialog } from "@/components/views/products/AddProductDialog";
import { EditProductDialog } from "@/components/views/products/EditProductDialog";
import { BulkAddDialog } from "@/components/views/products/BulkAddDialog";
import { ImportExcelDialog } from "@/components/views/products/ImportExcelDialog";
import { ClearInventoryDialog } from "@/components/views/products/ClearInventoryDialog";

export default function ProductsPage() {
  const products = useLiveQuery(() => db.products.toArray()) || [];
  const sales = useLiveQuery(() => db.sales.toArray()) || [];
  const salesIds = new Set(sales.map(s => s.product_id));

  useEffect(() => {
    CategoryService.getAllCategories().catch(console.error);
  }, []);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isClearDialogOpen, setIsClearDialogOpen] = useState(false);
  const [selectedProductForClear, setSelectedProductForClear] = useState<Product | null>(null);

  const handleEditClick = (product: Product) => {
    setEditingProduct(product);
    setIsEditOpen(true);
  };

  const handleDelete = async (id: string) => {
    const product = products.find(p => p.id === id);
    if (!product) return;
    if (product.stock > 0) {
      setSelectedProductForClear(product);
      setIsClearDialogOpen(true);
      return;
    }
    if (confirm('Are you sure you want to delete this product?')) {
      try {
        await ProductService.deleteProduct(id);
        toast.success('Product deleted successfully');
      } catch {
        toast.error('Failed to delete product');
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Products</h2>
          <p className="text-slate-500">Manage your inventory and stock levels with offline-first synchronization.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ImportExcelDialog 
            open={isImportOpen} 
            onOpenChange={setIsImportOpen} 
            onSuccess={() => {}} 
          />
          
          <BulkAddDialog 
            open={isBulkOpen} 
            onOpenChange={setIsBulkOpen} 
            onSuccess={() => {}} 
          />

          <AddProductDialog 
            open={isAddOpen} 
            onOpenChange={setIsAddOpen} 
            onSuccess={() => {}} 
          />
        </div>
      </div>

      <ProductList 
        products={products} 
        onEdit={handleEditClick} 
        onDelete={handleDelete} 
        salesIds={salesIds} 
      />

      <EditProductDialog 
        product={editingProduct}
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        onSuccess={() => {}}
      />

      <ClearInventoryDialog
        open={isClearDialogOpen}
        onOpenChange={setIsClearDialogOpen}
        product={selectedProductForClear}
        onSuccess={() => {
          setSelectedProductForClear(null);
        }}
      />
    </div>
  );
}
