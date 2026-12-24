import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

/**
 * The only way a tenant, company, role or access level is written to a User record.
 *
 * Those fields are locked on the User entity, so the app can no longer hand itself
 * a different tenant from the browser. Two allowed cases:
 *
 *  1. A brand-new owner attaching themselves to the store they just created
 *     (once only — the company must be one they created).
 *  2. An owner/admin changing somebody inside their own store: role, branches,
 *     access, name — or removing that person from the store.
 *
 * The platform developer (super admin) may work across stores.
 *
 * Body: { userId?, patch: { role_level?, branch_ids?, warehouse_id?, is_active?,
 *                          full_name?, tenant_id?, company_id? } }
 */
const DEVELOPER_EMAIL = 'johnmcgroup@gmail.com';
const ALLOWED = ['tenant_id', 'company_id', 'role_level', 'branch_ids', 'warehouse_id', 'is_active', 'full_name'];
const LEVELS = ['user', 'cashier', 'supervisor', 'manager', 'admin', 'owner', 'super_admin'];

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const me = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!me) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const { userId, patch } = body || {};
    if (!patch || typeof patch !== 'object') {
      return Response.json({ error: 'patch is required' }, { status: 400 });
    }

    const targetId = userId || me.id;
    const myLevel = String(me.role_level || me.role || 'user').toLowerCase();
    const isDeveloper = myLevel === 'super_admin' || String(me.email || '').toLowerCase() === DEVELOPER_EMAIL;
    const myCompany = me.company_id || me.tenant_id || null;

    const clean = {};
    for (const key of ALLOWED) if (key in patch) clean[key] = patch[key];
    if (Object.keys(clean).length === 0) {
      return Response.json({ error: 'Nothing to update' }, { status: 400 });
    }

    if (targetId !== me.id) {
      // Changing somebody else: owners/admins of the same store, or the developer.
      const canManage = ['admin', 'owner'].includes(myLevel) || me.role === 'admin' || isDeveloper;
      if (!canManage) return Response.json({ error: 'Forbidden' }, { status: 403 });

      const rows = await base44.asServiceRole.entities.User.filter({ id: targetId });
      if (rows.length === 0) return Response.json({ error: 'User not found' }, { status: 404 });
      const target = rows[0];
      const targetCompany = target.company_id || target.tenant_id;

      if (!isDeveloper) {
        if (!myCompany || targetCompany !== myCompany) {
          return Response.json({ error: 'Forbidden' }, { status: 403 });
        }
        // Never hand out a role at or above your own.
        if (clean.role_level && LEVELS.indexOf(clean.role_level) >= LEVELS.indexOf(myLevel)) {
          return Response.json({ error: 'Forbidden' }, { status: 403 });
        }
        // Removing someone from the store is allowed; moving them to another one is not.
        if (clean.company_id || clean.tenant_id) {
          return Response.json({ error: 'Forbidden' }, { status: 403 });
        }
      }
    } else {
      const wantsCompany = 'company_id' in clean || 'tenant_id' in clean;
      if (wantsCompany) {
        // A person may attach themselves to a store they created, once.
        if (me.company_id || me.tenant_id) {
          return Response.json({ error: 'Your store is already set' }, { status: 403 });
        }
        const companyId = clean.company_id || clean.tenant_id;
        if (!companyId) return Response.json({ error: 'company_id is required' }, { status: 400 });
        const companies = await base44.asServiceRole.entities.Company.filter({ id: companyId });
        if (companies.length === 0) return Response.json({ error: 'Store not found' }, { status: 404 });
        if (companies[0].created_by_id !== me.id) {
          return Response.json({ error: 'Forbidden' }, { status: 403 });
        }
        clean.company_id = companyId;
        clean.tenant_id = companyId;
        clean.role_level = 'owner';
      } else {
        // A user can never raise their own access level.
        delete clean.role_level;
        delete clean.is_active;
      }
    }

    if (Object.keys(clean).length === 0) {
      return Response.json({ error: 'Nothing to update' }, { status: 400 });
    }

    const updated = await base44.asServiceRole.entities.User.update(targetId, clean);
    return Response.json({
      success: true,
      user: {
        id: updated.id,
        role_level: updated.role_level,
        company_id: updated.company_id,
        tenant_id: updated.tenant_id,
      },
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}