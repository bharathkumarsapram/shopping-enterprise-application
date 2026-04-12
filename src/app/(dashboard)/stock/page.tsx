"use client";

import { useState, useEffect } from "react";
import { Package, Plus } from "lucide-react";
import { StockService } from "@/services/stockService";
import { ProductService } from "@/services/productService";
import { Product } from "@/core/db/dexie";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { getErrorMessage } from "@/lib/utils";

export default function StockPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [quantity, setQuantity] = useState("");

  const loadProducts = async () => {
    const data = await ProductService.getAllProducts();
    setProducts(data);
  };

  useEffect(() => {
    ProductService.getAllProducts().then(data => {
      setProducts(data);
    });
  }, []);

  const handleStockAdd = async (e: React.SubmitEvent) => {
    e.preventDefault();
    if (!selectedProductId || !quantity) return;

    try {
      await StockService.addStock(selectedProductId, parseInt(quantity));
      setIsOpen(false);
      setQuantity("");
      setSelectedProductId("");
      loadProducts();
    } catch (err: unknown) {
      alert("Error: " + getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Stock Management</h2>

        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger className="inline-flex h-9 items-center justify-center rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-teal-700 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50">
            <Plus className="mr-2 h-4 w-4" /> Add Stock
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Inventory</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleStockAdd} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="product">Select Product</Label>
                <select
                  id="product"
                  className="w-full flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  value={selectedProductId}
                  onChange={e => setSelectedProductId(e.target.value)}
                  required
                >
                  <option value="" disabled>Select a product...</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name} (Current: {p.stock})</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="quantity">Quantity to Add</Label>
                <Input id="quantity" type="number" min="1" value={quantity} onChange={e => setQuantity(e.target.value)} required />
              </div>
              <Button type="submit" className="w-full bg-teal-600 hover:bg-teal-700">Add Inventory</Button>
            </form>
          </DialogContent>
        </Dialog>

      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map(product => (
          <Card key={product.id} className="overflow-hidden">
            <CardContent className="p-6 flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className={`p-3 rounded-full ${product.stock < 10 ? 'bg-amber-100 text-amber-600' : 'bg-teal-100 text-teal-600'}`}>
                  <Package className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">{product.name}</h3>
                  <p className="text-sm text-slate-500">Current Inventory</p>
                </div>
              </div>
              <div className="text-3xl font-bold">
                {product.stock}
              </div>
            </CardContent>
          </Card>
        ))}

        {products.length === 0 && (
          <div className="col-span-full py-12 text-center text-slate-500 bg-white rounded-lg border border-dashed">
            No products available. Add products first to manage stock.
          </div>
        )}
      </div>
    </div>
  );
}
