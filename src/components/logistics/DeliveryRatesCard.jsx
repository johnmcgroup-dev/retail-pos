import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Truck } from "lucide-react";
import { formatCurrency } from "@/components/utils";

const ZONES = [
  { value: "within_city", label: "Within city" },
  { value: "same_state", label: "Same state" },
  { value: "nationwide", label: "Nationwide" },
  { value: "pickup", label: "Customer pickup" },
];

const EMPTY = { name: "", zone: "within_city", fee: "", free_above: "", notes: "" };

/**
 * The tenant's own delivery price list. These rates are offered when a delivery
 * is created, so staff never have to remember the fare.
 */
export default function DeliveryRatesCard({ rates = [], currency, showSymbol, onSave, onDelete, saving }) {
  const [form, setForm] = useState(EMPTY);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) return;
    await onSave({
      name: form.name.trim(),
      zone: form.zone,
      fee: Number(form.fee) || 0,
      free_above: Number(form.free_above) || 0,
      notes: form.notes.trim(),
    });
    setForm(EMPTY);
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 md:p-4 shadow-sm">
      <div className="flex items-center gap-2">
        <Truck className="w-4 h-4 text-blue-600" />
        <h2 className="text-sm font-bold text-slate-900">Delivery rates</h2>
        <span className="ml-auto text-[10px] text-slate-500">{rates.length} set</span>
      </div>
      <p className="text-[11px] text-slate-500 mt-0.5">
        Your zones and fares. Pick one when you create a delivery and the fare fills in.
      </p>

      {rates.length > 0 && (
        <div className="mt-3 divide-y divide-slate-100">
          {rates.map((rate) => (
            <div key={rate.id} className="flex items-center gap-2 py-2">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-900 truncate">{rate.name}</p>
                <p className="text-[10px] text-slate-500">
                  {ZONES.find((z) => z.value === rate.zone)?.label || rate.zone}
                  {rate.free_above > 0
                    ? ` · free above ${formatCurrency(rate.free_above, currency, showSymbol)}`
                    : ""}
                  {rate.is_active === false ? " · paused" : ""}
                </p>
              </div>
              <span className="text-xs font-bold text-slate-900 flex-shrink-0">
                {formatCurrency(rate.fee, currency, showSymbol)}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-red-500 flex-shrink-0"
                onClick={() => onDelete(rate)}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={submit} className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
        <div className="col-span-2">
          <Label className="text-[11px]">Rate name</Label>
          <Input
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder="e.g. Within city"
            className="mt-1 h-8 text-xs"
            required
          />
        </div>
        <div>
          <Label className="text-[11px]">Zone</Label>
          <select
            value={form.zone}
            onChange={(e) => set("zone", e.target.value)}
            className="mt-1 w-full h-8 rounded-md border border-input bg-background px-2 text-xs"
          >
            {ZONES.map((zone) => (
              <option key={zone.value} value={zone.value}>
                {zone.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label className="text-[11px]">Fee</Label>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={form.fee}
            onChange={(e) => set("fee", e.target.value)}
            placeholder="0"
            className="mt-1 h-8 text-xs"
          />
        </div>
        <div>
          <Label className="text-[11px]">Free above</Label>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={form.free_above}
            onChange={(e) => set("free_above", e.target.value)}
            placeholder="Optional"
            className="mt-1 h-8 text-xs"
          />
        </div>
        <div className="flex items-end">
          <Button type="submit" size="sm" disabled={saving} className="w-full h-8 gap-1 bg-blue-600 hover:bg-blue-700">
            <Plus className="w-3.5 h-3.5" />
            {saving ? "Saving…" : "Add rate"}
          </Button>
        </div>
      </form>
    </div>
  );
}