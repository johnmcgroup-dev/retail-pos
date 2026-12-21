import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import LandingHero from "@/components/landing/LandingHero";
import LandingFeatures from "@/components/landing/LandingFeatures";
import PricingGrid from "@/components/billing/PricingGrid";
import CurrencyPicker from "@/components/billing/CurrencyPicker";
import usePricing from "@/hooks/usePricing";
import { BILLING_DEFAULTS } from "@/lib/billing";
import { ArrowRight, CheckCircle2, CreditCard, Loader2, Users } from "lucide-react";

/**
 * Welcome page — routes users by context:
 *  1. Already authenticated → /Dashboard
 *  2. Invite params (?invite=, ?ref=, ?tid=, ?inv=) → "You've been invited" + login
 *  3. Everyone else → the sales page: video, what the app does, and the plans
 */
export default function Landing() {
  const pricing = usePricing();
  const [checking, setChecking] = useState(true);
  const [mode, setMode] = useState(null); // "invited" | null

  const urlParams = new URLSearchParams(window.location.search);
  const isInvited =
    urlParams.has("invite") ||
    urlParams.has("ref") ||
    urlParams.has("token") ||
    urlParams.has("tid") ||
    urlParams.has("inv");
  const hasClaim = urlParams.has("tid") || urlParams.has("inv");

  // Preserve the invite token so the claim hook fires after login
  const dashboardUrl = `${window.location.origin}/Dashboard${window.location.search}`;

  useEffect(() => {
    const check = async () => {
      try {
        const authenticated = await base44.auth.isAuthenticated();
        if (authenticated) {
          window.location.href = dashboardUrl;
          return;
        }
      } catch (_) {}
      setChecking(false);
      if (isInvited) setMode("invited");
    };
    check();
  }, []);

  const { data: configs = [] } = useQuery({
    queryKey: ["billingConfig"],
    queryFn: () => base44.entities.BillingConfig.list(),
  });
  const config = { ...BILLING_DEFAULTS, ...(configs[0] || {}) };

  const handleLogin = () => base44.auth.redirectToLogin(dashboardUrl);
  const handleRegister = () => base44.auth.redirectToLogin(window.location.origin + "/Dashboard");

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (mode === "invited") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl shadow-xl mb-6">
            <Users className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">You've been invited!</h1>
          <p className="text-slate-500 mb-8">
            You've been added to a My Retailer Pro business account. Sign in to join your team — no setup required.
          </p>
          <div className="bg-white rounded-2xl shadow-xl p-6 space-y-3">
            <div className="flex items-center gap-3 text-left p-3 bg-green-50 rounded-lg border border-green-100">
              <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
              <span className="text-sm text-slate-700">
                You'll automatically join your team's workspace — no setup needed
              </span>
            </div>
            {hasClaim && (
              <div className="flex items-center gap-3 text-left p-3 bg-blue-50 rounded-lg border border-blue-100">
                <CheckCircle2 className="w-5 h-5 text-blue-500 shrink-0" />
                <span className="text-sm text-slate-700">Your tenant access is pre-configured and ready</span>
              </div>
            )}
            <Button
              onClick={handleLogin}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 h-12"
            >
              Sign In to Get Started <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
          <p className="text-xs text-slate-400 mt-4">New user? You'll create a password on first sign-in.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <LandingHero onStart={handleRegister} onSignIn={handleLogin} pricing={pricing} />

      <LandingFeatures />

      {/* Plans */}
      <section className="bg-slate-100/70 border-y border-slate-200">
        <div className="max-w-6xl mx-auto px-4 py-12 md:py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-slate-900">
                Simple plans, no surprises
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Start with 14 days free — <span className="font-semibold text-green-700">no card required</span>.
                After that, one flat price for unlimited products, branches and users.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-700">
              <CreditCard className="w-3.5 h-3.5 text-blue-600" />
              Prices shown in {pricing.currency} · {pricing.countryLabel}
            </span>
          </div>

          <div className="mt-6">
            <CurrencyPicker pricing={pricing} className="max-w-md" />
          </div>

          <div className="mt-4">
            <PricingGrid config={config} pricing={pricing} />
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-center gap-3">
            <Button onClick={handleRegister} size="lg" className="bg-green-600 hover:bg-green-700 font-bold gap-2">
              Start my 14-day free trial
              <ArrowRight className="w-4 h-4" />
            </Button>
            <p className="text-xs text-slate-500">
              No card needed to start · cancel anytime · billed in {config.pricing_currency || "USD"}
            </p>
          </div>
        </div>
      </section>

      <footer className="bg-slate-900 text-slate-400">
        <div className="max-w-6xl mx-auto px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left">
            <p className="text-sm font-bold text-white">My Retailer Pro</p>
            <p className="text-[11px] mt-0.5">by JmtSolution · Smart POS for modern businesses</p>
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <a href="/shop" className="hover:text-white font-semibold">
              Shop deals
            </a>
            <button onClick={handleLogin} className="hover:text-white font-semibold">
              Sign in
            </button>
            <button onClick={handleRegister} className="hover:text-white font-semibold">
              Start free
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}