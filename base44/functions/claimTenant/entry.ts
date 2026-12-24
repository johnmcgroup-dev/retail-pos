import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

/**
 * Called on first login when a ?tid= / ?inv= param is in the URL.
 * Assigns tenant_id + company_id to the currently-logged-in user if not already set.
 *
 * The tenant fields are locked on the User entity, so this runs with the service
 * role: the invite link is the entitlement, and the tenant id inside it is
 * unguessable.
 *
 * Body: { tenantId }
 * Returns: { success, alreadySet }
 */
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const tenantId = body?.tenantId;
    if (!tenantId) {
      return Response.json({ error: 'tenantId is required' }, { status: 400 });
    }

    // If already has a tenant, don't overwrite
    if (user.tenant_id && user.tenant_id !== tenantId) {
      return Response.json({ success: true, alreadySet: true, tenant_id: user.tenant_id });
    }

    // Verify the company actually exists
    const companies = await base44.asServiceRole.entities.Company.filter({ id: tenantId });
    if (companies.length === 0) {
      return Response.json({ error: 'Tenant not found' }, { status: 404 });
    }

    await base44.asServiceRole.entities.User.update(user.id, {
      tenant_id: tenantId,
      company_id: tenantId,
    });

    return Response.json({ success: true, alreadySet: false, tenant_id: tenantId });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}