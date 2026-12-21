import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency } from "@/components/utils";
import { CheckCircle2, Loader2 } from "lucide-react";

const EMPTY = { customer_name: "", customer_email: "", customer_phone: "", address: "", quantity: 1, notes: "" };

/**
 * Places an order with the store from the public marketplace. No account is
 * needed — the order lands in the tenant's Online Orders as cash on delivery.
 */
export default function PublicOrderDialog({ promotion, open, onClose }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [placed, setPlaced] = useState(null);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const quantity = Math.max(1, Number(form.quantity) || 1);
  const total = (Number(promotion?.price) || 0) * quantity;

  const close = () => {
    setForm(EMPTY);
    setPlaced(null);
    setError("");
    onClose();
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (!promotion) return;
    if (!form.customer_name.trim() || !form.customer_email.trim() || !form.address.trim()) {
      setError("Your name, email and delivery address are needed so the store can reach you.");
      return;
    }

    setSaving(true);
    try {
      const order = await base44.entities.OnlineOrder.create({
        company_id: promotion.company_id,
        order_number: `WEB-${Date.now().toString().slice(-6)}`,
        customer_name: form.customer_name.trim(),
        customer_email: form.customer_email.trim(),
        customer_phone: form.customer_phone.trim(),
        shipping_address: { street: form.address.trim() },
        order_date: new Date().toISOString(),
        items: [
          {
            product_id: promotion.product_id,
            product_name: promotion.product_name,
            quantity,
            unit_price: Number(promotion.price) || 0,
            total,
          },
        ],
        subtotal: total,
        shipping_fee: 0,
        discount_amount: 0,
        total_amount: total,
        payment_method: "cash_on_delivery",
        payment_status: "pending",
        order_status: "pending",
        fulfillment_status: "unfulfilled",
        notes: `Marketplace order from ${promotion.company_name || "store"}`,
        customer_notes: form.notes.trim(),
      });
      setPlaced(order.order_number);
    } catch (err) {
      setError(err?.message || "The order could not be sent. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        {placed ? (
          <div className="text-center py-4">
            <CheckCircle2 className="w-12 h-12 text-green-600 mx-auto" />
            <DialogTitle className="mt-3">Order sent to the store</DialogTitle>
            <p className="text-sm text-slate-600 mt-1">
              Your order number is <span className="font-mono font-semibold">{placed}</span>.
              {" "}
              {promotion?.company_name} will call you on the number you gave to confirm delivery.
            </p>
            <p className="text-xs text-slate-500 mt-2">You pay on delivery unless the store says otherwise.</p>
            <Button onClick={close} className="mt-4 w-full">
              Done
            </Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Order {promotion?.product_name}</DialogTitle>
              <DialogDescription>
                {promotion?.company_name} · {formatCurrency(promotion?.price, promotion?.currency || "NGN")} each
                · no account needed
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={submit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="po-name">Your name</Label>
                  <Input
                    id="po-name"
                    value={form.customer_name}
                    onChange={(e) => set("customer_name", e.target.value)}
                    className="mt-1"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="po-phone">Phone</Label>
                  <Input
                    id="po-phone"
                    value={form.customer_phone}
                    onChange={(e) => set("customer_phone", e.target.value)}
                    className="mt-1"
                    placeholder="So the store can call you"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="po-email">Email</Label>
                <Input
                  id="po-email"
                  type="email"
                  value={form.customer_email}
                  onChange={(e) => set("customer_email", e.target.value)}
                  className="mt-1"
                  required
                />
              </div>

              <div>
                <Label htmlFor="po-address">Delivery address</Label>
                <Textarea
                  id="po-address"
                  rows={2}
                  value={form.address}
                  onChange={(e) => set("address", e.target.value)}
                  className="mt-1"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3 items-end">
                <div>
                  <Label htmlFor="po-qty">Quantity</Label>
                  <Input
                    id="po-qty"
                    type="number"
                    min="1"
                    value={form.quantity}
                    onChange={(e) => set("quantity", e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-slate-500">Total</p>
                  <p className="text-lg font-bold text-slate-900">
                    {formatCurrency(total, promotion?.currency || "NGN")}
                  </p>
                </div>
              </div>

              <div>
                <Label htmlFor="po-notes">Note for the store</Label>
                <Textarea
                  id="po-notes"
                  rows={2}
                  value={form.notes}
                  onChange={(e) => set("notes", e.target.value)}
                  className="mt-1"
                  placeholder="Optional — colour, landmark, delivery time"
                />
              </div>

              <p className="text-[11px] text-slate-500">
                Payment is on delivery unless the store arranges otherwise. Delivery fees are agreed with
                the store.
              </p>

              {error && <p className="text-xs text-red-600">{error}</p>}

              <DialogFooter className="gap-2 pt-1">
                <Button type="button" variant="outline" onClick={close} disabled={saving}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving} className="bg-green-600 hover:bg-green-700 gap-2">
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {saving ? "Sending…" : "Place order"}
                </Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}