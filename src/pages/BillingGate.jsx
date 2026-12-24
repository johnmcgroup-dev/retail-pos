import React, { useMemo, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import PlanPicker from "@/components/billing/PlanPicker";
import CurrencyPicker from "@/components/billing/CurrencyPicker";
import SetupWalkthrough from "@/components/billing/SetupWalkthrough";
import usePricing from "@/hooks/usePricing";
import {
  BILLING_DEFAULTS,
  billingState,
  planLabel,
  priceFor,
  trialEndDate,
} from "@/lib/billing";
import { billingCycleFor, planForCompany } from "@/lib/plans";
import { availableGateways, gatewayLink } from "@/lib/gateways";
import { formatMoney } from "@/lib/currency";
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Landmark,
  Loader2,
  LogOut,
  MapPin,
  ShieldCheck,
  Store,
} from "lucide-react";

const HEADLINES = {
  pending_activation: "Activate your store",
  past_due: "Renew your subscription",
  suspended: "Your store is suspended",
};

export default function BillingGate({ company, canManage = true, preview = false }) {
  const { data: configs = [] } = useQuery({
    queryKey: ["billingConfig"],
    queryFn: () => base44.entities.BillingConfig.list(),
  });
  const config = { ...BILLING_DEFAULTS, ...(configs[0] || {}) };

  const pricing = usePricing();
  const [plan, setPlan] = useState(() => planForCompany(company));
  const [requested, setRequested] = useState(Boolean(company?.payment_requested_at));
  const [trialStarted, setTrialStarted] = useState(false);

  const state = billingState(company);
  const planAmountUsd = priceFor(plan, config);
  const reference = `MYR-${String(company?.id || "").slice(-6).toUpperCase()}`;
  const storeName = company?.store_name || company?.name || "your store";

  // What is actually due at setup or renewal: the plan price converted into the
  // tenant's own currency whenever a live rate is available, otherwise USD.
  const chargeAmount = pricing.amount(planAmountUsd);
  const chargeCurrency = pricing.chargeCurrency;
  const dueLabel = formatMoney(chargeAmount, chargeCurrency);
  const usdReference =
    chargeCurrency === (config.pricing_currency || "USD")
      ? ""
      : ` ≈ ${formatMoney(planAmountUsd, config.pricing_currency || "USD")}`;

  // Only the gateways that are switched on AND support this country/currency.
  const gateways = useMemo(
    () => availableGateways(pricing.country, pricing.currency, config),
    [pricing.country, pricing.currency, config]
  );
  const [gatewayId, setGatewayId] = useState("");
  const gateway = gateways.find((g) => g.id === gatewayId) || gateways[0] || null;

  const checkoutUrl = gateway
    ? gatewayLink(gateway, config, {
        reference,
        plan,
        amount: chargeAmount,
        currency: chargeCurrency,
      })
    : "";

  const startTrial = useMutation({
    mutationFn: () =>
      base44.entities.Company.update(company.id, {
        billing_status: "active",
        status: "active",
        subscription_plan: "trial",
        billing_cycle: "monthly",
        subscription_amount: 0,
        trial_ends_at: trialEndDate(config.trial_days || 14),
        next_billing_date: trialEndDate(config.trial_days || 14),
        payment_requested_at: null,
        first_active_at: company.first_active_at || new Date().toISOString(),
      }),
    onSuccess: () => setTrialStarted(true),
  });

  const request = useMutation({
    mutationFn: () =>
      base44.entities.Company.update(company.id, {
        billing_cycle: billingCycleFor(plan),
        subscription_plan: plan === "unlimited" ? "one_time" : plan,
        subscription_amount: chargeAmount,
        billing_currency: chargeCurrency,
        payment_requested_at: new Date().toISOString(),
      }),
    onSuccess: () => setRequested(true),
  });

  const proceed = () => {
    if (preview) {
      if (plan === "trial") setTrialStarted(true);
      else setRequested(true);
      return;
    }
    if (plan === "trial") {
      startTrial.mutate();
      return;
    }
    // The request is only a record of intent — the store opens after the payment
    // is verified by the provider or by the platform owner, never from here.
    request.mutate();
    if (!checkoutUrl) return;
    const win = window.open(checkoutUrl, "_blank", "noopener,noreferrer");
    if (!win) window.location.href = checkoutUrl;
  };

  // Staff accounts cannot pay for the store — they see why it is closed instead.
  if (!canManage) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl p-6 text-center space-y-4">
          <div className="w-14 h-14 bg-amber-100 rounded-full flex items-center justify-center mx-auto">
            <Clock className="w-7 h-7 text-amber-600" />
          </div>
          <h1 className="text-lg font-bold text-slate-900">{storeName} is not active yet</h1>
          <p className="text-sm text-slate-600">
            This store's subscription has not been completed. Please ask the store owner to
            finish payment from their own account — you can sign in as soon as the store is active.
          </p>
          <Button variant="ghost" onClick={() => base44.auth.logout()} className="w-full text-slate-500">
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </div>
    );
  }

  const busy = request.isPending || startTrial.isPending;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 p-4">
      <div className="max-w-lg w-full bg-white rounded-2xl shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 text-center">
          <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-3">
            <Store className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-xl font-bold text-white">{HEADLINES[state.status] || "Activate your store"}</h1>
          <p className="text-white/80 text-sm mt-1">{storeName}</p>
          {company?.store_address && (
            <p className="text-white/60 text-xs mt-1 flex items-center justify-center gap-1">
              <MapPin className="w-3 h-3" />
              {company.store_address}
            </p>
          )}
        </div>

        <div className="p-6 space-y-5">
          {trialStarted ? (
            <>
              <div className="flex items-start gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-green-900">Your 14-day trial is running</p>
                  <p className="text-xs text-green-800 mt-0.5">
                    Full access with 1 user and up to 25 products. It ends on{" "}
                    {company?.trial_ends_at || trialEndDate(config.trial_days || 14)} — choose a paid
                    plan before then to keep the store open.
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  setTrialStarted(false);
                  setPlan("monthly");
                }}
              >
                Choose a paid plan
              </Button>
            </>
          ) : requested ? (
            <>
              <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <Clock className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-amber-900">Waiting for payment confirmation</p>
                  <p className="text-xs text-amber-800 mt-0.5">
                    Your {planLabel(plan).toLowerCase()} plan is recorded. The store opens once the
                    payment is verified — you do not need to do anything else.
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">Plan</span>
                  <span className="font-semibold text-slate-900">{planLabel(plan)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Amount due</span>
                  <span className="font-bold text-slate-900">
                    {formatMoney(chargeAmount, chargeCurrency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Plan price</span>
                  <span className="font-semibold text-slate-900">
                    {formatMoney(planAmountUsd, config.pricing_currency || "USD")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Store code</span>
                  <span className="font-mono font-semibold text-slate-900">{reference}</span>
                </div>
              </div>

              {config.payment_instructions ? (
                <div className="p-3 bg-slate-50 border rounded-lg text-xs text-slate-700 whitespace-pre-line">
                  {config.payment_instructions}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Pay with your business email{company?.email ? ` (${company.email})` : ""} and quote
                  store code {reference} so we can match the payment to {storeName}.
                </p>
              )}

              {checkoutUrl && (
                <Button asChild className="w-full bg-blue-600 hover:bg-blue-700">
                  <a href={checkoutUrl} target="_blank" rel="noopener noreferrer">
                    <CreditCard className="w-4 h-4 mr-2" />
                    Reopen the payment page
                  </a>
                </Button>
              )}

              <Button variant="outline" className="w-full" onClick={() => setRequested(false)}>
                Change my plan
              </Button>
            </>
          ) : (
            <>
              <SetupWalkthrough stage={2} config={config} />

              <p className="text-sm text-slate-600">
                Start with a 14-day free trial, or choose a paid plan now. Paid plans are charged in
                US dollars and your store opens once the payment is verified.
              </p>

              <CurrencyPicker pricing={pricing} />

              <PlanPicker plan={plan} onChange={setPlan} config={config} pricing={pricing} />

              {plan !== "trial" && (
                <div>
                  <p className="text-xs font-semibold text-slate-900 mb-1.5">
                    How you would like to pay
                  </p>
                  {gateways.length === 0 ? (
                    <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2">
                      No payment method is set up for {pricing.countryLabel} in {pricing.currency} yet.
                      Switch the country or currency above, or contact us to pay another way.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {gateways.map((option) => {
                        const active = gateway?.id === option.id;
                        const linked = option.manual || !!gatewayLink(option, config, { reference });
                        return (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => setGatewayId(option.id)}
                            className={`w-full flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors ${
                              active
                                ? "border-blue-600 bg-blue-50"
                                : "border-slate-200 hover:border-slate-300 bg-white"
                            }`}
                          >
                            {option.manual ? (
                              <Landmark className="w-4 h-4 text-slate-500 flex-shrink-0" />
                            ) : (
                              <CreditCard className="w-4 h-4 text-slate-500 flex-shrink-0" />
                            )}
                            <span className="min-w-0 flex-1">
                              <span className="block text-xs font-semibold text-slate-900">
                                {option.name}
                              </span>
                              <span className="block text-[10px] text-slate-500">{option.blurb}</span>
                            </span>
                            {!linked && (
                              <span className="text-[10px] text-amber-600 flex-shrink-0">
                                confirming offline
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2 text-sm border-t pt-4">
                <div className="flex justify-between">
                  <span className="text-slate-600">{planLabel(plan)}</span>
                  <span className="font-semibold text-slate-900">
                    {plan === "trial"
                      ? "Free · 14 days · no card required"
                      : `${formatMoney(planAmountUsd, config.pricing_currency || "USD")} · ${dueLabel}`}
                  </span>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <span className="font-semibold text-slate-900">Due today</span>
                  <span className="text-lg font-bold text-blue-700">
                    {plan === "trial" ? "Nothing — no card required" : `${dueLabel}${usdReference}`}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 flex items-start gap-1">
                  <ShieldCheck className="w-3 h-3 mt-0.5 flex-shrink-0" />
                  Store code {reference}. The store opens only after the payment is verified by the
                  provider or by our team.
                </p>
              </div>

              {(request.isError || startTrial.isError) && (
                <p className="text-xs text-red-600 text-center">
                  Could not save this step. Please try again.
                </p>
              )}

              <Button
                onClick={proceed}
                disabled={busy || !company?.id}
                className="w-full bg-blue-600 hover:bg-blue-700 text-base py-6"
              >
                {busy ? (
                  <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Saving…</>
                ) : plan === "trial" ? (
                  <><Clock className="w-5 h-5 mr-2" /> Start my 14-day free trial</>
                ) : (
                  <><CreditCard className="w-5 h-5 mr-2" /> Pay {dueLabel} — continue</>
                )}
              </Button>

              {plan !== "trial" && !checkoutUrl && (
                <p className="text-center text-xs text-amber-600">
                  This payment page is still being linked — send the payment with the details above and
                  we will activate the store.
                </p>
              )}
            </>
          )}

          <Button variant="ghost" onClick={() => base44.auth.logout()} className="w-full text-slate-500">
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </div>
    </div>
  );
}