import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

/**
 * Attaches an invited person's account to the store that invited them.
 *
 * Called by User Management right after the platform invitation is sent (and once
 * more a few seconds later, because a brand-new account's record can take a moment
 * to appear). The tenant fields are locked on the User entity, so this runs with
 * the service role — an owner/admin may only invite into their own store.
 *
 * Body: { email, role, companyId }
 * Returns: { success, tagged, existed }
 */
const DEVELOPER_EMAIL = 'johnmcgroup@gmail.com';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const me = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!me) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const myLevel = String(me.role_level || me.role || 'user').toLowerCase();
    const isDeveloper = myLevel === 'super_admin' || String(me.email || '').toLowerCase() === DEVELOPER_EMAIL;
    const canInvite = ['admin', 'owner'].includes(myLevel) || me.role === 'admin' || isDeveloper;
    if (!canInvite) return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const { email, role, companyId } = body || {};
    if (!email || !companyId) {
      return Response.json({ error: 'email and companyId are required' }, { status: 400 });
    }

    const myCompany = me.company_id || me.tenant_id || null;
    if (!isDeveloper && myCompany !== companyId) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const rows = await base44.asServiceRole.entities.User.filter({ email });
    if (rows.length === 0) {
      // Brand-new account: its record has not appeared yet, the caller retries.
      return Response.json({ success: true, tagged: false, existed: false });
    }

    const target = rows[0];
    if (target.tenant_id) {
      return Response.json({ success: true, tagged: false, existed: true, alreadyJoined: true });
    }

    await base44.asServiceRole.entities.User.update(target.id, {
      tenant_id: companyId,
      company_id: companyId,
      role_level: role || 'user',
    });

    return Response.json({ success: true, tagged: true, existed: true, userId: target.id });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}