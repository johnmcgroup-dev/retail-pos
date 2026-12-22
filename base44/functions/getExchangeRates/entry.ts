import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// The USD base prices are the billing reference; this function only supplies the
// conversion rate shown to a visitor. The source is configurable from the
// developer billing console, so it can point at a parallel/black-market feed.
const PRESET_URL = 'https://open.er-api.com/v6/latest/USD';
const PRESET_LABEL = 'Open Exchange Rates API (market rate)';
const CACHE_MS = 6 * 60 * 60 * 1000;

/** Pull a { CODE: rate } map out of the shapes rate feeds commonly return. */
function pickRates(json: any): Record<string, number> | null {
  const candidates = [json?.rates, json?.conversion_rates, json?.data?.rates, json?.data, json];
  for (const candidate of candidates) {
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) continue;
    const entries = Object.entries(candidate).filter(
      ([code, value]) => /^[A-Z]{3}$/.test(code) && typeof value === 'number' && Number.isFinite(value) && value > 0
    ) as [string, number][];
    if (entries.length > 0) return Object.fromEntries(entries);
  }
  return null;
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const configs = await base44.asServiceRole.entities.BillingConfig.list();
    const config: any = configs[0] || {};

    const customUrl = String(config.rate_source_url || '').trim();
    const useCustom = config.rate_source === 'custom' && customUrl.startsWith('https://');
    const url = useCustom ? customUrl : PRESET_URL;
    const label = String(config.rate_source_label || '').trim() || (useCustom ? 'Custom rate feed' : PRESET_LABEL);

    // Serve the cached rates while they are still fresh.
    const cached = config.rates_cache && typeof config.rates_cache === 'object' ? config.rates_cache : null;
    const cachedAt = config.rates_cached_at ? Date.parse(config.rates_cached_at) : NaN;
    if (cached && Object.keys(cached).length > 0 && Number.isFinite(cachedAt) && Date.now() - cachedAt < CACHE_MS) {
      return Response.json({
        ok: true,
        base: 'USD',
        rates: cached,
        source: label,
        source_url: url,
        fetched_at: new Date(cachedAt).toISOString(),
        cached: true,
      });
    }

    let rates: Record<string, number> | null = null;
    try {
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) throw new Error(`Rate feed returned ${res.status}`);
      rates = pickRates(await res.json());
      if (!rates) throw new Error('Rate feed contained no usable rates');
    } catch (error: any) {
      // No rate is better than an invented one: the caller falls back to USD.
      return Response.json({ ok: false, base: 'USD', source: label, reason: error.message });
    }

    const fetchedAt = new Date().toISOString();
    rates.USD = 1;
    if (config.id) {
      await base44.asServiceRole.entities.BillingConfig
        .update(config.id, { rates_cache: rates, rates_cached_at: fetchedAt })
        .catch(() => {});
    }

    return Response.json({ ok: true, base: 'USD', rates, source: label, source_url: url, fetched_at: fetchedAt });
  } catch (error: any) {
    return Response.json({ ok: false, base: 'USD', reason: error.message }, { status: 200 });
  }
}