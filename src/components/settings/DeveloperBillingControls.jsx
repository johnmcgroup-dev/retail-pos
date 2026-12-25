import React, { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import DrawerSelect from "@/components/shared/DrawerSelect";
import { BILLING_DEFAULTS, STATUS_FOR_BILLING } from "@/lib/billing";
import { GATEWAYS } from "@/lib/gateways";
import { CreditCard, Globe, ShieldCheck } from "lucide-react";

const RATE_SOURCES = [
  { value: "open_er_api", label: "Open Exchange Rates API (market rate)" },
  { value: "custom", label: "Custom feed (e.g. parallel / black-market provider)" },
];

const STATUS_OPTIONS = [
  { value: "pending_activation", label: "Awaiting activation (locked)" },
  { value: "active", label: "Active (open)" },
  { value: "past_due", label: "Payment due (locked)" },
  { value: "suspended", label: "Suspended (locked)" },
  { value: "comped", label: "Complimentary / exempt (open, free)" },
];

const CYCLE_OPTIONS = [
  { value: "annual", label: "Annual (14 months)" },
  { value: "monthly", label: "Monthly" },
  { value: "first_month", label: "First month (legacy)" },
];

/**
 * Developer-only billing console, shown in Company Setup → Subscription.
 *
 * The first card sets plan prices, the trial and the checkout links. The second
 * switches payment gateways on and stores each gateway's hosted payment page.
 * The last card overrides the billing state — including a billing exemption — for
 * whichever store is selected above.
 */
export default function DeveloperBillingControls({ company }) {
  const queryClient = useQueryClient();
  const { data: configs = [] } = useQuery({
    queryKey: ["billingConfig"],
    queryFn: () => base44.entities.BillingConfig.list(),
  });
  const storedConfig = configs[0];

  const [rules, setRules] = useState({ ...BILLING_DEFAULTS });
  const [billing, setBilling] = useState({});

  useEffect(() => {
    setRules({ ...BILLING_DEFAULTS, ...(storedConfig || {}) });
  }, [storedConfig?.id, storedConfig?.updated_date]);

  useEffect(() => {
    if (!company) return;
    setBilling({
      billing_status: company.billing_status || "pending_activation",
      billing_cycle: company.billing_cycle || "annual",
      activation_fee: company.activation_fee ?? BILLING_DEFAULTS.activation_fee,
      activation_paid: !!company.activation_paid,
      subscription_amount: company.subscription_amount ?? "",
      next_billing_date: company.next_billing_date || "",
      billing_override: !!company.billing_override,
      billing_notes: company.billing_notes || "",
    });
  }, [company?.id, company?.updated_date]);

  const saveRules = useMutation({
    mutationFn: () => {
      const payload = {
        activation_fee: Number(rules.activation_fee) || 0,
        annual_price: Number(rules.annual_price) || 0,
        monthly_price: Number(rules.monthly_price) || 0,
        one_time_price: Number(rules.one_time_price) || 0,
        trials_enabled: !!rules.trials_enabled,
        trial_days: Number(rules.trial_days) || 0,
        pricing_currency: (rules.pricing_currency || "USD").toUpperCase(),
        payment_instructions: rules.payment_instructions || "",
        checkout_url_annual: (rules.checkout_url_annual || "").trim(),
        checkout_url_monthly: (rules.checkout_url_monthly || "").trim(),
        checkout_url_first_month: (rules.checkout_url_first_month || "").trim(),
        stripe_enabled: !!rules.stripe_enabled,
        stripe_checkout_url: (rules.stripe_checkout_url || "").trim(),
        paddle_enabled: !!rules.paddle_enabled,
        paddle_checkout_url: (rules.paddle_checkout_url || "").trim(),
        flutterwave_enabled: !!rules.flutterwave_enabled,
        flutterwave_checkout_url: (rules.flutterwave_checkout_url || "").trim(),
        paystack_enabled: !!rules.paystack_enabled,
        paystack_checkout_url: (rules.paystack_checkout_url || "").trim(),
        bank_transfer_enabled: !!rules.bank_transfer_enabled,
        rate_source: rules.rate_source === "custom" ? "custom" : "open_er_api",
        rate_source_label: (rules.rate_source_label || "").trim(),
        rate_source_url: (rules.rate_source_url || "").trim(),
        // Clear the stored rates so the next visitor loads from the new source.
        rates_cache: {},
        rates_cached_at: null,
      };
      return storedConfig
        ? base44.entities.BillingConfig.update(storedConfig.id, payload)
        : base44.entities.BillingConfig.create(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["billingConfig"] });
      alert("Billing rules saved.");
    },
  });

  const saveStore = useMutation({
    mutationFn: () =>
      base44.entities.Company.update(company.id, {
        billing_status: billing.billing_status,
        billing_cycle: billing.billing_cycle,
        activation_fee: Number(billing.activation_fee) || 0,
        activation_paid: !!billing.activation_paid,
        subscription_amount: billing.subscription_amount === "" ? undefined : Number(billing.subscription_amount),
        next_billing_date: billing.next_billing_date || undefined,
        billing_override: !!billing.billing_override,
        billing_notes: billing.billing_notes || "",
        status: STATUS_FOR_BILLING[billing.billing_status] || "active",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companies"] });
      queryClient.invalidateQueries({ queryKey: ["companies_check"] });
      alert("Store billing updated.");
    },
  });

  const set = (field) => (value) => setBilling((prev) => ({ ...prev, [field]: value }));

  return (
    <div className="space-y-4">
      <Card className="border-purple-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="w-5 h-5 text-purple-600" />
            Plans & prices (developer only)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <Label className="text-sm font-semibold text-slate-700">Monthly (USD)</Label>
              <Input
                type="number"
                step="0.01"
                className="mt-1"
                value={rules.monthly_price}
                onChange={(e) => setRules({ ...rules, monthly_price: e.target.value })}
              />
              <p className="text-xs text-slate-500 mt-1">Unlimited products, branches and users</p>
            </div>
            <div>
              <Label className="text-sm font-semibold text-slate-700">Annual total (USD)</Label>
              <Input
                type="number"
                step="0.01"
                className="mt-1"
                value={rules.annual_price}
                onChange={(e) => setRules({ ...rules, annual_price: e.target.value })}
              />
              <p className="text-xs text-slate-500 mt-1">$48 × 12 = $576, covering 14 months</p>
            </div>
            <div>
              <Label className="text-sm font-semibold text-slate-700">Unlimited partnership (USD)</Label>
              <Input
                type="number"
                step="0.01"
                className="mt-1"
                value={rules.one_time_price}
                onChange={(e) => setRules({ ...rules, one_time_price: e.target.value })}
              />
              <p className="text-xs text-slate-500 mt-1">One-time, no renewal, no expiry</p>
            </div>
            <div>
              <Label className="text-sm font-semibold text-slate-700">Activation fee (USD)</Label>
              <Input
                type="number"
                step="0.01"
                className="mt-1"
                value={rules.activation_fee}
                onChange={(e) => setRules({ ...rules, activation_fee: e.target.value })}
              />
              <p className="text-xs text-slate-500 mt-1">Leave at 0 for no setup fee</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 p-3 border rounded-lg bg-slate-50">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                className="w-4 h-4 accent-blue-600"
                checked={!!rules.trials_enabled}
                onChange={(e) => setRules({ ...rules, trials_enabled: e.target.checked })}
              />
              Offer the free trial
            </label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                className="w-20 h-8"
                value={rules.trial_days}
                onChange={(e) => setRules({ ...rules, trial_days: e.target.value })}
                disabled={!rules.trials_enabled}
              />
              <span className="text-sm text-slate-600">days</span>
            </div>
            <p className="text-xs text-slate-500">Trial: 1 user, up to 25 products.</p>
          </div>

          <div>
            <Label className="text-sm font-semibold text-slate-700">Payment instructions for tenants</Label>
            <Textarea
              className="mt-1"
              rows={3}
              placeholder="e.g. Bank name, account number, or a payment link — shown on the activation screen"
              value={rules.payment_instructions || ""}
              onChange={(e) => setRules({ ...rules, payment_instructions: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-semibold text-slate-700">Pricing currency</Label>
              <Input
                className="mt-1"
                value={rules.pricing_currency || "USD"}
                onChange={(e) => setRules({ ...rules, pricing_currency: e.target.value.toUpperCase() })}
                placeholder="USD"
              />
              <p className="text-xs text-slate-500 mt-1">
                Plans are charged in this currency; visitors see their own currency converted.
              </p>
            </div>
            <div>
              <Label className="text-sm font-semibold text-slate-700">Legacy annual checkout link</Label>
              <Input
                className="mt-1"
                placeholder="Only used when no gateway link is set"
                value={rules.checkout_url_annual || ""}
                onChange={(e) => setRules({ ...rules, checkout_url_annual: e.target.value })}
              />
            </div>
          </div>

          <Button onClick={() => saveRules.mutate()} disabled={saveRules.isPending}>
            {saveRules.isPending ? "Saving..." : "Save plan rules"}
          </Button>
        </CardContent>
      </Card>

      <Card className="border-purple-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CreditCard className="w-5 h-5 text-purple-600" />
            Payment gateways
          </CardTitle>
          <p className="text-xs text-slate-500">
            Checkout offers only the gateways that are on and support the customer's country and
            currency. Payments are verified before a subscription status changes.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {GATEWAYS.map((gateway) => (
            <div key={gateway.id} className="rounded-lg border border-slate-200 p-3 space-y-2">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="w-4 h-4 mt-0.5 accent-purple-600"
                  checked={!!rules[gateway.enabledKey]}
                  onChange={(e) => setRules({ ...rules, [gateway.enabledKey]: e.target.checked })}
                />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-slate-900">{gateway.name}</span>
                  <span className="block text-xs text-slate-500">{gateway.blurb}</span>
                </span>
              </label>
              {gateway.linkKey && (
                <Input
                  className="text-xs"
                  placeholder={`${gateway.name} hosted checkout URL`}
                  value={rules[gateway.linkKey] || ""}
                  onChange={(e) => setRules({ ...rules, [gateway.linkKey]: e.target.value })}
                  disabled={!rules[gateway.enabledKey]}
                />
              )}
            </div>
          ))}
          <p className="text-xs text-slate-500">
            Leave a gateway's link empty to take that payment offline — the tenant then sees your
            payment instructions and the request waits for your confirmation.
          </p>
          <Button onClick={() => saveRules.mutate()} disabled={saveRules.isPending}>
            {saveRules.isPending ? "Saving..." : "Save gateway settings"}
          </Button>
        </CardContent>
      </Card>

      <Card className="border-purple-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Globe className="w-5 h-5 text-purple-600" />
            Currency conversion rate
          </CardTitle>
          <p className="text-xs text-slate-500">
            Plan prices stay in USD — this only sets the rate used to show a local equivalent.
            Customers always see the rate's source and when it was last updated. If no rate can be
            read, they see the USD price and a note that local conversion is unavailable.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label className="text-sm font-semibold text-slate-700">Rate source</Label>
            <DrawerSelect
              value={rules.rate_source || "open_er_api"}
              onValueChange={(value) => setRules({ ...rules, rate_source: value })}
              options={RATE_SOURCES}
              label="Rate source"
              triggerClassName="w-full mt-1 px-3 py-2 border border-slate-300 rounded-md text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-semibold text-slate-700">Source name shown to customers</Label>
              <Input
                className="mt-1"
                placeholder="e.g. Aboki FX — parallel market"
                value={rules.rate_source_label || ""}
                onChange={(e) => setRules({ ...rules, rate_source_label: e.target.value })}
              />
            </div>
            <div>
              <Label className="text-sm font-semibold text-slate-700">Custom feed URL (JSON)</Label>
              <Input
                className="mt-1"
                placeholder="https://…/rates.json"
                value={rules.rate_source_url || ""}
                onChange={(e) => setRules({ ...rules, rate_source_url: e.target.value })}
                disabled={rules.rate_source !== "custom"}
              />
              <p className="text-xs text-slate-500 mt-1">
                HTTPS only, no key needed. Any of {"{ rates: { NGN: 1540 } }"}, conversion_rates or a
                flat currency map works.
              </p>
            </div>
          </div>
          <Button onClick={() => saveRules.mutate()} disabled={saveRules.isPending}>
            {saveRules.isPending ? "Saving..." : "Save rate source"}
          </Button>
        </CardContent>
      </Card>

      {company && (
        <Card className="border-purple-200">
          <CardHeader>
            <CardTitle className="text-base">
              Store override — {company.store_name || company.name}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-semibold text-slate-700">Billing status</Label>
                <DrawerSelect
                  value={billing.billing_status}
                  onValueChange={set("billing_status")}
                  options={STATUS_OPTIONS}
                  label="Billing status"
                  triggerClassName="w-full mt-1 px-3 py-2 border border-slate-300 rounded-md text-sm"
                />
              </div>
              <div>
                <Label className="text-sm font-semibold text-slate-700">Billing cycle</Label>
                <DrawerSelect
                  value={billing.billing_cycle}
                  onValueChange={set("billing_cycle")}
                  options={CYCLE_OPTIONS}
                  label="Billing cycle"
                  triggerClassName="w-full mt-1 px-3 py-2 border border-slate-300 rounded-md text-sm"
                />
              </div>
              <div>
                <Label className="text-sm font-semibold text-slate-700">Activation fee for this store (USD)</Label>
                <Input
                  type="number"
                  step="0.01"
                  className="mt-1"
                  value={billing.activation_fee}
                  onChange={(e) => set("activation_fee")(e.target.value)}
                />
              </div>
              <div>
                <Label className="text-sm font-semibold text-slate-700">Amount charged per cycle (USD)</Label>
                <Input
                  type="number"
                  step="0.01"
                  className="mt-1"
                  placeholder="Uses the plan price when empty"
                  value={billing.subscription_amount}
                  onChange={(e) => set("subscription_amount")(e.target.value)}
                />
              </div>
              <div>
                <Label className="text-sm font-semibold text-slate-700">Paid through</Label>
                <Input
                  type="date"
                  className="mt-1"
                  value={billing.next_billing_date}
                  onChange={(e) => set("next_billing_date")(e.target.value)}
                />
                <p className="text-xs text-slate-500 mt-1">
                  The store locks after this date until renewed (ignored for exemptions)
                </p>
              </div>
              <div className="flex flex-col gap-2 justify-center">
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-blue-600"
                    checked={billing.activation_paid}
                    onChange={(e) => set("activation_paid")(e.target.checked)}
                  />
                  Activation fee received
                </label>
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-purple-600"
                    checked={billing.billing_override}
                    onChange={(e) => set("billing_override")(e.target.checked)}
                  />
                  Billing exemption for this store
                </label>
              </div>
            </div>

            <div>
              <Label className="text-sm font-semibold text-slate-700">Billing notes</Label>
              <Textarea
                className="mt-1"
                rows={3}
                placeholder="Who approved the exemption, payment dates, agreed discounts..."
                value={billing.billing_notes}
                onChange={(e) => set("billing_notes")(e.target.value)}
              />
              <p className="text-xs text-slate-500 mt-1">
                Notes are kept on the company record and show on the tenant's own subscription page.
              </p>
            </div>

            <Button
              onClick={() => saveStore.mutate()}
              disabled={saveStore.isPending}
              className="bg-purple-600 hover:bg-purple-700"
            >
              {saveStore.isPending ? "Saving..." : "Save store billing"}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}