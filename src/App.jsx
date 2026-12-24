import './App.css'
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import VisualEditAgent from '@/lib/VisualEditAgent'
import NavigationTracker from '@/lib/NavigationTracker'
import { pagesConfig } from './pages.config'
import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';
import { setupIframeMessaging } from './lib/iframe-messaging';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { BranchProvider } from '@/lib/BranchContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import TenantSetup from '@/pages/TenantSetup';
import BillingGate from '@/pages/BillingGate';
import { billingState } from '@/lib/billing';
import { isSuperAdmin, roleOf } from '@/lib/posAccess';
import { useEffect } from 'react';
import RoleGuard from '@/components/shared/RoleGuard';
import DeveloperOnlyRoute from '@/components/shared/DeveloperOnlyRoute';
import PageTransition from "@/components/shared/PageTransition";
import Landing from '@/pages/Landing';
import Storefront from '@/pages/Storefront';
import PublicMarket from '@/pages/PublicMarket';
import VendorDashboard from '@/pages/VendorDashboard';
import TenantManagement from '@/pages/TenantManagement';
import StaffSales from '@/pages/StaffSales';
import StaffDashboard from '@/pages/StaffDashboard';
import Returns from '@/pages/Returns';
import Warehouses from '@/pages/Warehouses';
import Categories from '@/pages/Categories';
import ActivityLog from '@/pages/ActivityLog';
import InventoryDashboard from '@/pages/InventoryDashboard';
import SalesOverview from '@/pages/SalesOverview';
import StockTransfers from '@/pages/StockTransfers';
import Accounting from '@/pages/Accounting';
import Ledger from '@/pages/Ledger';
import Payroll from '@/pages/Payroll';
import Subscription from '@/pages/Subscription';
import RegistrationPreview from '@/pages/RegistrationPreview';
import Logistics from '@/pages/Logistics';
import PromoteProducts from '@/pages/PromoteProducts';
import FeaturedAds from '@/pages/FeaturedAds';
import Growth from '@/pages/Growth';
import { base44 } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { decryptTenantId } from '@/lib/tenantToken';
import { purgeStaleCache } from '@/components/utils';

// Google Ads tag — bootstrapped once at module scope so a conversion fired as a
// page mounts always finds window.gtag ready.
if (typeof document !== 'undefined' && !window.__gads_loaded) {
  window.__gads_loaded = true;
  window.dataLayer = window.dataLayer || [];
  const inIframe = (() => { try { return window.self !== window.top; } catch { return true; } })();
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
    if (inIframe) {
      try {
        const args = Array.prototype.slice.call(arguments);
        const cmd = args[0];
        window.parent.postMessage({
          type: 'base44_gtag_event',
          event: {
            source: 'gtag',
            timestamp: new Date().toLocaleTimeString(),
            command: cmd,
            params: args.slice(1),
            type: cmd === 'event' ? (args[1] || 'event') : cmd,
          },
        }, '*');
      } catch (_e) { /* relay must not break gtag */ }
    }
  };
  const s = document.createElement('script');
  s.src = 'https://www.googletagmanager.com/gtag/js?id=AW-18573763318';
  s.async = true;
  document.head.appendChild(s);
  window.gtag('js', new Date());
  window.gtag('config', 'AW-18573763318', { send_page_view: false });
}

// Discard any data cached by an older version of the app before the first
// render, so a fresh load never shows stale products, stock or sales.
purgeStaleCache();

const { Pages, Layout, mainPage } = pagesConfig;
const mainPageKey = mainPage ?? Object.keys(Pages)[0];
const MainPage = mainPageKey ? Pages[mainPageKey] : <></>;

setupIframeMessaging();

const LayoutWrapper = ({ children, currentPageName }) => Layout ?
  <Layout currentPageName={currentPageName}>{children}</Layout>
  : <>{children}</>;

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, isAuthenticated, navigateToLogin, user } = useAuth();
  const queryClient = useQueryClient();
  const location = useLocation();

  // On first login, if ?tid= is in the URL, claim that tenant for this user
  useEffect(() => {
    if (!isAuthenticated || !user) return;
    const params = new URLSearchParams(window.location.search);
    const tid = params.get('tid');
    const inv = params.get('inv');
    // The tenant ID can arrive encrypted as ?inv= (preferred) or plain as ?tid= (legacy)
    const claimedTenantId = tid || (inv ? decryptTenantId(inv) : null);
    if (!claimedTenantId) return;
    if (user.tenant_id) {
      // Already has a tenant — just clean the URL
      const url = new URL(window.location.href);
      url.searchParams.delete('tid');
      url.searchParams.delete('inv');
      window.history.replaceState({}, '', url.toString());
      return;
    }
    // Claim the tenant via backend
    base44.functions.invoke('claimTenant', { tenantId: claimedTenantId })
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ['companies_check'] });
        // Clean the URL
        const url = new URL(window.location.href);
        url.searchParams.delete('tid');
        url.searchParams.delete('inv');
        window.history.replaceState({}, '', url.toString());
      })
      .catch(console.error);
  }, [isAuthenticated, user]);

  // Invited staff carry a tenant_id but not always a company_id, and every
  // company-scoped read (products, stock, sales) depends on that field — so keep
  // the two in step for the account to see its own tenant's records.
  useEffect(() => {
    if (!isAuthenticated || !user) return;
    if (!user.company_id && user.tenant_id) {
      base44.functions
        .invoke('claimTenant', { tenantId: user.tenant_id })
        .then(() => queryClient.invalidateQueries({ queryKey: ["me"] }))
        .catch(console.error);
    }
  }, [isAuthenticated, user, queryClient]);

  // Google Ads signup conversion — a brand-new account, not a returning login.
  useEffect(() => {
    if (typeof window === 'undefined' || !user || !user.id) return;
    const createdDate = String(user.created_date || '');
    const createdDateUtc = /(?:Z|[+-]\d{2}:?\d{2})$/.test(createdDate)
      ? createdDate
      : createdDate + 'Z';
    const createdAtMs = Date.parse(createdDateUtc);
    const isNewSignup = Number.isFinite(createdAtMs) &&
      Date.now() - createdAtMs < 24 * 60 * 60 * 1000;
    const key = '_aw_signup_fired_AW-18573763318/r-JlCNX7-rcdEPbF1JhF_' + user.id;
    if (!isNewSignup || localStorage.getItem(key)) return;
    let tries = 0;
    const fire = () => {
      if (!window.gtag) { if (tries++ < 20) setTimeout(fire, 250); return; }
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, '1');
      window.gtag('event', 'conversion', {
        send_to: 'AW-18573763318/r-JlCNX7-rcdEPbF1JhF',
        transaction_id: user.id,
      });
    };
    fire();
  }, [user]);

  const { data: companies = [], isLoading: isLoadingCompanies } = useQuery({
    queryKey: ["companies_check", user?.id],
    queryFn: async () => {
      // Invited users have tenant_id set — load that specific company
      if (user?.tenant_id) {
        try {
          const tenantCompanies = await base44.entities.Company.filter({ id: user.tenant_id });
          if (tenantCompanies.length > 0) return tenantCompanies;
        } catch (_) {}
      }
      // Owners/admins see only the company they created
      return base44.entities.Company.filter({ created_by_id: user?.id });
    },
    enabled: isAuthenticated && !!user,
    staleTime: 60000,
  });

  // Google Ads paid-subscription conversion — tenant payments are confirmed off
  // the app (hosted page + webhooks), so a live paid subscription is the first
  // moment the app can report that purchase. Fires once per subscription period.
  useEffect(() => {
    if (typeof window === 'undefined' || !isAuthenticated || !user?.id) return;
    const myCompanyId = user?.company_id || user?.tenant_id;
    const company = (myCompanyId && companies.find((c) => c.id === myCompanyId)) || companies[0];
    if (!company || company.billing_override || company.billing_status !== 'active') return;
    const value = Number(company.subscription_amount) || 0;
    if (value <= 0) return;

    const period = company.subscription_start_date || company.next_billing_date || 'start';
    const key = `_aw_sub_fired_${company.id}_${period}`;
    if (localStorage.getItem(key)) return;

    let tries = 0;
    const fire = () => {
      if (!window.gtag) { if (tries++ < 20) setTimeout(fire, 250); return; }
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, '1');
      window.gtag('event', 'conversion', {
        send_to: 'AW-18573763318/jUhRCPrC9LcdEPbF1JhF',
        value,
        currency: company.currency || 'NGN',
        transaction_id: `${company.id}_${period}`,
      });
    };
    fire();
  }, [isAuthenticated, user, companies]);

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth || (isAuthenticated && isLoadingCompanies)) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // A tenant's public shop page is open to anyone with the link; every other
      // route shows the landing page instead of immediately redirecting.
      const isPublicStore =
        window.location.pathname.startsWith('/store/') ||
        window.location.pathname.startsWith('/shop');
      if (isPublicStore) {
        return (
          <Routes>
            <Route path="/store/:slug" element={<Storefront />} />
            <Route path="/shop" element={<PublicMarket />} />
            <Route path="*" element={<Landing />} />
          </Routes>
        );
      }
      return (
        <Routes>
          <Route path="*" element={<Landing />} />
        </Routes>
      );
    }
  }

  // Invited users carry a tenant_id on their profile — skip onboarding if set
  // Also skip if ?tid= is in the URL (claim hook will handle it after redirect)
  const hasTenantId = !!user?.tenant_id;
  const tidInUrl = new URLSearchParams(window.location.search).has('tid')
    || new URLSearchParams(window.location.search).has('inv');

  // Subscription gate — there is no free trial and no setup fee: a store opens
  // only once its chosen annual or monthly subscription is confirmed. The
  // developer can waive or change billing for any store in Company Setup → Subscription.
  if (isAuthenticated && companies.length > 0 && !tidInUrl) {
    const myCompanyId = user?.company_id || user?.tenant_id;
    const activeCompany = (myCompanyId && companies.find(c => c.id === myCompanyId)) || companies[0];
    if (!isSuperAdmin(user) && billingState(activeCompany).locked) {
      // The account that created the store is its owner even when its role was
      // never set — it must always get the plan picker, never the staff notice.
      const canManage =
        ["admin", "owner"].includes(roleOf(user)) || activeCompany.created_by_id === user?.id;
      return <BillingGate company={activeCompany} canManage={canManage} />;
    }
  }

  // New tenant: authenticated user with no company and no tenant_id → show onboarding.
  // Only users who carry a tenant_id (invited staff) are added to existing tenants.
  if (isAuthenticated && companies.length === 0 && !hasTenantId && !tidInUrl) {
    return (
      <TenantSetup onComplete={() => queryClient.invalidateQueries({ queryKey: ["companies_check"] })} />
    );
  }

  // Render the main app, wrapped with role guard
  return (
    <RoleGuard user={user}>
      <PageTransition location={location}>
      <Routes location={location}>
        {/* Public storefront + marketplace — no auth required, no layout */}
        <Route path="/store/:slug" element={<Storefront />} />
        <Route path="/shop" element={<PublicMarket />} />
        {/* Landing page — unauthenticated entry point, no layout */}
        <Route path="/" element={<Landing />} />
        <Route path="/StaffSales" element={<LayoutWrapper currentPageName="StaffSales"><StaffSales /></LayoutWrapper>} />
        <Route path="/StaffDashboard" element={<LayoutWrapper currentPageName="StaffDashboard"><StaffDashboard /></LayoutWrapper>} />
        <Route path="/TenantManagement" element={<LayoutWrapper currentPageName="TenantManagement"><DeveloperOnlyRoute><TenantManagement /></DeveloperOnlyRoute></LayoutWrapper>} />
        <Route path="/VendorDashboard" element={<LayoutWrapper currentPageName="VendorDashboard"><VendorDashboard /></LayoutWrapper>} />
        <Route path="/Returns" element={<LayoutWrapper currentPageName="Returns"><Returns /></LayoutWrapper>} />
        <Route path="/Warehouses" element={<LayoutWrapper currentPageName="Warehouses"><Warehouses /></LayoutWrapper>} />
        <Route path="/Categories" element={<LayoutWrapper currentPageName="Categories"><Categories /></LayoutWrapper>} />
        <Route path="/ActivityLog" element={<LayoutWrapper currentPageName="ActivityLog"><ActivityLog /></LayoutWrapper>} />
        <Route path="/InventoryDashboard" element={<LayoutWrapper currentPageName="InventoryDashboard"><InventoryDashboard /></LayoutWrapper>} />
        <Route path="/SalesOverview" element={<LayoutWrapper currentPageName="Sales Overview"><SalesOverview /></LayoutWrapper>} />
        <Route path="/StockTransfers" element={<LayoutWrapper currentPageName="Stock Transfers"><StockTransfers /></LayoutWrapper>} />
        <Route path="/Accounting" element={<LayoutWrapper currentPageName="Accounting"><Accounting /></LayoutWrapper>} />
        <Route path="/Ledger" element={<LayoutWrapper currentPageName="Ledger"><Ledger /></LayoutWrapper>} />
        <Route path="/Payroll" element={<LayoutWrapper currentPageName="Payroll"><Payroll /></LayoutWrapper>} />
        <Route path="/Subscription" element={<LayoutWrapper currentPageName="My Subscription"><Subscription /></LayoutWrapper>} />
        <Route path="/RegistrationPreview" element={<LayoutWrapper currentPageName="Registration Preview"><DeveloperOnlyRoute><RegistrationPreview /></DeveloperOnlyRoute></LayoutWrapper>} />
        <Route path="/Logistics" element={<LayoutWrapper currentPageName="Logistics"><Logistics /></LayoutWrapper>} />
        <Route path="/PromoteProducts" element={<LayoutWrapper currentPageName="Promote Products"><PromoteProducts /></LayoutWrapper>} />
        <Route path="/FeaturedAds" element={<LayoutWrapper currentPageName="Featured Ads"><DeveloperOnlyRoute><FeaturedAds /></DeveloperOnlyRoute></LayoutWrapper>} />
        <Route path="/Growth" element={<LayoutWrapper currentPageName="Growth"><DeveloperOnlyRoute><Growth /></DeveloperOnlyRoute></LayoutWrapper>} />
        {/* All named app pages with layout */}
        {Object.entries(Pages).map(([path, Page]) => (
          <Route
            key={path}
            path={`/${path}`}
            element={<LayoutWrapper currentPageName={path}><DeveloperOnlyRoute><Page /></DeveloperOnlyRoute></LayoutWrapper>}
          />
        ))}
        <Route path="*" element={<PageNotFound />} />
      </Routes>
      </PageTransition>
    </RoleGuard>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <BranchProvider>
          <Router>
            <NavigationTracker />
            <AuthenticatedApp />
          </Router>
          <Toaster />
          <VisualEditAgent />
        </BranchProvider>
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App