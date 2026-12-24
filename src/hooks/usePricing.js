import { useEffect, useMemo, useState } from "react";
import {
  COUNTRIES,
  currencyForCountry,
  formatMoney,
  guessCountry,
  loadRates,
  rememberPricing,
  storedCurrency,
} from "@/lib/currency";

/**
 * Country + currency for every price shown to a visitor, with conversion from the
 * USD plan prices. The visitor's pick is remembered on the device. When no
 * reliable rate is available the USD price is shown instead of a made-up number.
 */
export default function usePricing() {
  const [country, setCountryState] = useState(() => guessCountry());
  const [currency, setCurrencyState] = useState(() => storedCurrency() || currencyForCountry(guessCountry()));
  const [rates, setRates] = useState(null);
  const [source, setSource] = useState("");
  const [fetchedAt, setFetchedAt] = useState(null);
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    let active = true;
    loadRates().then((result) => {
      if (!active) return;
      setRates(result.rates);
      setSource(result.source || "");
      setFetchedAt(result.fetchedAt);
      setAvailable(!!result.available);
    });
    return () => {
      active = false;
    };
  }, []);

  const rate = available ? rates?.[currency] ?? null : null;

  const value = useMemo(
    () => ({
      country,
      countryLabel: COUNTRIES.find((c) => c.code === country)?.name || country,
      currency,
      rate,
      ratesReady: !!rates,
      live: available,
      conversionAvailable: !!rate,
      rateSource: source,
      rateUpdatedAt: fetchedAt,
      fetchedAt,
      countries: COUNTRIES,
      setCountry(next) {
        const code = String(next || "").toUpperCase();
        const nextCurrency = currencyForCountry(code);
        setCountryState(code);
        setCurrencyState(nextCurrency);
        rememberPricing(code, nextCurrency);
      },
      setCurrency(next) {
        const code = String(next || "").toUpperCase();
        setCurrencyState(code);
        rememberPricing(country, code);
      },
      convert(usd) {
        return Number(usd || 0) * (rate || 1);
      },
      /** The amount due in whole units of the currency it is actually charged in. */
      amount(usd) {
        return rate ? Math.round(Number(usd || 0) * rate) : Number(usd || 0);
      },
      /** The currency a tenant is charged in: their own when a live rate exists. */
      chargeCurrency: rate ? currency : "USD",
      /** "$49" → "₦73,500" for the selected currency, or "$49" when no rate. */
      format(usd) {
        if (!rate) return formatMoney(Number(usd || 0), "USD");
        return formatMoney(Number(usd || 0) * rate, currency);
      },
      /** The USD reference amount, always shown beside a converted price. */
      usd(usd) {
        return formatMoney(Number(usd || 0), "USD");
      },
    }),
    [country, currency, rate, rates, available, source, fetchedAt]
  );

  return value;
}