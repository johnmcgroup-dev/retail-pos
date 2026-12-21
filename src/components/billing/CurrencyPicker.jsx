import React from "react";
import { Globe } from "lucide-react";
import { CURRENCIES } from "@/lib/currency";

/**
 * Country and currency for every price on the screen. The country picks its
 * legal tender, the currency can still be changed by hand, and the conversion
 * rate behind the prices is stated plainly.
 */
export default function CurrencyPicker({ pricing, className = "" }) {
  if (!pricing) return null;
  const rate = pricing.rate;

  return (
    <div className={`rounded-xl border border-slate-200 bg-white p-3 ${className}`}>
      <div className="flex items-center gap-2 mb-2">
        <Globe className="w-4 h-4 text-blue-600 flex-shrink-0" />
        <p className="text-xs font-semibold text-slate-900">Country & currency</p>
        <span className="ml-auto text-[10px] font-mono font-semibold text-slate-500">
          {pricing.currency}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <select
          value={pricing.country}
          onChange={(e) => pricing.setCountry(e.target.value)}
          aria-label="Country"
          className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800"
        >
          {pricing.countries.map((country) => (
            <option key={country.code} value={country.code}>
              {country.name}
            </option>
          ))}
        </select>
        <select
          value={pricing.currency}
          onChange={(e) => pricing.setCurrency(e.target.value)}
          aria-label="Currency"
          className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800"
        >
          {CURRENCIES.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </select>
      </div>

      <p className="text-[10px] text-slate-500 mt-2">
        {rate
          ? `1 USD = ${rate.toLocaleString("en", { maximumFractionDigits: 2 })} ${pricing.currency} · ${
              pricing.live ? "live rate" : "estimated rate"
            }`
          : "Loading today's exchange rate…"}
      </p>
      <p className="text-[10px] text-slate-400 mt-0.5">
        Plan prices are set in US dollars and charged in USD — the amount above is the local
        equivalent, so your bank may convert at a slightly different rate.
      </p>
    </div>
  );
}