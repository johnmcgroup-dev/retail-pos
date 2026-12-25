/**
 * Payment gateways the platform can accept, and which of them apply to a
 * visitor's country and currency.
 *
 * The developer switches gateways on in Company Setup → Subscription and pastes
 * each gateway's hosted checkout page. Checkout then offers only the gateways
 * that are enabled AND support the customer's country/currency.
 */

export const GATEWAYS = [
  {
    id: "stripe",
    name: "Stripe",
    blurb: "Cards, Apple Pay and Google Pay — most countries",
    enabledKey: "stripe_enabled",
    linkKey: "stripe_checkout_url",
    currencies: null,
    countries: null,
  },
  {
    id: "paddle",
    name: "Paddle",
    blurb: "Worldwide cards, Apple Pay, Google Pay and local methods — tax handled by Paddle",
    enabledKey: "paddle_enabled",
    linkKey: "paddle_checkout_url",
    currencies: null,
    countries: null,
  },
  {
    id: "flutterwave",
    name: "Flutterwave",
    blurb: "Cards, bank transfer and mobile money across Africa",
    enabledKey: "flutterwave_enabled",
    linkKey: "flutterwave_checkout_url",
    currencies: ["NGN", "GHS", "KES", "ZAR", "UGX", "TZS", "RWF", "XAF", "XOF", "USD", "EUR", "GBP"],
    countries: ["NG", "GH", "KE", "ZA", "UG", "TZ", "RW", "CM", "CI", "SN"],
  },
  {
    id: "paystack",
    name: "Paystack",
    blurb: "Cards and bank transfer in Nigeria, Ghana, Kenya and South Africa",
    enabledKey: "paystack_enabled",
    linkKey: "paystack_checkout_url",
    currencies: ["NGN", "GHS", "ZAR", "KES", "USD"],
    countries: ["NG", "GH", "ZA", "KE"],
  },
  {
    id: "bank_transfer",
    name: "Bank transfer",
    blurb: "Pay into the account shown, confirmed by our team",
    enabledKey: "bank_transfer_enabled",
    manual: true,
    currencies: null,
    countries: null,
  },
];

export function availableGateways(country, currency, config = {}) {
  return GATEWAYS.filter((gateway) => {
    if (!config[gateway.enabledKey]) return false;
    if (gateway.currencies && !gateway.currencies.includes(currency)) return false;
    if (gateway.countries && country && !gateway.countries.includes(country)) return false;
    return true;
  });
}

/** The hosted checkout page for a gateway, with the store reference attached. */
export function gatewayLink(gateway, config, { reference, plan, amount, currency }) {
  if (!gateway?.linkKey) return "";
  const base = String(config?.[gateway.linkKey] || "").trim();
  if (!base) return "";
  try {
    const url = new URL(base);
    if (reference) url.searchParams.set("client_reference_id", reference);
    if (plan) url.searchParams.set("plan", plan);
    if (amount) url.searchParams.set("amount", amount);
    if (currency) url.searchParams.set("currency", currency);
    return url.toString();
  } catch (_) {
    return base;
  }
}