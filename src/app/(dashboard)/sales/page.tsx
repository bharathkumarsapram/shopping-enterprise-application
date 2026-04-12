"use client";

import { useState, useEffect } from "react";
import { DollarSign, CheckCircle } from "lucide-react";
import { SalesService } from "@/services/salesService";
import { ProductService } from "@/services/productService";
import { Product } from "@/core/db/dexie";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getErrorMessage } from "@/lib/utils";

export default function SalesPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [success, setSuccess] = useState(false);

  const loadProducts = async () => {
    const data = await ProductService.getAllProducts();
    setProducts(data);
  };

  useEffect(() => {
    ProductService.getAllProducts().then(data => {
      setProducts(data);
    });
  }, []);

  const handleSale = async () => {
    if (!selectedProduct) return;
    try {
      await SalesService.makeSale(selectedProduct.id, quantity, selectedProduct.price * quantity);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
      loadProducts();
      setSelectedProduct(null);
      setQuantity(1);
    } catch (err: unknown) {
      alert("Error: " + getErrorMessage(err));
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Point of Sale</h2>
        <p className="text-slate-500">Record a sale instantly, even offline.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Product Selection */}
        <div className="space-y-4 border-r border-slate-200 pr-8">
          <h3 className="text-xl font-semibold">Select Product</h3>
          <div className="grid grid-cols-2 gap-3 max-h-[500px] overflow-y-auto pr-2">
            {products.filter(p => p.stock > 0).map(product => (
              <Card 
                key={product.id} 
                className={`cursor-pointer transition-all ${selectedProduct?.id === product.id ? 'border-teal-500 ring-2 ring-teal-100 bg-teal-50' : 'hover:border-teal-300'}`}
                onClick={() => setSelectedProduct(product)}
              >
                <CardContent className="p-4 flex flex-col items-center justify-center text-center space-y-2">
                  <span className="font-medium">{product.name}</span>
                  <span className="text-teal-600 font-bold">${product.price.toFixed(2)}</span>
                  <span className="text-xs text-slate-500">{product.stock} in stock</span>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Checkout Cart */}
        <div>
          <Card className="shadow-lg border-0 bg-white">
            <CardContent className="p-6 space-y-6">
              <h3 className="text-xl font-semibold flex items-center mb-4"><DollarSign className="w-5 h-5 mr-2 text-teal-600"/> Current Sale</h3>
              
              {selectedProduct ? (
                <>
                  <div className="flex justify-between items-center py-4 border-y border-slate-100">
                    <span className="font-medium text-lg">{selectedProduct.name}</span>
                    <span className="text-lg">${selectedProduct.price.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex items-center space-x-4">
                    <span className="text-sm font-medium text-slate-500">Quantity</span>
                    <div className="flex w-full px-2 items-center space-x-2">
                        <Button variant="outline" onClick={() => setQuantity(Math.max(1, quantity - 1))}>-</Button>
                        <Input type="number" min="1" max={selectedProduct.stock} className="text-center w-20" value={quantity} readOnly />
                        <Button variant="outline" onClick={() => setQuantity(Math.min(selectedProduct.stock, quantity + 1))}>+</Button>
                    </div>
                  </div>

                  <div className="flex justify-between text-2xl font-bold pt-4">
                    <span>Total:</span>
                    <span className="text-teal-600">${(selectedProduct.price * quantity).toFixed(2)}</span>
                  </div>

                  <Button size="lg" className="w-full bg-teal-600 hover:bg-teal-700 text-lg py-6" onClick={handleSale}>
                    Complete Sale
                  </Button>
                </>
              ) : (
                <div className="py-12 text-center text-slate-400">
                  Select a product to start the sale
                </div>
              )}

              {success && (
                <div className="mt-4 p-4 bg-teal-50 text-teal-700 rounded-md flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 mr-2"/> Sale recorded successfully!
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
