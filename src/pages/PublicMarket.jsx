import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { base44 } from "@/api/base44Client";
import PublicOrderDialog from "@/components/market/PublicOrderDialog";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/components/utils";
import { ArrowRight, Megaphone, Search, ShoppingBag, Store } from "lucide-react";

/**
 * Public marketplace — the products tenants are promoting, open to anyone with
 * the link. Visitors order straight from the store without signing in; the
 * order lands in that tenant's Online Orders.
 */
export default function PublicMarket() {
  const [search, setSearch] = useState("");
  const [ordering, setOrdering] = useState(null);

  const { data: promotions = [], isLoading } = useQuery({
    queryKey: ["public-promotions"],
    queryFn: async () => {
      const page = await base44.entities.PublicPromotion.filter(
        { is_active: true },
        { sort: "-created_date", limit: 120 }
      );
      return page.items || [];
    },
  });

  const today = format(new Date(), "yyyy-MM-dd");
  const live = useMemo(
    () => promotions.filter((promo) => !promo.ends_on || promo.ends_on >= today),
    [promotions, today]
  );

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return live;
    return live.filter((promo) =>
      [promo.product_name, promo.company_name, promo.headline, promo.description].some((value) =>
        (value || "").toLowerCase().includes(term)
      )
    );
  }, [live, search]);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-900 text-white">
        <div className="max-w-5xl mx-auto px-4 py-8 md:py-12">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-blue-200">
            <Megaphone className="w-4 h-4" />
            Deals from local stores
          </div>
          <h1 className="mt-2 text-2xl md:text-4xl font-extrabold leading-tight">
            Order from the shops around you
          </h1>
          <p className="mt-2 text-sm text-blue-100/90 max-w-xl">
            Products these stores are promoting right now. Order in a few taps — no account, no app to
            install. The store calls you to confirm and delivers to your door.
          </p>
          <div className="mt-5 max-w-md relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search a product or a store"
              className="pl-9 bg-white text-slate-900 border-transparent h-11"
            />
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 md:py-8">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin" />
          </div>
        ) : visible.length === 0 ? (
          <div className="text-center py-20">
            <ShoppingBag className="w-14 h-14 text-slate-200 mx-auto mb-3" />
            <p className="text-slate-600 font-medium">
              {live.length === 0 ? "No stores are promoting products right now." : `Nothing matches “${search.trim()}”`}
            </p>
            <p className="text-sm text-slate-400 mt-1">
              {live.length === 0
                ? "Check back soon — new deals are added every week."
                : "Try a shorter search, or clear it to see everything."}
            </p>
            {live.length > 0 && (
              <Button variant="outline" className="mt-4" onClick={() => setSearch("")}>
                Show all deals
              </Button>
            )}
          </div>
        ) : (
          <>
            <p className="text-xs text-slate-500 mb-3">
              {visible.length} {visible.length === 1 ? "deal" : "deals"} available
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {visible.map((promo) => (
                <div
                  key={promo.id}
                  className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm flex flex-col"
                >
                  <div className="relative aspect-[4/3] bg-slate-100">
                    {promo.image_url ? (
                      <img
                        src={promo.image_url}
                        alt={promo.product_name}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ShoppingBag className="w-10 h-10 text-slate-300" />
                      </div>
                    )}
                    {promo.headline && (
                      <span className="absolute top-2 left-2 rounded-full bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 max-w-[85%] truncate">
                        {promo.headline}
                      </span>
                    )}
                  </div>

                  <div className="p-3 flex-1 flex flex-col">
                    <p className="text-sm font-bold text-slate-900 line-clamp-2">{promo.product_name}</p>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                      <Store className="w-3 h-3 flex-shrink-0" />
                      {promo.company_name || "Store"}
                    </p>
                    {promo.description && (
                      <p className="text-[11px] text-slate-600 mt-1.5 line-clamp-2">{promo.description}</p>
                    )}
                    <div className="mt-auto pt-3 flex items-end justify-between gap-2">
                      <div>
                        <p className="text-base font-extrabold text-slate-900">
                          {formatCurrency(promo.price, promo.currency || "NGN")}
                        </p>
                        {promo.ends_on && (
                          <p className="text-[10px] text-slate-400">
                            Offer ends {format(new Date(promo.ends_on), "d MMM")}
                          </p>
                        )}
                      </div>
                      <Button
                        size="sm"
                        onClick={() => setOrdering(promo)}
                        className="bg-green-600 hover:bg-green-700 gap-1"
                      >
                        Order
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>

                  {promo.store_slug && (
                    <a
                      href={`/store/${promo.store_slug}`}
                      className="border-t border-slate-100 px-3 py-2 text-[11px] font-semibold text-blue-700 hover:bg-blue-50 flex items-center justify-between"
                    >
                      See everything in this store
                      <ArrowRight className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-4 text-center">
          <p className="text-sm font-bold text-slate-900">Run a shop?</p>
          <p className="text-xs text-slate-500 mt-1">
            Promote your own products here and take orders from customers who are not signed in.
          </p>
          <a
            href="/"
            className="inline-flex items-center gap-1.5 mt-3 text-sm font-semibold text-blue-700 hover:text-blue-800"
          >
            Get My Retailer Pro
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </main>

      <footer className="text-center text-[11px] text-slate-400 pb-8 px-4">
        Orders are fulfilled by each store. Payment is on delivery unless the store says otherwise.
        <Badge variant="outline" className="ml-2 text-[9px]">No login needed</Badge>
      </footer>

      {ordering && (
        <PublicOrderDialog promotion={ordering} open={!!ordering} onClose={() => setOrdering(null)} />
      )}
    </div>
  );
}