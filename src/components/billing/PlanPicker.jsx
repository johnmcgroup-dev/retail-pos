import React from "react";
import { Check, CreditCard, Gift, Infinity as InfinityIcon } from "lucide-react";
import { PLANS, PLAN_ORDER, planUsd } from "@/lib/plans";
import RateNotice from "@/components/billing/RateNotice";

const TAGS = {
  trial: { label: "No card required", icon: CreditCard, tone: "bg-emerald-600" },
  annual: { label: "2 months free", icon: Gift, tone: "bg-blue-600" },
  unlimited: { label: "No expiry", icon: InfinityIcon, tone: "bg-purple-600" },
};

/**
 * The four plans on the activation screen. Prices are quoted in USD and shown in
 * the visitor's chosen currency; the full terms of the selected plan sit beneath
 * the cards so nothing is hidden behind a tooltip.
 */
export default function PlanPicker({ plan, onChange, config, pricing }) {
  const selected = PLANS[plan] || PLANS.monthly;

  return (
    <div className="space-y-3">
      {pricing && (
        <p className="text-[11px] text-slate-500">
          Prices shown in{" "}
          <span className="font-semibold text-slate-800">{pricing.currency}</span> for{" "}
          {pricing.countryLabel} · charged in {config?.pricing_currency || "USD"}
        </p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {PLAN_ORDER.map((id) => {
          const definition = PLANS[id];
          const usd = planUsd(id, config);
          const active = plan === id;
          const tag = TAGS[id];
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              className={`relative rounded-xl p-3.5 text-left transition-all ${
                active
                  ? "border-2 border-blue-600 bg-blue-50"
                  : "border-2 border-slate-200 hover:border-slate-400 bg-white"
              }`}
            >
              {tag && (
                <span
                  className={`absolute -top-2.5 right-3 inline-flex items-center gap-1 ${tag.tone} text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide`}
                >
                  <tag.icon className="w-2.5 h-2.5" />
                  {tag.label}
                </span>
              )}
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-700">{definition.name}</p>
                {active && <Check className="w-4 h-4 text-blue-600 flex-shrink-0" />}
              </div>
              <p className="text-xl font-bold text-slate-900 mt-1">
                {id === "trial" ? "Free" : pricing ? pricing.format(usd) : `$${usd}`}
              </p>
              <p className="text-[11px] text-slate-500">
                {definition.cadence}
                {id === "trial" ? (
                  <span className="text-emerald-700 font-semibold"> · no card required</span>
                ) : (
                  <span className="text-slate-400"> · ${usd} USD</span>
                )}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">{definition.tagline}</p>
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <p className="text-xs font-semibold text-slate-900">{selected.name} — what you get</p>
        <ul className="mt-1.5 space-y-0.5">
          {selected.highlights.map((line) => (
            <li key={line} className="text-[11px] text-slate-600 flex items-start gap-1.5">
              <Check className="w-3 h-3 text-green-600 mt-0.5 flex-shrink-0" />
              {line}
            </li>
          ))}
        </ul>
        <p className="text-[11px] leading-relaxed text-slate-600 mt-2">{selected.terms}</p>
        {pricing && planUsd(plan, config) > 0 && (
          <>
            <p className="text-[10px] text-slate-500 mt-1.5">
              Billed in USD: {pricing.usd(planUsd(plan, config))}
              {pricing.conversionAvailable && pricing.currency !== "USD" && (
                <> · about {pricing.format(planUsd(plan, config))} today</>
              )}
            </p>
            <RateNotice pricing={pricing} className="mt-1" />
          </>
        )}
      </div>
    </div>
  );
}