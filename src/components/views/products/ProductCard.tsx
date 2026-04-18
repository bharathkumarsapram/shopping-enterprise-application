"use client";

import { Package as PackageIcon, Trash2, Edit } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/currency";
import { Product, db } from "@/core/db/dexie";
import { useLiveQuery } from "dexie-react-hooks";

interface ProductCardProps {
  product: Product;
  onEdit: (product: Product) => void;
  onDelete: (id: string) => void;
  hasSales?: boolean;
}

export function ProductCard({ product, onEdit, onDelete, hasSales }: ProductCardProps) {
  const category = useLiveQuery(() => product.category_id ? db.categories.get(product.category_id) : undefined, [product.category_id]);

  return (
    <Card className="overflow-hidden group hover:shadow-md transition-shadow">
      <div className="h-48 bg-slate-100 relative overflow-hidden">
        {product.image_url ? (
          <img 
            src={product.image_url} 
            alt={product.name} 
            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300" 
            onError={(e) => (e.currentTarget.src = "/placeholder.png")} 
          />
        ) : (
          <div className="h-full w-full flex items-center justify-center text-slate-300">
            <PackageIcon className="h-12 w-12" />
          </div>
        )}
        
        {product.sync_status !== "synced" && (
          <div className="absolute top-2 right-2 bg-amber-100 text-amber-700 text-[10px] px-2 py-1 rounded-full font-medium shadow-sm border border-amber-200">
            Offline
          </div>
        )}

        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
          <Button 
            variant="secondary" 
            size="sm" 
            onClick={() => onEdit(product)}
            className="h-8 w-8 p-0"
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button 
            variant="destructive" 
            size="sm" 
            onClick={() => onDelete(product.id)}
            disabled={hasSales}
            className="h-8 w-8 p-0"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <CardContent className="p-4">
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-semibold text-slate-800 line-clamp-1" title={product.name}>{product.name}</h3>
          <span className="font-bold text-teal-600">{formatCurrency(product.price)}</span>
        </div>
        
        {category && (
          <div className="mb-2 flex flex-wrap gap-1">
            <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10">
              {category.name}
            </span>
            {product.subcategory && (
              <span className="inline-flex items-center rounded-full bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-inset ring-slate-500/10">
                {product.subcategory}
              </span>
            )}
          </div>
        )}

        <div className="flex items-center text-xs text-slate-500">
          <PackageIcon className="h-3 w-3 mr-1" />
          <span>Stock: {product.stock || 0} units</span>
        </div>
      </CardContent>
    </Card>
  );
}
