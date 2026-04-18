"use client";

import { Download, FileSpreadsheet } from "lucide-react";
import * as XLSX from "xlsx";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ProductService } from "@/services/productService";

import { db } from "@/core/db/dexie";

interface ExcelImportItem {
  name: string;
  price: string | number;
  stock: string | number;
  category?: string;
  subcategory?: string;
  image?: string;
}

interface ImportExcelDialogProps {
  onSuccess: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ImportExcelDialog({ onSuccess, open, onOpenChange }: ImportExcelDialogProps) {
  const handleDownloadTemplate = () => {
    const template = [
      { name: "Sample Product", price: 10.99, stock: 100, category: "Staples & Grains", subcategory: "Rice", image: "https://i.ibb.co/..." },
      { name: "Another Item", price: 5.5, stock: 50, category: "Snacks & Namkeen", subcategory: "Chips", image: "" },
    ];
    const ws = XLSX.utils.json_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Products");
    XLSX.writeFile(wb, "product_template.xlsx");
    toast.success("Template downloaded!");
  };

  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      file.arrayBuffer().then(async (buffer) => {
        try {
          const data = new Uint8Array(buffer);
          const workbook = XLSX.read(data, { type: "array" });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet) as ExcelImportItem[];

          const categories = await db.categories.toArray();

          const validatedProducts = jsonData.map((item: ExcelImportItem) => {
            const catName = String(item.category || "").trim();
            const cat = categories.find(c => c.name.toLowerCase() === catName.toLowerCase());
            return {
              name: String(item.name || "").trim(),
              price: Number.parseFloat(String(item.price)) || 0,
              stock: Number.parseInt(String(item.stock), 10) || 0,
              category_id: cat?.id,
              subcategory: String(item.subcategory || "").trim(),
              image_url: String(item.image || "").trim(),
            };
          }).filter(p => p.name && p.price > 0);

          if (validatedProducts.length === 0) {
            toast.error("No valid products found in Excel sheet");
            return;
          }

          await ProductService.bulkAddProducts(validatedProducts);
          toast.success(`Successfully imported ${validatedProducts.length} products`);
          onOpenChange(false);
          onSuccess();
        } catch (error) {
          toast.error("Error parsing Excel file. Please use the template.");
          console.error(error);
        }
      }).catch(err => {
        console.error("Error reading file:", err);
        toast.error("Failed to read file");
      });
    }
  };

  return (
    <div className="flex gap-2">
      <Button variant="outline" onClick={handleDownloadTemplate}>
        <Download className="mr-2 h-4 w-4" /> Template
      </Button>

      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogTrigger render={<Button variant="outline" className="border-teal-600 text-teal-600 hover:bg-teal-50" />}>
            <FileSpreadsheet className="mr-2 h-4 w-4" /> Import Excel
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Import Products from Excel</DialogTitle>
          </DialogHeader>
          <div className="py-6 flex flex-col items-center justify-center border-2 border-dashed rounded-lg space-y-4">
            <FileSpreadsheet className="h-12 w-12 text-slate-300" />
            <div className="text-center">
              <p className="text-sm text-slate-600">Upload your product sheet (.xlsx or .csv)</p>
              <p className="text-xs text-slate-400 mt-1">Include an `image` column with the imgbb link</p>
            </div>
            <Input type="file" accept=".xlsx, .xls, .csv" onChange={handleImportExcel} className="max-w-xs" />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
