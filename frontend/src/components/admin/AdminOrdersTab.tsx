"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, Truck, X } from "lucide-react";
import { apiFetch, getAccessToken } from "@/lib/api";
import type { OrderDto, PageResponse } from "@/lib/types";
import { useApp } from "@/components/providers";
import { formatDateTime, formatINR, orderStatusLabel, statusBadgeClass } from "@/lib/utils";

const ALL_STATUSES = [
  "ORDER_PLACED", "PAYMENT_CONFIRMED", "PROCESSING", "PACKED",
  "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED", "REFUNDED",
];

export function AdminOrdersTab() {
  const { toast } = useApp();
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [paymentFilter, setPaymentFilter] = useState("ALL");
  const [selected, setSelected] = useState<OrderDto | null>(null);
  const [nextStatus, setNextStatus] = useState("PROCESSING");
  const [statusNote, setStatusNote] = useState("");
  const [shipment, setShipment] = useState({
    shippingProvider: "",
    trackingNumber: "",
    trackingUrl: "",
    estimatedDeliveryDate: "",
    notes: "",
    markShipped: true,
  });
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");

  const load = useCallback(async () => {
    try {
      const sp = new URLSearchParams({ size: "50" });
      if (q.trim()) sp.set("q", q.trim());
      if (statusFilter !== "ALL") sp.set("orderStatus", statusFilter);
      if (paymentFilter !== "ALL") sp.set("paymentStatus", paymentFilter);
      const res = await apiFetch<PageResponse<OrderDto>>(`/admin/orders?${sp.toString()}`);
      setOrders(res.content);
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }, [q, statusFilter, paymentFilter, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openOrder = (o: OrderDto) => {
    setSelected(o);
    setNextStatus(o.orderStatus);
    setStatusNote("");
    setRefundAmount(String(o.totalAmount));
    setShipment({
      shippingProvider: o.shipment?.shippingProvider || "",
      trackingNumber: o.shipment?.trackingNumber || "",
      trackingUrl: o.shipment?.trackingUrl || "",
      estimatedDeliveryDate: o.shipment?.estimatedDeliveryDate || "",
      notes: o.shipment?.notes || "",
      markShipped: true,
    });
  };

  const exportCsv = async () => {
    try {
      const token = getAccessToken();
      const res = await fetch("/api/v1/admin/orders/export.csv", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "nutriharvest-orders.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast("Failed to export CSV.", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-3">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order ID, name, phone..." className="nh-input w-64 py-2 text-xs" />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="nh-input w-auto py-2 text-xs">
            <option value="ALL">All Order Statuses</option>
            {ALL_STATUSES.map((s) => <option key={s} value={s}>{orderStatusLabel(s)}</option>)}
          </select>
          <select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)} className="nh-input w-auto py-2 text-xs">
            <option value="ALL">All Payment Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="PAID">Paid</option>
            <option value="FAILED">Failed</option>
            <option value="REFUNDED">Refunded</option>
          </select>
        </div>
        <button type="button" onClick={exportCsv} className="nh-btn-secondary py-2 px-4 text-xs">
          <Download className="h-3.5 w-3.5" /> Export CSV
        </button>
      </div>

      {selected && (
        <div className="nh-card bg-white p-6 space-y-6 border-forest/20 shadow-lift">
          <div className="flex items-start justify-between border-b border-forest/10 pb-4">
            <div>
              <h3 className="font-serif text-3xl font-semibold text-forest">{selected.orderNumber}</h3>
              <p className="text-xs text-muted">{selected.customerName} • {selected.customerEmail} • {selected.customerPhone}</p>
            </div>
            <button type="button" onClick={() => setSelected(null)} className="p-2 hover:bg-cream-200 rounded-full"><X className="h-4 w-4" /></button>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Status Update */}
            <div className="space-y-3 rounded-2xl bg-cream-50 p-4 border border-forest/10">
              <p className="nh-label">Update Order Status</p>
              <select value={nextStatus} onChange={(e) => setNextStatus(e.target.value)} className="nh-input py-2 text-xs">
                {ALL_STATUSES.map((s) => <option key={s} value={s}>{orderStatusLabel(s)}</option>)}
              </select>
              <input placeholder="Audit note (optional)" value={statusNote} onChange={(e) => setStatusNote(e.target.value)} className="nh-input py-2 text-xs" />
              <button
                type="button"
                onClick={async () => {
                  const updated = await apiFetch<OrderDto>(`/admin/orders/${selected.id}/status`, {
                    method: "PATCH",
                    body: JSON.stringify({ status: nextStatus, note: statusNote }),
                  });
                  setSelected(updated);
                  await load();
                  toast("Order status updated.");
                }}
                className="nh-btn-primary py-2 text-xs"
              >
                Save Status
              </button>
            </div>

            {/* Shipment Tracking */}
            <div className="space-y-3 rounded-2xl bg-cream-50 p-4 border border-forest/10">
              <p className="nh-label flex items-center gap-1.5"><Truck className="h-3.5 w-3.5" /> Shipment & Tracking</p>
              <div className="grid grid-cols-2 gap-2">
                <input placeholder="Courier (e.g. Delhivery)" value={shipment.shippingProvider} onChange={(e) => setShipment({ ...shipment, shippingProvider: e.target.value })} className="nh-input py-2 text-xs" />
                <input placeholder="Tracking Number" value={shipment.trackingNumber} onChange={(e) => setShipment({ ...shipment, trackingNumber: e.target.value })} className="nh-input py-2 text-xs" />
                <input placeholder="Tracking URL" value={shipment.trackingUrl} onChange={(e) => setShipment({ ...shipment, trackingUrl: e.target.value })} className="nh-input py-2 text-xs col-span-2" />
                <input type="date" value={shipment.estimatedDeliveryDate} onChange={(e) => setShipment({ ...shipment, estimatedDeliveryDate: e.target.value })} className="nh-input py-2 text-xs" />
                <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={shipment.markShipped} onChange={(e) => setShipment({ ...shipment, markShipped: e.target.checked })} className="accent-forest" /> Mark Shipped</label>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const updated = await apiFetch<OrderDto>(`/admin/orders/${selected.id}/shipment`, {
                    method: "PUT",
                    body: JSON.stringify(shipment),
                  });
                  setSelected(updated);
                  await load();
                  toast("Shipment updated.");
                }}
                className="nh-btn-primary py-2 text-xs"
              >
                Update Shipment
              </button>
            </div>
          </div>

          {/* Items & Refund */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-forest/10 pt-4 text-xs">
            <div className="space-y-1">
              {selected.items.map((i) => (
                <p key={i.id}>{i.productName} ({i.variantLabel}) × {i.quantity} — <strong>{formatINR(i.lineTotal)}</strong></p>
              ))}
              <p className="text-sm font-semibold text-forest pt-1">Order Total: {formatINR(selected.totalAmount)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input type="number" step="0.01" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} className="nh-input w-28 py-2 text-xs" />
              <input placeholder="Refund reason" value={refundReason} onChange={(e) => setRefundReason(e.target.value)} className="nh-input w-44 py-2 text-xs" />
              <button
                type="button"
                onClick={async () => {
                  if (!confirm("Record refund for this order?")) return;
                  const updated = await apiFetch<OrderDto>(`/admin/orders/${selected.id}/refund`, {
                    method: "POST",
                    body: JSON.stringify({ amount: Number(refundAmount), reason: refundReason }),
                  });
                  setSelected(updated);
                  await load();
                  toast("Refund recorded.");
                }}
                className="nh-btn-secondary py-2 text-xs text-amber-800 border-amber-300 hover:bg-amber-50"
              >
                Process Refund
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="nh-card bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cream-100 text-forest uppercase tracking-wider">
              <tr>
                <th className="p-4">Order</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Date</th>
                <th className="p-4">Status</th>
                <th className="p-4">Payment</th>
                <th className="p-4 text-right">Total</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest/10">
              {orders.length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-muted">No orders found.</td></tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id} className="hover:bg-cream-50/60">
                    <td className="p-4 font-semibold text-forest">{o.orderNumber}</td>
                    <td className="p-4">
                      <p className="font-medium text-charcoal">{o.customerName}</p>
                      <p className="text-[11px] text-muted">{o.customerPhone}</p>
                    </td>
                    <td className="p-4 text-muted">{formatDateTime(o.createdAt)}</td>
                    <td className="p-4"><span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusBadgeClass(o.orderStatus)}`}>{orderStatusLabel(o.orderStatus)}</span></td>
                    <td className="p-4"><span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusBadgeClass(o.paymentStatus)}`}>{o.paymentStatus}</span></td>
                    <td className="p-4 text-right font-semibold text-forest">{formatINR(o.totalAmount)}</td>
                    <td className="p-4 text-right"><button type="button" onClick={() => openOrder(o)} className="nh-btn-secondary py-1.5 px-3 text-xs">Manage</button></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
