/**
 * Who may open which screen.
 *
 * One matrix drives both the sidebar (Layout) and the route guard (RoleGuard),
 * so a screen can never be reachable just because the menu hid it.
 *
 *   user      → POS (ring up sales) and sales history only
 *   cashier   → payments on the POS plus the finance screens (accounting, payroll/HR)
 *   manager   → the operational screens of their own branch
 *   admin / owner → everything in their company, across all its branches
 *   super admin (developer) → every tenant/company
 */

export const DEVELOPER_EMAIL = "johnmcgroup@gmail.com";

// Store-platform screens that belong to the super admin alone: the online
// store, its orders, e-commerce sync, CRM and tenant management.
export const DEVELOPER_ONLY_PATHS = [
  "/OnlineStore",
  "/OnlineOrders",
  "/EcommerceSync",
  "/TenantManagement",
  "/CRM",
  "/Settings",
  "/RegistrationPreview",
  "/Growth",
  "/FeaturedAds",
];

export function isDeveloperOnlyPath(pathname) {
  const path = String(pathname || "/").split("?")[0].replace(/\/+$/, "");
  return DEVELOPER_ONLY_PATHS.some((p) => path === p || path.startsWith(p + "/"));
}

export function roleOf(user) {
  return String(user?.role_level || user?.role || "user").toLowerCase();
}

// The developer account and any super_admin see every tenant's data.
export function isSuperAdmin(user) {
  const email = String(user?.email || "").toLowerCase();
  return roleOf(user) === "super_admin" || email === DEVELOPER_EMAIL;
}

/**
 * Who may work the POS / cart screen.
 *
 * Every user of a tenant can ring up sales on the POS and see the tenant's
 * products, except accounts that are no longer authorised to deal with sales
 * at all — deactivated users, and users not attached to a company.
 */
export function canUsePOS(user) {
  if (!user) return false;
  if (user.is_active === false) return false;
  return Boolean(user.company_id || user.tenant_id);
}

// Screens each restricted role may open. Admin, owner and super admin are absent
// on purpose — they are allowed everywhere.
export const ROLE_PATHS = {
  user: ["/POS", "/Sales", "/StaffPOS", "/StaffDashboard"],
  // Cashier: takes payments, and keeps the finance side — accounting, payroll/HR
  cashier: [
    "/POS",
    "/Sales",
    "/Accounting",
    "/Payroll",
    "/Ledger",
    "/StaffPOS",
    "/StaffDashboard",
  ],
  // Manager: the operational screens of the branch they belong to
  manager: [
    "/Dashboard",
    "/POS",
    "/Products",
    "/Categories",
    "/Inventory",
    "/Stocking",
    "/StockingReport",
    "/StockTransfers",
    "/Logistics",
    "/Sales",
    "/SalesReport",
    "/Accounting",
    "/Ledger",
  ],
};

// Pages a staff ("user") account may open.
export const STAFF_PATHS = ROLE_PATHS.user;

// Where a restricted role lands when it asks for a screen it cannot open.
export const ROLE_HOME = { user: "/POS", cashier: "/POS", manager: "/Dashboard" };

export function roleHome(user) {
  return ROLE_HOME[roleOf(user)] || "/Dashboard";
}

export function canAccessPath(user, pathname) {
  if (!user) return false;
  // Developer-only screens are closed to every account but the super admin,
  // whatever its role — hiding the menu link is not enough on its own.
  if (isDeveloperOnlyPath(pathname)) return isSuperAdmin(user);
  if (isSuperAdmin(user)) return true;

  const role = roleOf(user);
  if (role === "admin" || role === "owner") return true;

  // Roles without an entry (e.g. supervisor) keep their existing full access.
  const allowed = ROLE_PATHS[role];
  if (!allowed) return true;

  const path = String(pathname || "/").split("?")[0].replace(/\/+$/, "") || "/";
  // Public storefront and marketplace pages are not part of the matrix.
  if (path === "/" || path.startsWith("/store") || path === "/shop") return true;
  return allowed.includes(path);
}