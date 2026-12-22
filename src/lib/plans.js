/**
 * The four plans sold on the signup and pricing screens.
 *
 * Prices are held in US dollars (the platform's billing currency) and converted
 * for display by `usePricing`. The developer can override the three dollar
 * amounts in Company Setup → Subscription; the terms text below always states
 * the arithmetic, so a changed price still reads correctly.
 */

export const PLAN_ORDER = ["trial", "monthly", "annual", "unlimited"];

export const ANNUAL_RATE_USD = 48;
export const ANNUAL_PAID_MONTHS = 12;
export const ANNUAL_FREE_MONTHS = 2;
export const ANNUAL_COVERED_MONTHS = ANNUAL_PAID_MONTHS + ANNUAL_FREE_MONTHS;

export const PLANS = {
  trial: {
    id: "trial",
    name: "14-day free trial",
    priceNote: "Free",
    cadence: "for 14 days",
    tagline: "Run the whole shop for two weeks",
    highlights: [
      "1 user account",
      "Up to 25 products",
      "Every feature, no card required",
      "Starts the day you open the store",
    ],
    limits: { users: 1, products: 25, days: 14 },
    terms:
      "14 days of full access from the day the store opens. Includes 1 user account and up to 25 products. " +
      "No card needed — on day 15 the store locks until you pick a paid plan.",
  },
  monthly: {
    id: "monthly",
    name: "Monthly",
    priceNote: "$49",
    cadence: "per month",
    tagline: "Pay as you go, cancel anytime",
    highlights: [
      "Unlimited products",
      "Multiple branches",
      "Unlimited user accounts",
      "Billed every month",
    ],
    limits: { users: null, products: null },
    terms:
      "$49 per month, billed monthly. Unlimited products, multiple branches and unlimited user accounts. " +
      "Cancel anytime — access runs to the end of the month you have already paid for.",
  },
  annual: {
    id: "annual",
    name: "Annual",
    priceNote: "$576",
    cadence: "per year",
    tagline: "Two months free",
    highlights: [
      "$48 × 12 months = $576",
      "Covers 14 months of access",
      "2 extra months free",
      "Unlimited products, branches & users",
    ],
    limits: { users: null, products: null },
    terms:
      "$48 × 12 = $576 charged once, covering 14 months of access: 12 paid months plus 2 free. " +
      "Access runs for exactly 14 months from the day the payment is confirmed, then renews at the " +
      "same annual price unless you cancel before then. That is about $41.14 a month — $110 less than " +
      "14 months on the monthly plan. Unlimited products, multiple branches and unlimited user accounts.",
  },
  unlimited: {
    id: "unlimited",
    name: "Unlimited partnership",
    priceNote: "$3,500",
    cadence: "one-time payment",
    tagline: "Pay once, never renew",
    highlights: [
      "Unlimited product registration",
      "Unlimited branches & users",
      "Every module, plus email support",
      "No renewal, no expiry",
    ],
    limits: { users: null, products: null, noExpiry: true },
    terms:
      "$3,500 paid once. What it includes: unlimited product registration, unlimited branches and " +
      "unlimited user accounts; every module in the app (POS, inventory, purchasing, accounting, " +
      "payroll, loyalty, deliveries and the online store); updates for the life of the account; and " +
      "email support. No renewal and no expiry date — the store stays open for as long as the account " +
      "exists, with no further subscription charges.",
  },
};

export function planUsd(id, config) {
  const cfg = config || {};
  if (id === "trial") return 0;
  if (id === "unlimited") return Number(cfg.one_time_price ?? 3500);
  if (id === "monthly") return Number(cfg.monthly_price ?? 49);
  return Number(cfg.annual_price ?? 576);
}

/** The arithmetic behind the annual plan, so the terms can state it exactly. */
export function annualBreakdown(config) {
  const total = planUsd("annual", config);
  const paidMonths = ANNUAL_PAID_MONTHS;
  const perMonth = total / paidMonths;
  const monthlyEquivalent = total / ANNUAL_COVERED_MONTHS;
  const savingVsMonthly = planUsd("monthly", config) * ANNUAL_COVERED_MONTHS - total;
  return {
    perMonth,
    paidMonths,
    freeMonths: ANNUAL_FREE_MONTHS,
    coveredMonths: ANNUAL_COVERED_MONTHS,
    total,
    monthlyEquivalent,
    savingVsMonthly,
  };
}

export function planLimits(id) {
  return PLANS[id]?.limits || PLANS.monthly.limits;
}

/** Which of the four plans a store is on, from its stored fields. */
export function planForCompany(company) {
  if (!company) return "monthly";
  if (company.subscription_plan === "trial") return "trial";
  if (company.subscription_plan === "one_time") return "unlimited";
  if (company.billing_cycle === "annual" || company.subscription_plan === "annual" || company.subscription_plan === "yearly") {
    return "annual";
  }
  return "monthly";
}

/** Plan ids map onto the two billing cycles stored on a company. */
export function billingCycleFor(planId) {
  return planId === "annual" ? "annual" : "monthly";
}