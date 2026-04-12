"use client";

import { useState, useEffect } from "react";
import { Plus, Package as PackageIcon } from "lucide-react";
import { ProductService } from "@/services/productService";
import { Product } from "@/core/db/dexie";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");

  const loadProducts = async () => {
    const data = await ProductService.getAllProducts();
    setProducts(data);
  };

  useEffect(() => {
    ProductService.getAllProducts().then(data => {
      setProducts(data);
    });
  }, []);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !price) return;
    
    await ProductService.addProduct(name, parseFloat(price));
    setIsOpen(false);
    setName("");
    setPrice("");
    loadProducts();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Products</h2>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger className="inline-flex h-9 items-center justify-center rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-teal-700 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50">
              <Plus className="mr-2 h-4 w-4" /> Add Product (Offline Mode)
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Product</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="name">Product Name</Label>
                <Input id="name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Premium Coffee Beans" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">Price ($)</Label>
                <Input id="price" type="number" step="0.01" value={price} onChange={e => setPrice(e.target.value)} placeholder="0.00" required />
              </div>
              <Button type="submit" className="w-full bg-teal-600 hover:bg-teal-700">Create Product</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {products.map(product => (
          <Card key={product.id} className="overflow-hidden group hover:shadow-md transition-all">
            <div className="h-40 bg-slate-100 flex items-center justify-center">
              <PackageIcon className="h-12 w-12 text-slate-300" />
            </div>
            <CardContent className="p-4">
              <h3 className="font-semibold text-lg line-clamp-1">{product.name}</h3>
              <div className="flex justify-between items-center mt-2">
                <span className="text-teal-600 font-bold">${product.price.toFixed(2)}</span>
                <span className="bg-slate-100 text-slate-600 text-xs px-2 py-1 rounded-full">
                  Stock: {product.stock}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
        {products.length === 0 && (
          <div className="col-span-full py-12 text-center text-slate-500 bg-white rounded-lg border border-dashed">
            No products found. Start by adding one while offline!
          </div>
        )}
      </div>
    </div>
  );
}
