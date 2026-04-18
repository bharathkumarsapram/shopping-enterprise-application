"use client";

import { Plus, Trash2, ImageIcon } from "lucide-react";
import { Formik, Form, Field, FieldArray, ErrorMessage } from "formik";
import * as Yup from "yup";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ProductService } from "@/services/productService";
import { toast } from "sonner";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/core/db/dexie";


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

const BulkProductSchema = Yup.object().shape({
  products: Yup.array().of(ProductSchema).min(1, "At least one product is required"),
});

interface BulkAddDialogProps {
  onSuccess: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BulkAddDialog({ onSuccess, open, onOpenChange }: BulkAddDialogProps) {
  const categories = useLiveQuery(() => db.categories.toArray()) || [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={
        <Button variant="outline" className="border-teal-600 text-teal-600 hover:bg-teal-50">
          <Plus className="mr-2 h-4 w-4" /> Bulk Add
        </Button>
      } />
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Bulk Add Products (via Image URLs)</DialogTitle>
        </DialogHeader>
        <Formik
          initialValues={{ products: [{ name: "", price: "", image: "", category_id: "", subcategory: "" }] }}
          validationSchema={BulkProductSchema}
          onSubmit={async (values) => {
            const items = values.products.map(p => ({
              name: p.name,
              price: Number.parseFloat(String(p.price)),
              image_url: p.image,
              category_id: p.category_id,
              subcategory: p.subcategory
            }));
            await ProductService.bulkAddProducts(items);
            toast.success(`Added ${items.length} products`);
            onOpenChange(false);
            onSuccess();
          }}
        >
          {({ values }) => (
            <Form className="space-y-4">
              <FieldArray name="products">
                {({ push, remove }) => (
                  <div className="space-y-4">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[200px]">Name</TableHead>
                          <TableHead className="w-[100px]">Price (₹)</TableHead>
                          <TableHead className="w-[150px]">Category</TableHead>
                          <TableHead className="w-[150px]">Subcategory</TableHead>
                          <TableHead>Image URL</TableHead>
                          <TableHead className="w-[60px]">Preview</TableHead>
                          <TableHead className="w-[50px]"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {values.products.map((row, index) => {
                          const selectedCategory = categories.find(c => c.id === row.category_id);
                          const subcategoryOptions = selectedCategory ? selectedCategory.subcategories : [];
                          return (
                          <TableRow key={`row-${index}`}>
                        <TableCell className="align-top">
                          <Field name={`products.${index}.name`} as={Input} placeholder="Product Name" />
                          <ErrorMessage name={`products.${index}.name`} component="div" className="text-xs text-red-500 mt-1" />
                        </TableCell>
                        <TableCell className="align-top">
                          <Field name={`products.${index}.price`} type="number" step="0.01" as={Input} placeholder="0.00" />
                          <ErrorMessage name={`products.${index}.price`} component="div" className="text-xs text-red-500 mt-1" />
                        </TableCell>
                        <TableCell className="align-top">
                          <Field name={`products.${index}.category_id`} as="select" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                            <option value="">Select Category</option>
                            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                          </Field>
                            </TableCell>
                            <TableCell className="align-top">
                              <Field name={`products.${index}.subcategory`} as="select" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                                <option value="">Select Subcategory</option>
                                {subcategoryOptions.map(s => <option key={s} value={s}>{s}</option>)}
                              </Field>
                            </TableCell>
                            <TableCell className="align-top">
                              <Field name={`products.${index}.image`} as={Input} placeholder="https://i.ibb.co/..." />
                              <ErrorMessage name={`products.${index}.image`} component="div" className="text-xs text-red-500 mt-1" />
                            </TableCell>
                            <TableCell className="align-top">
                              <div className="h-10 w-10 border rounded overflow-hidden bg-slate-50 flex items-center justify-center">
                                {row.image ? (
                                  <img src={row.image} alt="Preview" className="h-full w-full object-cover" onError={(e) => (e.currentTarget.src = "/placeholder.png")} />
                                ) : (
                                  <ImageIcon className="h-5 w-5 text-slate-300" />
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} disabled={values.products.length === 1}>
                                <Trash2 className="h-4 w-4 text-red-500" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        )})}
                      </TableBody>
                    </Table>
                    <Button type="button" variant="outline" size="sm" onClick={() => push({ name: "", price: "", image: "", category_id: "", subcategory: "" })}>
                      <Plus className="mr-2 h-4 w-4" /> Add Row
                    </Button>
                  </div>
                )}
              </FieldArray>
              <DialogFooter>
                <Button type="submit" className="bg-teal-600 hover:bg-teal-700">Create Products</Button>
              </DialogFooter>
            </Form>
          )}
        </Formik>
      </DialogContent>
    </Dialog>
  );
}
