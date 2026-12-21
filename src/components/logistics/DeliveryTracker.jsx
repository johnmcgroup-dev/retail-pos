import React from "react";
import { format } from "date-fns";
import { Check } from "lucide-react";

const STEPS = [
  { key: "pending", label: "Booked" },
  { key: "assigned", label: "Assigned" },
  { key: "in_transit", label: "On the way" },
  { key: "delivered", label: "Delivered" },
];

const TIMESTAMP = {
  pending: "created_date",
  assigned: "assigned_at",
  in_transit: "in_transit_at",
  delivered: "delivered_at",
};

/** The four-step progress of one shipment, with the time each step happened. */
export default function DeliveryTracker({ delivery }) {
  if (delivery.status === "cancelled") {
    return (
      <p className="mt-2 rounded-lg bg-red-50 border border-red-200 px-2.5 py-1.5 text-[11px] text-red-700">
        Cancelled — this shipment is no longer being delivered.
      </p>
    );
  }

  const currentIndex = STEPS.findIndex((step) => step.key === delivery.status);

  return (
    <div className="mt-3 flex items-center">
      {STEPS.map((step, index) => {
        const done = index <= currentIndex;
        const stamp = delivery[TIMESTAMP[step.key]];
        return (
          <React.Fragment key={step.key}>
            <div className="flex flex-col items-center gap-1 min-w-0">
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold flex-shrink-0 ${
                  done ? "bg-blue-600 text-white" : "bg-slate-200 text-slate-500"
                }`}
              >
                {done ? <Check className="w-3 h-3" /> : index + 1}
              </span>
              <span
                className={`text-[9px] text-center leading-tight ${done ? "text-slate-700 font-semibold" : "text-slate-400"}`}
              >
                {step.label}
              </span>
              {stamp && (
                <span className="text-[8px] text-slate-400">
                  {format(new Date(stamp), "d MMM HH:mm")}
                </span>
              )}
            </div>
            {index < STEPS.length - 1 && (
              <div className={`h-0.5 flex-1 mx-1 ${index < currentIndex ? "bg-blue-600" : "bg-slate-200"}`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}