import { base44 } from "@/api/base44Client";

/** Statuses a shipment can still be moved out of. */
export const OPEN_DELIVERY_STATUSES = ["pending", "assigned", "in_transit"];

/**
 * Move a shipment to shipped or delivered, stamping the time each step
 * happened so the customer-facing tracker stays accurate even when a
 * shipment skips straight to delivered.
 */
export async function setDeliveryStatus(delivery, status) {
  const now = new Date().toISOString();
  const patch = { status };

  if (status === "in_transit") {
    patch.assigned_at = delivery.assigned_at || now;
    patch.in_transit_at = now;
  }
  if (status === "delivered") {
    patch.assigned_at = delivery.assigned_at || now;
    patch.in_transit_at = delivery.in_transit_at || now;
    patch.delivered_at = now;
  }

  return base44.entities.Delivery.update(delivery.id, patch);
}