import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BILLING_DEFAULTS, billingState, planLabel, priceFor, activationFee } from "@/lib/billing";
import { planForCompany } from "@/lib/plans";
import usePricing from "@/hooks/usePricing";
import { formatMoney } from "@/lib/currency";
import { format } from "date-fns";
import { CalendarClock, CreditCard, Info, Sparkles } from "lucide-react";

const TONES = {
  active: "bg-green-100 text-green-700",
  comped: "bg-blue-100 text-blue-700",
  pending_activation: "bg-amber-100 text-amber-700",
  past_due: "bg-red-100 text-red-700",
  suspended: "bg-red-100 text-red-700",
};

const UPGRADES = [
  { id: "monthly", label: "Monthly", note: "per month" },
  { id: "annual", label: "Annual", note: "14 months of access" },
  { id: "unlimited", label: "Unlimited partnership", note: "one-time, no expiry" },
];

/** Owner-facing view of the store subscription. */
export default function BillingPanel({ company }) {
  const queryClient = useQueryClient();
  const pricing = usePricing();
  const { data: configs = [] } = useQuery({
    queryKey: ["billingConfig"],
    queryFn: () => base44.entities.BillingConfig.list(),
  });
  const config = { ...BILLING_DEFAULTS, ...(configs[0] || {}) };

  const state = billingState(company);
  const plan = planForCompany(company);
  const planAmount = company?.subscription_amount ?? priceFor(plan, config);
  // The recorded amount is held in the currency it was charged in (the tenant's
  // own when a live rate was applied), falling back to the pricing currency.
  const amountCurrency = company?.billing_currency || config.pricing_currency || "USD";

  // The store's usage history starts the day it first opened the app. Tenants
  // created before this was recorded fall back to their sign-up date.
  const startedOn = company?.first_active_at || company?.created_date;
  const since = startedOn ? new Date(startedOn) : null;
  const monthsUsed = since
    ? Math.max(
        0,
        (new Date().getFullYear() - since.getFullYear()) * 12 + (new Date().getMonth() - since.getMonth())
      )
    : 0;
  const usageLabel = monthsUsed < 1 ? "Less than a month" : `${monthsUsed} month${monthsUsed === 1 ? "" : "s"}`;

  const switchPlan = useMutation({
    mutationFn: (nextPlan) =>
      base44.entities.Company.update(company.id, {
        billing_cycle: nextPlan === "annual" ? "annual" : "monthly",
        subscription_plan: nextPlan === "unlimited" ? "one_time" : nextPlan,
        subscription_amount: pricing.amount(priceFor(nextPlan, config)),
        billing_currency: pricing.chargeCurrency,
        payment_requested_at: new Date().toISOString(),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["companies"] }),
  });

  if (!company) {
    return (
      <Card>
        <CardContent className="p-6 text-slate-500">No subscription information available</CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-blue-600" />
            Subscription
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Store</p>
              <p className="text-lg font-bold text-slate-900">
                {company.store_name || company.name}
              </p>
              {company.store_address && (
                <p className="text-xs text-slate-500">{company.store_address}</p>
              )}
            </div>
            <Badge className={TONES[state.status] || TONES.pending_activation}>{state.label}</Badge>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-slate-600">Billing plan</p>
              <p className="font-semibold text-slate-900">{planLabel(plan)}</p>
            </div>
            {activationFee(company, config) > 0 && (
              <div>
                <p className="text-slate-600">Activation fee</p>
                <p className="font-semibold text-slate-900">
                  {formatMoney(pricing.amount(activationFee(company, config)), pricing.chargeCurrency)}{" "}
                  <span className={company.activation_paid ? "text-green-600" : "text-amber-600"}>
                    {company.activation_paid ? "paid" : "unpaid"}
                  </span>
                </p>
              </div>
            )}
            <div>
              <p className="text-slate-600">Plan amount</p>
              <p className="font-semibold text-slate-900">
                {formatMoney(planAmount, amountCurrency)}
                {amountCurrency === (config.pricing_currency || "USD") && pricing.conversionAvailable && (
                  <span className="block text-xs text-slate-500">≈ {pricing.format(planAmount)}</span>
                )}
              </p>
            </div>
            <div>
              <p className="text-slate-600">
                {plan === "unlimited" ? "Expires" : "Paid through"}
              </p>
              <p className="font-semibold text-slate-900">
                {plan === "unlimited"
                  ? "Never"
                  : company.next_billing_date
                  ? format(new Date(company.next_billing_date), "MMM d, yyyy")
                  : "—"}
              </p>
            </div>
            <div>
              <p className="text-slate-600">Using since</p>
              <p className="font-semibold text-slate-900">
                {since ? format(since, "MMM d, yyyy") : "—"}
              </p>
            </div>
          </div>

          {since && (
            <p className="text-xs text-slate-500">
              {usageLabel} with My Retailer Pro. Your renewal countdown and sales history both run
              from {format(since, "MMM d, yyyy")} — open Reports to track how your store has grown
              since then.
            </p>
          )}

          {plan === "trial" && company.trial_ends_at && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2">
              <CalendarClock className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-800">
                Your free trial ends on {format(new Date(company.trial_ends_at), "MMM d, yyyy")}. Pick a
                paid plan before then to keep the store open.
              </p>
            </div>
          )}

          {company.payment_requested_at && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2">
              <CalendarClock className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-800">
                Payment requested on{" "}
                {format(new Date(company.payment_requested_at), "MMM d, yyyy 'at' HH:mm")} — it is
                confirmed as soon as the payment is verified.
              </p>
            </div>
          )}

          {company.billing_override && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-start gap-2">
              <Info className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-blue-900">
                  Billing exemption on this account
                </p>
                <p className="text-xs text-blue-800 mt-0.5">
                  The platform owner has waived subscription charges for this store. No payment is
                  due and nothing will lock.
                </p>
              </div>
            </div>
          )}

          {config.payment_instructions && !company.billing_override && (
            <div className="p-3 bg-slate-50 border rounded-lg text-xs text-slate-700 whitespace-pre-line">
              {config.payment_instructions}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Change your plan</CardTitle>
          <p className="text-xs text-slate-500">
            Changing a plan records the request — the new plan starts once its payment is verified.
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {UPGRADES.map((option) => (
              <Button
                key={option.id}
                variant={plan === option.id ? "default" : "outline"}
                className="h-auto py-3 flex-col items-start gap-0.5"
                onClick={() => switchPlan.mutate(option.id)}
                disabled={plan === option.id || switchPlan.isPending}
              >
                <span className="text-sm font-semibold flex items-center gap-1.5">
                  {option.id === "unlimited" && <Sparkles className="w-3.5 h-3.5" />}
                  {option.label} —{" "}
                  {formatMoney(pricing.amount(priceFor(option.id, config)), pricing.chargeCurrency)}
                </span>
                <span className="text-xs opacity-70">
                  {option.note}
                  {plan === option.id ? " · current plan" : ""}
                </span>
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}