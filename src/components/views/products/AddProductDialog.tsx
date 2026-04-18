"use client";

import { ImageIcon, ExternalLink, Plus } from "lucide-react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ProductService } from "@/services/productService";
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
  image: Yup.string()
    .url("Please enter a valid URL (e.g. https://i.ibb.co/...)")
    .optional(),
  category_id: Yup.string().optional(),
  subcategory: Yup.string().optional(),
});

interface AddProductDialogProps {
  onSuccess: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddProductDialog({ onSuccess, open, onOpenChange }: AddProductDialogProps) {
  const categories = useLiveQuery(() => db.categories.toArray()) || [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={
        <Button className="bg-teal-600 hover:bg-teal-700">
          <Plus className="mr-2 h-4 w-4" /> Add Product
        </Button>
      } />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Product</DialogTitle>
        </DialogHeader>
        <Formik
          initialValues={{ name: "", price: "", image: "", category_id: "", subcategory: "" }}
          validationSchema={ProductSchema}
          onSubmit={async (values) => {
            try {
              await ProductService.addProduct(
                values.name, 
                Number.parseFloat(String(values.price)), 
                values.image,
                values.category_id,
                values.subcategory
              );
              toast.success("Product added successfully");
              onOpenChange(false);
              onSuccess();
            } catch {
              toast.error("Failed to add product");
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
                <Label htmlFor="image">Image URL (from imgbb)</Label>
                <div className="flex gap-2">
                  <Field id="image" name="image" as={Input} placeholder="https://i.ibb.co/..." className={(touched.image && errors.image) ? "border-red-500" : ""} />
                  <Button type="button" variant="outline" size="icon" onClick={() => window.open("https://imgbb.com/", "_blank")}>
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
                <ErrorMessage name="image" component="div" className="text-xs text-red-500" />
                <p className="text-[10px] text-slate-400 italic">Upload to imgbb and paste the &quot;Direct Link&quot; here.</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Combobox 
                    options={categories.map(c => ({ label: c.name, value: c.id }))}
                    value={values.category_id}
                    onChange={(val) => {
                      setFieldValue("category_id", val);
                      setFieldValue("subcategory", ""); // Reset subcategory when category changes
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
              <Button type="submit" className="w-full bg-teal-600 hover:bg-teal-700">Create Product</Button>
            </Form>
          )}}
        </Formik>
      </DialogContent>
    </Dialog>
  );
}
