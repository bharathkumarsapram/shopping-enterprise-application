"use client";

import { useEffect, useState } from "react";
import { CopyPlus, PackageSearch, Activity, IndianRupee, RefreshCw } from "lucide-react";
import { formatCurrency } from "@/lib/currency";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SalesService } from "@/services/salesService";
import { ProductService } from "@/services/productService";
import { getErrorMessage, cn } from "@/lib/utils";
import { syncEngine } from "@/core/sync/syncEngine";
import { db } from "@/core/db/dexie";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";

export default function DashboardPage() {
  const [salesTotal, setSalesTotal] = useState(0);
  const [salesCount, setSalesCount] = useState(0);
  const [productsCount, setProductsCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);

  const pendingSyncCount = useLiveQuery(
    () => db.sync_queue.where('status').equals('pending').count(),
    []
  ) ?? 0;

  const handleSync = async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      toast.error("You are offline. Please connect to the internet to sync.");
      return;
    }

    if (pendingSyncCount === 0) {
      toast.info("All data is up to date.");
      return;
    }

    setIsSyncing(true);
    const toastId = toast.loading("Syncing data to cloud...");
    
    try {
      await syncEngine.syncNow();
      
      // Since syncNow might stop if a task fails, we check again
      const remainingCount = await db.sync_queue.where('status').equals('pending').count();
      
      if (remainingCount === 0) {
        toast.success("All data synced successfully!", { id: toastId });
      } else {
        toast.warning(`Sync partially completed. ${remainingCount} items remaining.`, { id: toastId });
      }
    } catch (error) {
      toast.error(`Sync failed: ${getErrorMessage(error)}`, { id: toastId });
    } finally {
      setIsSyncing(false);
    }
  };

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
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Overview</h2>
          <p className="text-muted-foreground">Welcome back to your shop dashboard.</p>
        </div>
        
        <div className="flex items-center gap-3">
          {pendingSyncCount > 0 && (
            <div className="text-xs font-medium px-2.5 py-1 bg-amber-100 text-amber-800 rounded-full animate-pulse border border-amber-200">
              {pendingSyncCount} items pending sync
            </div>
          )}
          
          <Button 
            onClick={handleSync} 
            disabled={isSyncing}
            variant="outline"
            className={cn(
              "shadow-sm transition-all",
              pendingSyncCount > 0 && "border-amber-500 text-amber-700 hover:bg-amber-50 hover:text-amber-800"
            )}
          >
            <RefreshCw className={cn("w-4 h-4 mr-2", isSyncing && "animate-spin")} />
            {isSyncing ? "Syncing..." : "Sync Now"}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md border-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">Today&apos;s Revenue</CardTitle>
            <IndianRupee className="w-5 h-5 opacity-75" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{formatCurrency(salesTotal)}</div>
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
