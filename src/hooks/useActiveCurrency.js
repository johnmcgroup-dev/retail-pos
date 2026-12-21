import { useSyncExternalStore } from "react";
import {
  formatCurrency,
  getActiveCurrency,
  getCurrencySymbol,
  subscribeCurrency,
} from "@/utils/currencyStore";

/**
 * The store's selected country/currency, live. Screens using this redraw the
 * moment the currency changes, so the symbol is never stale.
 */
export function useActiveCurrency() {
  const currency = useSyncExternalStore(subscribeCurrency, getActiveCurrency, getActiveCurrency);
  return {
    currency,
    symbol: getCurrencySymbol(currency),
    format: (amount) => formatCurrency(amount, currency),
  };
}

export default useActiveCurrency;