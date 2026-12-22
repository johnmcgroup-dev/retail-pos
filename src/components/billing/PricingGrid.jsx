import React from "react";
import { Check } from "lucide-react";
import { PLANS, PLAN_ORDER, annualBreakdown, planUsd } from "@/lib/plans";
import RateNotice from "@/components/billing/RateNotice";

/**
 * The full plan board shown on signup: every option, its price in the visitor's
 * currency, and the exact terms in plain words.
 */
export default function PricingGrid({ config, pricing }) {
  const annual = annualBreakdown(config);
  const show = (usd) => (pricing ? pricing.format(usd) : `$${usd}`);

  return (
    <>
      {pricing && (
        <p className="text-[11px] text-slate-500 mb-2">
          All prices shown in{" "}
          <span className="font-semibold text-slate-800">{pricing.currency}</span> for{" "}
          {pricing.countryLabel} · plan prices are set in US dollars
        </p>
      )}
      <RateNotice pricing={pricing} className="mb-2" />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
      {PLAN_ORDER.map((id) => {
        const plan = PLANS[id];
        const usd = planUsd(id, config);
        const featured = id === "annual";
        return (
          <div
            key={id}
            className={`rounded-2xl border bg-white p-4 flex flex-col ${
              featured ? "border-blue-600 shadow-md" : "border-slate-200"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-bold text-slate-900">{plan.name}</p>
              {id === "trial" ? (
                <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white flex-shrink-0">
                  No card required
                </span>
              ) : featured ? (
                <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white flex-shrink-0">
                  2 months free
                </span>
              ) : null}
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2">
              {id === "trial" ? "Free" : show(usd)}
            </p>
            <p className="text-[11px] text-slate-500">
              {plan.cadence}
              {id === "trial" ? (
                <span className="text-emerald-700 font-semibold"> · no card required</span>
              ) : (
                <span className="text-slate-400"> · ${usd} USD</span>
              )}
            </p>

            <ul className="mt-3 space-y-1 flex-1">
              {plan.highlights.map((line) => (
                <li key={line} className="text-[11px] text-slate-600 flex items-start gap-1.5">
                  <Check className="w-3 h-3 text-green-600 mt-0.5 flex-shrink-0" />
                  {line}
                </li>
              ))}
            </ul>

            {id === "annual" && (
              <p className="text-[10px] text-blue-700 bg-blue-50 rounded-lg p-2 mt-3">
                ${annual.perMonth} × {annual.paidMonths} = ${annual.total}, covering{" "}
                {annual.coveredMonths} months. That is about ${annual.monthlyEquivalent.toFixed(2)} a
                month.
              </p>
            )}

            <p className="text-[10px] leading-relaxed text-slate-500 mt-2">{plan.terms}</p>
          </div>
        );
      })}
      </div>
    </>
  );
}