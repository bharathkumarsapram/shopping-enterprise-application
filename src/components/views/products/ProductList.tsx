"use client";

import { Package as PackageIcon } from "lucide-react";
import { Product } from "@/core/db/dexie";
import { Card, CardContent } from "@/components/ui/card";
import { ProductCard } from "./ProductCard";

interface ProductListProps {
  products: Product[];
  onEdit: (product: Product) => void;
  onDelete: (id: string) => void;
  salesIds?: Set<string>;
}

export function ProductList({ products, onEdit, onDelete, salesIds }: ProductListProps) {
  if (products.length === 0) {
    return (
      <Card className="py-12">
        <CardContent className="flex flex-col items-center justify-center text-slate-400">
          <PackageIcon className="h-12 w-12 mb-4 opacity-20" />
          <p>No products found. Add your first product to get started.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {products.map((product) => (
        <ProductCard 
          key={product.id} 
          product={product} 
          onEdit={onEdit} 
          onDelete={onDelete} 
          hasSales={salesIds?.has(product.id)}
        />
      ))}
    </div>
  );
}
