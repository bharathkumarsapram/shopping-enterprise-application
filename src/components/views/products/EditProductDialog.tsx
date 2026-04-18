"use client";

import { ImageIcon, ExternalLink } from "lucide-react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ProductService } from "@/services/productService";
import { Product } from "@/core/db/dexie";
import { toast } from "sonner";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/core/db/dexie";
import { Combobox } from "@/components/ui/combobox";

const ProductSchema = Yup.object().shape({
  name: Yup.string()
    .min(2, "Name is too short")
    .max(50, "Name is too long")
    .required("Product name is required"),
  price: Yup.number()
    .positive("Price must be a positive number")
    .required("Price is required"),
  stock: Yup.number()
    .min(0, "Stock cannot be negative")
    .integer("Stock must be a whole number")
    .required("Stock quantity is required"),
  image: Yup.string()
    .url("Please enter a valid URL (e.g. https://i.ibb.co/...)")
    .optional(),
  category_id: Yup.string().optional(),
  subcategory: Yup.string().optional(),
});

interface EditProductDialogProps {
  product: Product | null;
  onSuccess: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditProductDialog({ product, onSuccess, open, onOpenChange }: EditProductDialogProps) {
  const categories = useLiveQuery(() => db.categories.toArray()) || [];

  if (!product) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Product</DialogTitle>
        </DialogHeader>
        <Formik
          initialValues={{ 
            name: product.name, 
            price: product.price, 
            stock: product.stock,
            image: product.image_url || "",
            category_id: product.category_id || "",
            subcategory: product.subcategory || ""
          }}
          validationSchema={ProductSchema}
          onSubmit={async (values) => {
            try {
              await ProductService.updateProduct(product.id, {
                name: values.name,
                price: Number.parseFloat(String(values.price)),
                stock: Number.parseInt(String(values.stock), 10),
                image_url: values.image,
                category_id: values.category_id,
                subcategory: values.subcategory
              });
              toast.success("Product updated successfully");
              onOpenChange(false);
              onSuccess();
            } catch {
              toast.error("Failed to update product");
            }
          }}
        >
          {({ values, errors, touched, setFieldValue }) => {
            const selectedCategory = categories.find(c => c.id === values.category_id);
            const subcategoryOptions = selectedCategory 
              ? selectedCategory.subcategories.map(s => ({ label: s, value: s }))
              : [];
              
            return (
            <Form className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="name">Product Name</Label>
                <Field id="name" name="name" as={Input} placeholder="e.g. Premium Coffee Beans" className={(touched.name && errors.name) ? "border-red-500" : ""} />
                <ErrorMessage name="name" component="div" className="text-xs text-red-500" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">Price (₹)</Label>
                <Field id="price" name="price" type="number" step="0.01" as={Input} placeholder="0.00" className={(touched.price && errors.price) ? "border-red-500" : ""} />
                <ErrorMessage name="price" component="div" className="text-xs text-red-500" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="stock">Inventory Stock</Label>
                <Field id="stock" name="stock" type="number" as={Input} placeholder="0" className={(touched.stock && errors.stock) ? "border-red-500" : ""} />
                <ErrorMessage name="stock" component="div" className="text-xs text-red-500" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="image">Image URL (from imgbb)</Label>
                <div className="flex gap-2">
                  <Field id="image" name="image" as={Input} placeholder="https://i.ibb.co/..." className={(touched.image && errors.image) ? "border-red-500" : ""} />
                  <Button type="button" variant="outline" size="icon" onClick={() => window.open("https://imgbb.com/", "_blank")}>
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
                <ErrorMessage name="image" component="div" className="text-xs text-red-500" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Combobox 
                    options={categories.map(c => ({ label: c.name, value: c.id }))}
                    value={values.category_id}
                    onChange={(val) => {
                      setFieldValue("category_id", val);
                      if (values.category_id !== val) {
                        setFieldValue("subcategory", "");
                      }
                    }}
                    placeholder="Select Category"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Subcategory</Label>
                  <Combobox 
                    options={subcategoryOptions}
                    value={values.subcategory}
                    onChange={(val) => setFieldValue("subcategory", val)}
                    placeholder="Select Subcategory"
                    emptyText={values.category_id ? "No subcategories found." : "Select category first."}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label>Preview</Label>
                <div className="h-40 w-full border rounded-lg bg-slate-50 flex items-center justify-center overflow-hidden">
                  {values.image && !errors.image ? (
                    <img src={values.image} alt="Preview" className="h-full w-full object-cover" />
                  ) : (
                    <div className="text-center space-y-2">
                       <ImageIcon className="h-10 w-10 text-slate-200 mx-auto" />
                       <p className="text-xs text-slate-400">Preview will appear here</p>
                    </div>
                  )}
                </div>
              </div>
              <Button type="submit" className="w-full bg-teal-600 hover:bg-teal-700">Update Product</Button>
            </Form>
          )}}
        </Formik>
      </DialogContent>
    </Dialog>
  );
}
