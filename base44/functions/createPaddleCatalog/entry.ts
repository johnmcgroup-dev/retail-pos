import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

/**
 * Builds the subscription catalog in the Paddle account behind PADDLE_API_KEY.
 *
 * Run it once against the live account (environment: "live"). It is safe to run
 * again: products are matched by name and prices by their internal description,
 * so nothing is ever created twice. Pass dry_run: true to see the exact payloads
 * without writing anything.
 *
 * Basic      — USD 49.00 / month, USD 576.00 / year, 14-day free trial
 * Partnership — USD 3,500.00 one-time, no expiry (no trial: Paddle trials apply
 *               to recurring prices only)
 *
 * Country overrides (purchasing-power adjusted starting points, editable in the
 * Paddle dashboard afterwards):
 *   Basic monthly       GB £39.00 · IE €45.00 · AU A$75.00
 *   Basic annual        GB £459.00 · IE €529.00 · AU A$879.00
 *   Partnership         GB £2,790.00 · IE €3,220.00 · AU A$5,350.00
 *
 * Body: { environment?: 'live' | 'sandbox', dry_run?: boolean }
 */

const TAX_CATEGORY = 'saas';

const GB = (amount: string) => ({ country_codes: ['GB'], unit_price: { amount, currency_code: 'GBP' } });
const IE = (amount: string) => ({ country_codes: ['IE'], unit_price: { amount, currency_code: 'EUR' } });
const AU = (amount: string) => ({ country_codes: ['AU'], unit_price: { amount, currency_code: 'AUD' } });

const TRIAL = { interval: 'day', frequency: 14 };

const CATALOG = [
  {
    key: 'basic',
    name: 'Basic',
    description: 'My Retailer Pro — Basic plan: unlimited products, branches and users.',
    prices: [
      {
        key: 'basic_monthly',
        name: 'Basic — Monthly',
        description: 'basic_monthly',
        billing_cycle: { interval: 'month', frequency: 1 },
        trial_period: TRIAL,
        amount: '4900',
        currency_code: 'USD',
        overrides: [GB('3900'), IE('4500'), AU('7500')],
      },
      {
        key: 'basic_annual',
        name: 'Basic — Annual (14 months)',
        description: 'basic_annual',
        billing_cycle: { interval: 'year', frequency: 1 },
        trial_period: TRIAL,
        amount: '57600',
        currency_code: 'USD',
        overrides: [GB('45900'), IE('52900'), AU('87900')],
      },
    ],
  },
  {
    key: 'partnership',
    name: 'Partnership',
    description: 'My Retailer Pro — Partnership: unlimited, one payment, no expiry.',
    prices: [
      {
        key: 'partnership_lifetime',
        name: 'Partnership — Unlimited (one-time)',
        description: 'partnership_lifetime',
        billing_cycle: null,
        trial_period: null,
        amount: '350000',
        currency_code: 'USD',
        overrides: [GB('279000'), IE('322000'), AU('535000')],
      },
    ],
  },
];

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const me = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!me) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const level = String(me.role_level || me.role || 'user').toLowerCase();
    const allowed =
      ['super_admin', 'admin', 'owner'].includes(level) ||
      String(me.email || '').toLowerCase() === 'johnmcgroup@gmail.com';
    if (!allowed) return Response.json({ error: 'Forbidden' }, { status: 403 });

    const apiKey = process.env.PADDLE_API_KEY;
    if (!apiKey) {
      return Response.json(
        { error: 'PADDLE_API_KEY is not set — add your Paddle API key first.' },
        { status: 400 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const environment = body?.environment === 'sandbox' ? 'sandbox' : 'live';
    const dryRun = body?.dry_run === true;
    const apiBase = environment === 'sandbox' ? 'https://sandbox-api.paddle.com' : 'https://api.paddle.com';

    const paddle = async (path: string, init: RequestInit = {}) => {
      const res = await fetch(`${apiBase}${path}`, {
        ...init,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          ...(init.headers || {}),
        },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const detail = json?.error?.detail || json?.error?.code || `HTTP ${res.status}`;
        throw new Error(`Paddle ${init.method || 'GET'} ${path} failed: ${detail}`);
      }
      return json;
    };

    // Everything already in the account, so a second run creates nothing.
    const productsRes = await paddle('/products?status=active&per_page=200');
    const existingProducts: any[] = productsRes?.data || [];
    const existingPricesRes = await paddle('/prices?status=active&per_page=200');
    const existingPrices: any[] = existingPricesRes?.data || [];

    const created: any[] = [];
    const reused: any[] = [];
    const mapping: Record<string, any> = {};

    for (const plan of CATALOG) {
      let product = existingProducts.find((p) => p.name === plan.name);
      if (!product) {
        if (dryRun) {
          created.push({ product: plan.name, payload: { name: plan.name, tax_category: TAX_CATEGORY, description: plan.description } });
        } else {
          const res = await paddle('/products', {
            method: 'POST',
            body: JSON.stringify({ name: plan.name, tax_category: TAX_CATEGORY, description: plan.description }),
          });
          product = res.data;
          created.push({ product: plan.name, product_id: product.id });
        }
      } else {
        reused.push({ product: plan.name, product_id: product.id });
      }

      for (const price of plan.prices) {
        const payload: any = {
          product_id: product?.id,
          description: price.description,
          name: price.name,
          type: 'standard',
          unit_price: { amount: price.amount, currency_code: price.currency_code },
          unit_price_overrides: price.overrides,
        };
        if (price.billing_cycle) payload.billing_cycle = price.billing_cycle;
        if (price.trial_period) {
          payload.trial_period = price.trial_period;
          payload.requires_payment_method = true;
        }

        const existing = existingPrices.find(
          (p) => p.description === price.description && (!product?.id || p.product_id === product.id)
        );
        if (existing) {
          reused.push({ price: price.name, price_id: existing.id });
          mapping[price.key] = { product_id: product?.id, price_id: existing.id, amount: price.amount, currency: price.currency_code };
          continue;
        }

        if (dryRun) {
          created.push({ price: price.name, payload });
          mapping[price.key] = { product_id: product?.id, amount: price.amount, currency: price.currency_code };
          continue;
        }

        const res = await paddle('/prices', { method: 'POST', body: JSON.stringify(payload) });
        created.push({ price: price.name, price_id: res.data.id });
        mapping[price.key] = { product_id: product.id, price_id: res.data.id, amount: price.amount, currency: price.currency_code };
      }
    }

    return Response.json({
      success: true,
      environment,
      dry_run: dryRun,
      created,
      reused,
      mapping,
      note: 'Basic monthly/annual carry a 14-day trial. The Partnership price is one-time, so Paddle cannot attach a trial to it.',
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}