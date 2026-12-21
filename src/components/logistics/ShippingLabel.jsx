import React from "react";
import { format } from "date-fns";

/**
 * A 100 × 150 mm shipping label — the size that fits a standard courier
 * envelope. Printed on its own page with everything else hidden.
 */
export default function ShippingLabel({ delivery, company }) {
  if (!delivery) return null;

  const sentOn = delivery.scheduled_date || delivery.created_date;

  return (
    <div
      className="shipping-label"
      style={{
        width: "100mm",
        minHeight: "150mm",
        boxSizing: "border-box",
        background: "#ffffff",
        color: "#0f172a",
        border: "3px solid #0f172a",
        borderRadius: "6px",
        padding: "6mm",
        fontFamily: "Arial, Helvetica, sans-serif",
        display: "flex",
        flexDirection: "column",
        gap: "4mm",
      }}
    >
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          .shipping-label, .shipping-label * { visibility: visible !important; }
          .shipping-label {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            margin: 0 !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            background: #ffffff !important;
          }
          @page { size: 100mm 150mm; margin: 3mm; }
        }
      `}</style>

      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "4mm",
          borderBottom: "2px solid #0f172a",
          paddingBottom: "3mm",
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: "11pt", fontWeight: 700, lineHeight: 1.2 }}>
            {company?.store_name || company?.name || "Store"}
          </div>
          <div style={{ fontSize: "7pt", letterSpacing: "0.12em", color: "#475569" }}>
            SHIPPING LABEL
          </div>
        </div>
        {company?.logo_url ? (
          <img
            src={company.logo_url}
            alt=""
            style={{ height: "12mm", maxWidth: "30mm", objectFit: "contain" }}
          />
        ) : null}
      </div>

      {/* Tracking number — the largest thing on the label */}
      <div
        style={{
          border: "2px solid #0f172a",
          borderRadius: "3mm",
          padding: "3mm",
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: "7pt", letterSpacing: "0.16em", color: "#475569" }}>
          TRACKING NUMBER
        </div>
        <div
          style={{
            fontFamily: "'Courier New', Courier, monospace",
            fontSize: "20pt",
            fontWeight: 700,
            letterSpacing: "0.06em",
            lineHeight: 1.1,
            marginTop: "1mm",
            wordBreak: "break-all",
          }}
        >
          {delivery.delivery_number || "—"}
        </div>
      </div>

      {/* Recipient */}
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: "7pt", letterSpacing: "0.16em", color: "#475569" }}>DELIVER TO</div>
        <div style={{ fontSize: "15pt", fontWeight: 700, lineHeight: 1.25, marginTop: "1mm" }}>
          {delivery.customer_name || "Customer"}
        </div>
        {delivery.customer_phone ? (
          <div style={{ fontSize: "12pt", fontWeight: 700, marginTop: "1mm" }}>
            {delivery.customer_phone}
          </div>
        ) : null}
        <div
          style={{
            fontSize: "13pt",
            fontWeight: 700,
            lineHeight: 1.3,
            marginTop: "2mm",
            wordBreak: "break-word",
          }}
        >
          {delivery.delivery_address || "—"}
        </div>
        {delivery.item_summary ? (
          <div style={{ fontSize: "9pt", color: "#334155", marginTop: "2mm" }}>
            Contents: {delivery.item_summary}
          </div>
        ) : null}
      </div>

      {/* Sender */}
      <div
        style={{
          borderTop: "2px solid #0f172a",
          paddingTop: "3mm",
          fontSize: "8pt",
          lineHeight: 1.35,
          color: "#334155",
        }}
      >
        <div style={{ fontSize: "7pt", letterSpacing: "0.16em", color: "#475569" }}>FROM</div>
        <div style={{ fontWeight: 700, color: "#0f172a" }}>
          {company?.store_name || company?.name || "Store"}
        </div>
        {company?.store_address || company?.address ? (
          <div>{company.store_address || company.address}</div>
        ) : null}
        {company?.phone ? <div>Tel: {company.phone}</div> : null}
      </div>

      {/* Footer reference */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: "3mm",
          borderTop: "1px dashed #94a3b8",
          paddingTop: "2mm",
          fontSize: "7pt",
          color: "#475569",
        }}
      >
        <span>REF {delivery.delivery_number || "—"}</span>
        <span>{sentOn ? format(new Date(sentOn), "d MMM yyyy") : ""}</span>
        <span style={{ textTransform: "uppercase" }}>
          {String(delivery.payment_method || "cash").replace(/_/g, " ")}
        </span>
      </div>
    </div>
  );
}