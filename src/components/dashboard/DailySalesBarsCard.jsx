import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { format } from "date-fns";
import { Flame, Store } from "lucide-react";
import { formatCurrency, getCurrencySymbol } from "@/components/utils";

const PERIODS = [
  { key: 7, label: "7 days" },
  { key: 14, label: "14 days" },
  { key: 30, label: "30 days" },
];

/** One bucket per day, oldest first, summed from this store's sales. */
function buildDays(sales, days) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const series = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    series.push({ date, label: format(date, "d MMM"), total: 0 });
  }

  const from = series[0].date;
  const until = new Date(today);
  until.setDate(today.getDate() + 1);

  sales.forEach((sale) => {
    const date = new Date(sale.sale_date);
    if (isNaN(date.getTime()) || date < from || date >= until) return;
    const index = Math.floor((date - from) / 86400000);
    if (index >= 0 && index < series.length) {
      series[index].total += Number(sale.total_amount) || 0;
    }
  });

  return series;
}

function compactMoney(value, symbol, useSymbol) {
  const n = Math.round(Number(value) || 0);
  const short =
    n >= 1000000 ? `${(n / 1000000).toFixed(1)}m` : n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`;
  return useSymbol ? `${symbol}${short}` : short;
}

/**
 * Daily sales as bars, with the strongest day called out so the store knows
 * when to have stock ready.
 */
export default function DailySalesBarsCard({ sales = [], currency = "NGN", showSymbol = true, onOpenDetail }) {
  const [days, setDays] = useState(14);
  const symbol = getCurrencySymbol(currency);

  const series = useMemo(() => buildDays(sales, days), [sales, days]);
  const peakValue = Math.max(...series.map((day) => day.total), 0);
  const peakDay = series.find((day) => day.total === peakValue && peakValue > 0) || null;
  const total = series.reduce((sum, day) => sum + day.total, 0);

  const data = series.map((day) => ({
    ...day,
    isPeak: !!peakDay && day.date.getTime() === peakDay.date.getTime(),
  }));

  return (
    <section className="rounded-2xl border border-border bg-card p-3.5 md:p-5 shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 text-[10px] md:text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
            <Store className="w-3.5 h-3.5" aria-hidden="true" />
            Daily sales trend
          </p>
          <div className="flex items-baseline gap-1.5 mt-2">
            <span className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground tabular-nums">
              {showSymbol ? symbol : ""}
              {Math.round(total).toLocaleString("en-US")}
            </span>
            <span className="text-[11px] md:text-xs text-muted-foreground">
              in the last {days} days
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-full bg-secondary p-0.5 flex-shrink-0">
          {PERIODS.map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => setDays(option.key)}
              className={`rounded-full px-2.5 py-1 text-[10px] md:text-xs font-medium transition-colors ${
                days === option.key
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {peakDay ? (
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] md:text-xs font-semibold text-amber-900">
            <Flame className="w-3.5 h-3.5" />
            Peak: {format(peakDay.date, "EEE d MMM")}
          </span>
          <span className="text-[11px] md:text-xs font-bold text-amber-900 tabular-nums">
            {formatCurrency(peakValue, currency, showSymbol)}
          </span>
          <span className="text-[10px] md:text-xs text-amber-800">
            Have stock ready before then.
          </span>
        </div>
      ) : null}

      <div className="mt-3 h-44 md:h-56">
        {total > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 4, left: -14, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                interval={days <= 7 ? 0 : days <= 14 ? 1 : 4}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={46}
                tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                tickFormatter={(value) => compactMoney(value, symbol, showSymbol)}
              />
              <Tooltip
                cursor={{ fill: "hsl(var(--secondary))" }}
                contentStyle={{
                  borderRadius: 10,
                  border: "1px solid hsl(var(--border))",
                  background: "hsl(var(--popover))",
                  color: "hsl(var(--popover-foreground))",
                  fontSize: 12,
                }}
                formatter={(value) => [formatCurrency(value, currency, showSymbol), "Sales"]}
              />
              <ReferenceLine
                y={peakValue}
                stroke="hsl(var(--muted-foreground))"
                strokeDasharray="4 4"
                strokeOpacity={0.5}
              />
              <Bar dataKey="total" radius={[6, 6, 0, 0]} maxBarSize={38}>
                {data.map((day) => (
                  <Cell
                    key={day.date.toISOString()}
                    fill={day.isPeak ? "hsl(var(--primary))" : "hsl(var(--primary) / 0.35)"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-border">
            <p className="text-[11px] md:text-xs text-muted-foreground">
              No sales recorded in the last {days} days.
            </p>
          </div>
        )}
      </div>

      {onOpenDetail ? (
        <button
          type="button"
          onClick={onOpenDetail}
          className="mt-2 text-[11px] md:text-xs font-medium text-primary hover:underline"
        >
          View breakdown
        </button>
      ) : null}
    </section>
  );
}