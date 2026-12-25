/**
 * Subscription billing rules.
 *
 * Plans are quoted in US dollars and sold as four options: a 14-day free trial,
 * monthly, annual (12 months paid + 2 free = 14 months of access) and a one-time
 * unlimited partnership. A store is only open while its billing status is
 * active, complimentary, or the developer has granted manual access.
 * The developer can change every number here from Company Setup → Subscription.
 */

import { formatMoney } from "@/lib/currency";
import { ANNUAL_COVERED_MONTHS, planForCompany, planUsd } from "@/lib/plans";

export const BILLING_DEFAULTS = {
  activation_fee: 0,
  first_month_price: 0,
  annual_price: 576,
  monthly_price: 49,
  one_time_price: 3500,
  trials_enabled: true,
  trial_days: 14,
  pricing_currency: "USD",
  payment_instructions: "",
  checkout_url_annual: "",
  checkout_url_monthly: "",
  checkout_url_first_month: "",
  stripe_enabled: true,
  stripe_checkout_url: "",
  paddle_enabled: false,
  paddle_checkout_url: "",
  flutterwave_enabled: false,
  flutterwave_checkout_url: "",
  paystack_enabled: false,
  paystack_checkout_url: "",
  bank_transfer_enabled: true,
};

/** Readable name of each plan, used wherever a plan is shown to a tenant. */
export const PLAN_LABELS = {
  trial: "14-day free trial",
  first_month: "First month",
  monthly: "Monthly",
  annual: "Annual",
  unlimited: "Unlimited partnership",
  one_time: "Unlimited partnership",
};

export function planLabel(plan) {
  return PLAN_LABELS[plan] || PLAN_LABELS.monthly;
}

const STATUS_LABELS = {
  pending_activation: "Awaiting activation",
  active: "Active",
  past_due: "Payment due",
  suspended: "Suspended",
  comped: "Complimentary",
};

/** Plan amounts are in USD; every screen converts them for the visitor. */
export function money(value) {
  return formatMoney(Number(value || 0), "USD");
}

export function withDefaults(config) {
  return { ...BILLING_DEFAULTS, ...(config || {}) };
}

export function priceFor(plan, config) {
  return planUsd(plan, withDefaults(config));
}

/**
 * The hosted checkout page a tenant is sent to for the plan they picked.
 * The reference is attached so the payment can be matched to the store.
 */
export function checkoutLinkFor(cycle, config, reference) {
  const cfg = withDefaults(config);
  const link =
    (cycle === "first_month"
      ? cfg.checkout_url_first_month
      : cycle === "monthly"
      ? cfg.checkout_url_monthly
      : cfg.checkout_url_annual) || "";
  if (!link) return "";
  try {
    const url = new URL(link);
    if (reference) url.searchParams.set("client_reference_id", reference);
    return url.toString();
  } catch (_) {
    return link;
  }
}

/** What the annual plan saves against paying monthly for the same 14 months. */
export function annualSaving(config) {
  const cfg = withDefaults(config);
  return cfg.monthly_price * ANNUAL_COVERED_MONTHS - cfg.annual_price;
}

export function activationFee(company, config) {
  const cfg = withDefaults(config);
  return Number(company?.activation_fee ?? cfg.activation_fee);
}

/** Date the next cycle falls due, one cycle after `from`. */
export function addCycle(from, cycle) {
  const date = new Date(from || Date.now());
  if (cycle === "monthly" || cycle === "first_month") date.setMonth(date.getMonth() + 1);
  else date.setFullYear(date.getFullYear() + 1);
  return date.toISOString().split("T")[0];
}

/** Date a fresh 14-day trial ends. */
export function trialEndDate(days = 14) {
  const date = new Date();
  date.setDate(date.getDate() + Number(days || 14));
  return date.toISOString().split("T")[0];
}

function startOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

/**
 * Where a tenant stands with billing — `locked` is what the app gate keys off.
 *
 * Stores created before subscription billing carry no billing_status: they stay
 * open while their legacy status is active, and are asked to subscribe once it
 * is not.
 */
export function billingState(company) {
  if (!company) return { status: "active", label: STATUS_LABELS.active, locked: false };

  if (company.billing_override) {
    return { status: "comped", label: "Manual billing — access granted", locked: false };
  }

  // A one-time unlimited partnership never renews, so it never falls due.
  if (company.subscription_plan === "one_time") {
    return { status: "active", label: "Unlimited partnership — no expiry", locked: false };
  }

  if (!company.billing_status) {
    const legacyOpen = company.status === "active";
    return {
      status: legacyOpen ? "active" : "pending_activation",
      label: legacyOpen ? STATUS_LABELS.active : STATUS_LABELS.past_due,
      locked: !legacyOpen,
    };
  }

  if (company.billing_status === "comped") {
    return { status: "comped", label: STATUS_LABELS.comped, locked: false };
  }

  if (company.billing_status === "suspended") {
    return { status: "suspended", label: STATUS_LABELS.suspended, locked: true };
  }

  if (company.billing_status === "active") {
    const due = company.next_billing_date ? new Date(company.next_billing_date) : null;
    if (due && due < startOfToday()) {
      return { status: "past_due", label: STATUS_LABELS.past_due, locked: true };
    }
    return { status: "active", label: STATUS_LABELS.active, locked: false };
  }

  return {
    status: company.billing_status,
    label: STATUS_LABELS[company.billing_status] || STATUS_LABELS.past_due,
    locked: true,
  };
}

/** What the store owes right now: setup fee (if unpaid) plus one billing cycle. */
export function amountDue(company, config) {
  if (!billingState(company).locked) return 0;
  const plan = planForCompany(company);
  const setup = company?.activation_paid ? 0 : activationFee(company, config);
  return setup + priceFor(plan, config);
}

/** Legacy `status` value that matches a billing status, so older screens agree. */
export const STATUS_FOR_BILLING = {
  pending_activation: "pending_payment",
  active: "active",
  past_due: "expired",
  suspended: "suspended",
  comped: "active",
};