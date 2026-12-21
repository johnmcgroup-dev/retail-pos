import React from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight, BadgeCheck, CreditCard, LogIn, PlayCircle, Store } from "lucide-react";

const VIDEO_URL =
  "https://media.base44.com/videos/public/6903b9dbba2de304af1ca21f/237997f243b3ee6778feefd85c237747_Welcome_Video.mp4";

const PROOF = [
  { icon: CreditCard, label: "No card required" },
  { icon: BadgeCheck, label: "14-day free trial" },
  { icon: Store, label: "Built for shops & multi-branch stores" },
];

/**
 * Welcome hero: the sales pitch, a short product video and the two ways in
 * (start a store, or sign in to an existing one).
 */
export default function LandingHero({ onStart, onSignIn, pricing }) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-900 text-white">
      <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-blue-500/20 blur-3xl" />
      <div className="absolute -bottom-32 -left-20 w-80 h-80 rounded-full bg-indigo-500/20 blur-3xl" />

      <div className="relative max-w-6xl mx-auto px-4 pt-10 pb-12 md:pt-16 md:pb-16 grid gap-10 lg:grid-cols-2 lg:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/20 px-3 py-1 text-[11px] font-semibold tracking-wide text-blue-100">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
            POS · INVENTORY · ONLINE ORDERS
          </span>

          <h1 className="mt-4 text-3xl md:text-5xl font-extrabold leading-tight">
            Ring up sales in seconds.
            <span className="block text-blue-300">Know your profit every day.</span>
          </h1>

          <p className="mt-4 text-sm md:text-base text-blue-100/90 max-w-xl">
            My Retailer Pro runs your till, your stock, your branches, your customers and your online
            shop from one screen. Cashiers sell faster, managers see every branch, and owners see
            exactly what came in — without a single spreadsheet.
          </p>

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <Button
              onClick={onStart}
              size="lg"
              className="bg-green-500 hover:bg-green-600 text-white font-bold gap-2"
            >
              Start free — no card required
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button
              onClick={onSignIn}
              size="lg"
              variant="outline"
              className="bg-white/10 border-white/30 text-white hover:bg-white/20 hover:text-white gap-2"
            >
              <LogIn className="w-4 h-4" />
              Sign in
            </Button>
          </div>

          <div className="mt-6 flex flex-wrap gap-x-4 gap-y-2">
            {PROOF.map((item) => (
              <span key={item.label} className="inline-flex items-center gap-1.5 text-[11px] text-blue-100">
                <item.icon className="w-3.5 h-3.5 text-green-400" />
                {item.label}
              </span>
            ))}
          </div>

          {pricing && (
            <p className="mt-4 text-[11px] text-blue-200/80">
              From {pricing.format(49)}/month in {pricing.currency} ({pricing.countryLabel}) after the
              trial · annual plan adds 2 months free.
            </p>
          )}
        </div>

        <div className="relative">
          <div className="rounded-2xl overflow-hidden border border-white/20 shadow-2xl bg-black/40">
            <video
              src={VIDEO_URL}
              className="w-full aspect-video object-cover"
              autoPlay
              muted
              loop
              playsInline
              controls
            />
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-blue-200/80">
            <PlayCircle className="w-3.5 h-3.5" />
            A shop ringing up a sale on My Retailer Pro
          </p>
        </div>
      </div>
    </section>
  );
}