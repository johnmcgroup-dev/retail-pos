/**
 * Country → currency resolution, live exchange rates and money formatting.
 *
 * Plan prices are quoted in USD, so a visitor in Nigeria sees naira, one in the
 * UK pounds, and so on. The visitor can always change the country and the
 * currency by hand; the choice is remembered on the device.
 */

export const COUNTRIES = [
  { code: "NG", name: "Nigeria", currency: "NGN" },
  { code: "US", name: "United States", currency: "USD" },
  { code: "GB", name: "United Kingdom", currency: "GBP" },
  { code: "CA", name: "Canada", currency: "CAD" },
  { code: "DE", name: "Germany", currency: "EUR" },
  { code: "FR", name: "France", currency: "EUR" },
  { code: "IE", name: "Ireland", currency: "EUR" },
  { code: "NL", name: "Netherlands", currency: "EUR" },
  { code: "ES", name: "Spain", currency: "EUR" },
  { code: "IT", name: "Italy", currency: "EUR" },
  { code: "PT", name: "Portugal", currency: "EUR" },
  { code: "BE", name: "Belgium", currency: "EUR" },
  { code: "AT", name: "Austria", currency: "EUR" },
  { code: "GH", name: "Ghana", currency: "GHS" },
  { code: "KE", name: "Kenya", currency: "KES" },
  { code: "ZA", name: "South Africa", currency: "ZAR" },
  { code: "UG", name: "Uganda", currency: "UGX" },
  { code: "TZ", name: "Tanzania", currency: "TZS" },
  { code: "RW", name: "Rwanda", currency: "RWF" },
  { code: "EG", name: "Egypt", currency: "EGP" },
  { code: "CM", name: "Cameroon", currency: "XAF" },
  { code: "CI", name: "Côte d'Ivoire", currency: "XOF" },
  { code: "SN", name: "Senegal", currency: "XOF" },
  { code: "AE", name: "United Arab Emirates", currency: "AED" },
  { code: "SA", name: "Saudi Arabia", currency: "SAR" },
  { code: "IN", name: "India", currency: "INR" },
  { code: "AU", name: "Australia", currency: "AUD" },
  { code: "NZ", name: "New Zealand", currency: "NZD" },
  { code: "BR", name: "Brazil", currency: "BRL" },
  { code: "MX", name: "Mexico", currency: "MXN" },
  { code: "JP", name: "Japan", currency: "JPY" },
  { code: "CN", name: "China", currency: "CNY" },
  { code: "TR", name: "Türkiye", currency: "TRY" },
  { code: "PK", name: "Pakistan", currency: "PKR" },
  { code: "CH", name: "Switzerland", currency: "CHF" },
  { code: "SE", name: "Sweden", currency: "SEK" },
  { code: "NO", name: "Norway", currency: "NOK" },
  { code: "DK", name: "Denmark", currency: "DKK" },
  { code: "PL", name: "Poland", currency: "PLN" },
];

export const CURRENCIES = [...new Set(COUNTRIES.map((c) => c.currency))].sort();

/** Used until a live rate arrives, and if the rate service cannot be reached. */
export const FALLBACK_RATES = {
  USD: 1,
  NGN: 1500,
  GBP: 0.79,
  EUR: 0.92,
  CAD: 1.36,
  AUD: 1.52,
  NZD: 1.66,
  GHS: 15.5,
  KES: 129,
  ZAR: 18.2,
  UGX: 3700,
  TZS: 2650,
  RWF: 1330,
  EGP: 48,
  XAF: 604,
  XOF: 604,
  AED: 3.67,
  SAR: 3.75,
  INR: 84,
  BRL: 5.6,
  MXN: 18.5,
  JPY: 152,
  CNY: 7.2,
  TRY: 34,
  PKR: 278,
  CHF: 0.88,
  SEK: 10.5,
  NOK: 10.7,
  DKK: 6.9,
  PLN: 4,
};

export const RATES_URL = "https://open.er-api.com/v6/latest/USD";
const RATES_CACHE_KEY = "mrp-fx-rates";
const RATES_TTL = 12 * 60 * 60 * 1000;
const COUNTRY_KEY = "mrp-pricing-country";
const CURRENCY_KEY = "mrp-pricing-currency";

export function currencyForCountry(code) {
  return COUNTRIES.find((c) => c.code === code)?.currency || "USD";
}

export function countryName(code) {
  return COUNTRIES.find((c) => c.code === code)?.name || code || "—";
}

const TIMEZONE_COUNTRY = {
  "Africa/Lagos": "NG",
  "Africa/Accra": "GH",
  "Africa/Nairobi": "KE",
  "Africa/Johannesburg": "ZA",
  "Africa/Kampala": "UG",
  "Africa/Dar_es_Salaam": "TZ",
  "Africa/Kigali": "RW",
  "Africa/Cairo": "EG",
  "Africa/Douala": "CM",
  "Africa/Abidjan": "CI",
  "Africa/Dakar": "SN",
  "Europe/London": "GB",
  "Europe/Dublin": "IE",
  "Europe/Berlin": "DE",
  "Europe/Paris": "FR",
  "Europe/Amsterdam": "NL",
  "Europe/Madrid": "ES",
  "Europe/Rome": "IT",
  "Europe/Lisbon": "PT",
  "Europe/Brussels": "BE",
  "Europe/Vienna": "AT",
  "Europe/Zurich": "CH",
  "Europe/Stockholm": "SE",
  "Europe/Oslo": "NO",
  "Europe/Copenhagen": "DK",
  "Europe/Warsaw": "PL",
  "Europe/Istanbul": "TR",
  "America/New_York": "US",
  "America/Chicago": "US",
  "America/Denver": "US",
  "America/Los_Angeles": "US",
  "America/Toronto": "CA",
  "America/Vancouver": "CA",
  "America/Sao_Paulo": "BR",
  "America/Mexico_City": "MX",
  "Asia/Dubai": "AE",
  "Asia/Riyadh": "SA",
  "Asia/Kolkata": "IN",
  "Asia/Karachi": "PK",
  "Asia/Tokyo": "JP",
  "Asia/Shanghai": "CN",
  "Australia/Sydney": "AU",
  "Pacific/Auckland": "NZ",
};

/** Best-effort country guess from the browser — always overridable. */
export function guessCountry() {
  try {
    const stored = localStorage.getItem(COUNTRY_KEY);
    if (stored && COUNTRIES.some((c) => c.code === stored)) return stored;
  } catch (_) {}
  try {
    const region = String(navigator.language || "").split("-")[1];
    if (region && COUNTRIES.some((c) => c.code === region.toUpperCase())) {
      return region.toUpperCase();
    }
  } catch (_) {}
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (TIMEZONE_COUNTRY[zone]) return TIMEZONE_COUNTRY[zone];
  } catch (_) {}
  return "US";
}

export function storedCurrency() {
  try {
    return localStorage.getItem(CURRENCY_KEY) || "";
  } catch (_) {
    return "";
  }
}

export function rememberPricing(country, currency) {
  try {
    if (country) localStorage.setItem(COUNTRY_KEY, country);
    if (currency) localStorage.setItem(CURRENCY_KEY, currency);
  } catch (_) {}
}

export function formatMoney(amount, currency = "USD") {
  const value = Number(amount || 0);
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: value % 1 === 0 ? 0 : 2,
      maximumFractionDigits: value % 1 === 0 ? 0 : 2,
    }).format(value);
  } catch (_) {
    return `${currency} ${value.toFixed(value % 1 === 0 ? 0 : 2)}`;
  }
}

/** Cached rates, refreshed from the public rate service every 12 hours. */
export async function loadRates() {
  try {
    const cached = JSON.parse(localStorage.getItem(RATES_CACHE_KEY) || "null");
    if (cached && cached.rates && Date.now() - cached.fetchedAt < RATES_TTL) {
      return { rates: cached.rates, live: true, fetchedAt: cached.fetchedAt };
    }
  } catch (_) {}

  try {
    const res = await fetch(RATES_URL);
    const json = await res.json();
    if (json?.rates) {
      const rates = { ...FALLBACK_RATES, ...json.rates };
      try {
        localStorage.setItem(
          RATES_CACHE_KEY,
          JSON.stringify({ rates, fetchedAt: Date.now() })
        );
      } catch (_) {}
      return { rates, live: true, fetchedAt: Date.now() };
    }
  } catch (_) {}

  try {
    const cached = JSON.parse(localStorage.getItem(RATES_CACHE_KEY) || "null");
    if (cached?.rates) return { rates: cached.rates, live: false, fetchedAt: cached.fetchedAt };
  } catch (_) {}

  return { rates: FALLBACK_RATES, live: false, fetchedAt: null };
}