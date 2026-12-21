import React from "react";
import {
  ArrowRight,
  BarChart3,
  Bike,
  Building2,
  Gift,
  Globe,
  ScanBarcode,
  ShieldCheck,
} from "lucide-react";

const FEATURES = [
  {
    icon: ScanBarcode,
    title: "A till your cashier can learn in minutes",
    body: "Scan, search, discount and take cash, transfer or card. Receipts print in one tap and every sale is recorded against the right branch.",
  },
  {
    icon: Building2,
    title: "Every branch, one view",
    body: "Each branch keeps its own stock count, and moving stock between them is checked against what is really on the shelf before it goes.",
  },
  {
    icon: BarChart3,
    title: "Profit you can actually see",
    body: "Daily sales, best sellers, stock value, expenses and payroll roll up into reports you can read at a glance — no accountant needed.",
  },
  {
    icon: Gift,
    title: "Loyalty that brings customers back",
    body: "Award points automatically at checkout, set tiers, and hand out rewards from the same screen you sell from.",
  },
  {
    icon: Globe,
    title: "Sell online without extra tools",
    body: "Publish your catalogue to a public shop link, take orders from customers who are not signed in, and keep the stock in sync.",
  },
  {
    icon: Bike,
    title: "Deliveries you can track",
    body: "Set your own delivery rates per zone, assign a rider, and move each shipment from assigned to delivered as it happens.",
  },
];

const STEPS = [
  { title: "Create your store", body: "Name it, choose your currency, and you are in — no card needed for the first 14 days." },
  { title: "Add products and stock", body: "Type them in, import a sheet, or scan barcodes. Stock lands in the branch you choose." },
  { title: "Sell and grow", body: "Ring up sales on any device, watch the reports, and invite your team when you are ready." },
];

export default function LandingFeatures() {
  return (
    <section className="bg-white">
      <div className="max-w-6xl mx-auto px-4 py-12 md:py-16">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900">
            Everything a shop needs — nothing it doesn't
          </h2>
          <p className="mt-2 text-sm md:text-base text-slate-600">
            Built with shop owners in Lagos, Accra and Nairobi: fast on a cheap tablet, works when the
            network drops, and speaks your currency.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 hover:border-blue-300 hover:bg-white hover:shadow-md transition-all"
            >
              <span className="inline-flex w-9 h-9 items-center justify-center rounded-xl bg-blue-600/10 text-blue-700">
                <feature.icon className="w-5 h-5" />
              </span>
              <p className="mt-3 text-sm font-bold text-slate-900">{feature.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{feature.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 p-5 md:p-7 text-white">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-100">
            <ShieldCheck className="w-4 h-4" />
            Up and running the same day
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <div key={step.title} className="flex gap-3">
                <span className="flex-shrink-0 w-7 h-7 rounded-full bg-white/20 text-white text-xs font-bold flex items-center justify-center">
                  {index + 1}
                </span>
                <div>
                  <p className="text-sm font-bold">{step.title}</p>
                  <p className="text-xs text-blue-100 mt-0.5 leading-relaxed">{step.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {[
            { value: "1 screen", label: "for the till, stock, reports and online orders" },
            { value: "14 days", label: "free, with every feature unlocked" },
            { value: "No card", label: "required to start or to try it" },
          ].map((item) => (
            <div key={item.value} className="rounded-xl border border-slate-200 p-4 text-center">
              <p className="text-lg font-extrabold text-slate-900">{item.value}</p>
              <p className="text-xs text-slate-500 mt-0.5">{item.label}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 text-center">
          <a
            href="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800"
          >
            Browse what local stores are selling
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </div>
    </section>
  );
}