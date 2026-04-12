"use client";

import { useEffect, useState } from "react";
import { CopyPlus, PackageSearch, Activity, DollarSign } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SalesService } from "@/services/salesService";
import { ProductService } from "@/services/productService";
import { getErrorMessage } from "@/lib/utils";

export default function DashboardPage() {
  const [salesTotal, setSalesTotal] = useState(0);
  const [salesCount, setSalesCount] = useState(0);
  const [productsCount, setProductsCount] = useState(0);

  useEffect(() => {
    // Load local stats
    const fetchStats = async () => {
      try {
        const todaySales = await SalesService.getTodaysSales();
        const totalAmount = todaySales.reduce((acc, sale) => acc + sale.total_price, 0);
        setSalesTotal(totalAmount);
        setSalesCount(todaySales.length);

        const products = await ProductService.getAllProducts();
        setProductsCount(products.length);
      } catch (err: unknown) {
        console.error("Failed to load dashboard stats", getErrorMessage(err));
      }
    };
    fetchStats();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Overview</h2>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md border-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">Today&apos;s Revenue</CardTitle>
            <DollarSign className="w-5 h-5 opacity-75" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">${salesTotal.toFixed(2)}</div>
            <p className="text-xs opacity-75 mt-1">Total revenue recorded today</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">Sales Count</CardTitle>
            <Activity className="w-4 h-4 text-slate-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{salesCount}</div>
            <p className="text-xs text-slate-500 mt-1">Number of transactions today</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
            <PackageSearch className="w-4 h-4 text-slate-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{productsCount}</div>
            <p className="text-xs text-slate-500 mt-1">Available in catalog</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-dashed border-2 bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer flex items-center justify-center p-6">
          <div className="text-center flex flex-col items-center">
            <CopyPlus className="h-8 w-8 text-slate-400 mb-2" />
            <span className="font-medium text-slate-600">Quick Actions</span>
          </div>
        </Card>
      </div>

      {/* Add more beautiful charts or lists here */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity (Offline Cache)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-slate-500 text-center py-10">
            Activity history will be fully populated during sync.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
