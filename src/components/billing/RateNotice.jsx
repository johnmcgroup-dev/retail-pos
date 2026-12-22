import React from "react";
import { Info } from "lucide-react";

function stamp(ms) {
  if (!ms) return "";
  try {
    return new Date(ms).toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch (_) {
    return "";
  }
}

/**
 * States the conversion rate behind every local price: the rate itself, where it
 * came from and when it was last updated. When no reliable rate is available the
 * USD price is shown instead, and this says so plainly.
 */
export default function RateNotice({ pricing, className = "" }) {
  if (!pricing || pricing.currency === "USD") return null;

  if (pricing.conversionAvailable) {
    return (
      <p className={`text-[10px] text-slate-500 ${className}`}>
        1 USD = {pricing.rate.toLocaleString("en", { maximumFractionDigits: 2 })} {pricing.currency}
        {pricing.rateSource ? ` · rate source: ${pricing.rateSource}` : ""}
        {pricing.rateUpdatedAt ? ` · updated ${stamp(pricing.rateUpdatedAt)}` : ""}
      </p>
    );
  }

  return (
    <p className={`text-[10px] text-amber-700 flex items-start gap-1 ${className}`}>
      <Info className="w-3 h-3 mt-0.5 flex-shrink-0" />
      Showing US dollar prices — no reliable {pricing.currency} conversion rate is available right now.
      You can pick another currency above.
    </p>
  );
}