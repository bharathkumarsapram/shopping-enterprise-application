import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Product } from '@/core/db/dexie';
import { ProductService } from '@/services/productService';
import { toast } from 'sonner';
import { useState } from 'react';

interface ClearInventoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
  onSuccess: () => void; // called after product is successfully deleted
}

export function ClearInventoryDialog({ open, onOpenChange, product, onSuccess }: ClearInventoryDialogProps) {
  const [isProcessing, setIsProcessing] = useState(false);

  const handleClearAndDelete = async () => {
    if (!product) return;
    setIsProcessing(true);
    try {
      // deleteProduct now handles inventory clearing internally
      await ProductService.deleteProduct(product.id);
      toast.success('Product deleted successfully');
      onSuccess();
    } catch (error) {
      toast.error('Failed to delete product');
    } finally {
      setIsProcessing(false);
      onOpenChange(false);
    }
  };

  if (!product) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete Product</DialogTitle>
          <DialogDescription>
            This product currently has <strong>{product.stock}</strong> units in stock.
            <br />
            Deleting it will first clear the inventory and then remove the product.
            Are you sure you want to continue?
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isProcessing}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={handleClearAndDelete} disabled={isProcessing}>
            {isProcessing ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
