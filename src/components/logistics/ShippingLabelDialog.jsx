import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";
import ShippingLabel from "@/components/logistics/ShippingLabel";

/** Preview a shipment's label, then print it for the package. */
export default function ShippingLabelDialog({ open, onClose, delivery, company }) {
  if (!delivery) return null;

  return (
    <Dialog open={open} onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="max-w-md max-h-[90dvh] overflow-auto">
        <DialogHeader>
          <DialogTitle>Shipping label</DialogTitle>
          <DialogDescription>
            Attach this to the package. Tracking number {delivery.delivery_number}.
          </DialogDescription>
        </DialogHeader>

        <div className="flex justify-center rounded-lg bg-slate-100 p-3 overflow-auto">
          <ShippingLabel delivery={delivery} company={company} />
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button onClick={() => window.print()} className="bg-blue-600 hover:bg-blue-700">
            <Printer className="w-4 h-4 mr-2" />
            Print label
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}