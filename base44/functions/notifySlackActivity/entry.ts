import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const SLACK_API = 'https://slack.com/api';

const DELIVERY_LABEL = {
  pending: 'Waiting for a rider',
  assigned: 'Rider assigned',
  in_transit: 'On the way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

function money(amount, currency) {
  const value = Number(amount) || 0;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'NGN',
      maximumFractionDigits: 2,
    }).format(value);
  } catch (_e) {
    return `${currency || ''} ${value.toFixed(2)}`.trim();
  }
}

function buildMessage(payload) {
  if (payload.event === 'order_paid') {
    const lines = [
      `:shopping_trolley: *New paid order* ${payload.order_number || ''}`.trim(),
      `Customer: ${payload.customer_name || 'Unknown'}`,
      `Total: *${money(payload.total, payload.currency)}*`,
    ];
    if (payload.payment_method) {
      lines.push(`Paid by: ${String(payload.payment_method).replace(/_/g, ' ')}`);
    }
    return lines.join('\n');
  }

  if (payload.event === 'delivery_status') {
    const label = DELIVERY_LABEL[payload.status] || payload.status;
    const lines = [
      `:truck: *Delivery ${payload.delivery_number || ''} — ${label}*`.trim(),
      `Customer: ${payload.customer_name || 'Unknown'}`,
    ];
    if (payload.destination) lines.push(`Address: ${payload.destination}`);
    return lines.join('\n');
  }

  return null;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const payload = await req.json().catch(() => ({}));
    if (!payload || !payload.event) {
      return Response.json({ error: 'event is required' }, { status: 400 });
    }

    const text = buildMessage(payload);
    if (!text) return Response.json({ error: 'Unknown event' }, { status: 400 });

    const { accessToken } = await base44.asServiceRole.connectors.getConnection('slack');
    if (!accessToken) {
      return Response.json({ error: 'Slack is not connected' }, { status: 400 });
    }

    const headers = {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json; charset=utf-8',
    };

    // The message is sent to the connected Slack account's own direct messages.
    const whoRes = await fetch(`${SLACK_API}/auth.test`, {
      method: 'POST',
      headers,
      body: '{}',
      signal: AbortSignal.timeout(10000),
    });
    const who = await whoRes.json();
    if (!who.ok) {
      return Response.json({ error: who.error || 'Slack rejected the connection' }, { status: 502 });
    }

    const sendRes = await fetch(`${SLACK_API}/chat.postMessage`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ channel: who.user_id, text, unfurl_links: false }),
      signal: AbortSignal.timeout(10000),
    });
    const sent = await sendRes.json();
    if (!sent.ok) {
      return Response.json({ error: sent.error || 'Slack refused the message' }, { status: 502 });
    }

    return Response.json({ ok: true, channel: sent.channel, ts: sent.ts });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}