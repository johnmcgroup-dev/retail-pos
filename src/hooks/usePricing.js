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
 * Country + currency for every price shown to a visitor, with live conversion
 * from the USD plan prices. The visitor's pick is remembered on the device.
 */
export default function usePricing() {
  const [country, setCountryState] = useState(() => guessCountry());
  const [currency, setCurrencyState] = useState(() => storedCurrency() || currencyForCountry(guessCountry()));
  const [rates, setRates] = useState(null);
  const [live, setLive] = useState(false);
  const [fetchedAt, setFetchedAt] = useState(null);

  useEffect(() => {
    let active = true;
    loadRates().then((result) => {
      if (!active) return;
      setRates(result.rates);
      setLive(result.live);
      setFetchedAt(result.fetchedAt);
    });
    return () => {
      active = false;
    };
  }, []);

  const rate = rates?.[currency] ?? null;

  const value = useMemo(
    () => ({
      country,
      countryLabel: COUNTRIES.find((c) => c.code === country)?.name || country,
      currency,
      rate,
      ratesReady: !!rates,
      live,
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
      /** "$49" → "₦73,500" for the selected currency. */
      format(usd) {
        return formatMoney(Number(usd || 0) * (rate || 1), currency);
      },
    }),
    [country, currency, rate, rates, live, fetchedAt]
  );

  return value;
}