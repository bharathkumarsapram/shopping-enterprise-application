"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { ProductService } from "@/services/productService";
import { db, Product } from "@/core/db/dexie";

// Modular Components
import { ProductList } from "@/components/views/products/ProductList";
import { AddProductDialog } from "@/components/views/products/AddProductDialog";
import { EditProductDialog } from "@/components/views/products/EditProductDialog";
import { BulkAddDialog } from "@/components/views/products/BulkAddDialog";
import { ImportExcelDialog } from "@/components/views/products/ImportExcelDialog";

export default function ProductsPage() {
  const products = useLiveQuery(() => db.products.toArray()) || [];
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const handleEditClick = (product: Product) => {
    setEditingProduct(product);
    setIsEditOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this product?")) {
      try {
        await ProductService.deleteProduct(id);
        toast.success("Product deleted successfully");
      } catch {
        toast.error("Failed to delete product");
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
      />

      <EditProductDialog 
        product={editingProduct}
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        onSuccess={() => {}}
      />
    </div>
  );
}
