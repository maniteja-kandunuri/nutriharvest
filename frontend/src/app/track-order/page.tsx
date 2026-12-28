"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, Truck, CheckCircle2, Clock, ExternalLink } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { OrderTrackingDto } from "@/lib/types";
import { formatDateTime, formatINR, orderStatusLabel, statusBadgeClass } from "@/lib/utils";

const STEPS = [
  "ORDER_PLACED",
  "PAYMENT_CONFIRMED",
  "PROCESSING",
  "PACKED",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

function TrackContent() {
  const params = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(params.get("order") || "");
  const [tracking, setTracking] = useState<OrderTrackingDto | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const lookup = useCallback(async (num: string) => {
    if (!num.trim()) return;
    setLoading(true);
    setError("");
    try {
      const data = await apiFetch<OrderTrackingDto>(
        `/tracking/${encodeURIComponent(num.trim())}`,
        { skipAuth: true }
      );
      setTracking(data);
    } catch (err) {
      setTracking(null);
      setError((err as Error).message || "Order not found.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initial = params.get("order");
    if (initial) lookup(initial);
  }, [params, lookup]);

  const currentStepIdx = tracking ? STEPS.indexOf(tracking.orderStatus) : -1;

  return (
    <div className="nh-container py-12 lg:py-16 max-w-4xl">
      <div className="text-center mb-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
          Shipment Updates
        </p>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-medium text-forest">
          Track Your Order
        </h1>
        <p className="mt-2 text-sm text-muted max-w-lg mx-auto">
          Enter your NutriHarvest order number (e.g., NH-20261228-XXXXXX) to view verified shipment
          and status history updates recorded by our team.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          lookup(orderNumber);
        }}
        className="mx-auto flex max-w-xl items-center gap-2 rounded-full border border-forest/20 bg-white p-1.5 pl-5 shadow-card mb-10"
      >
        <Search className="h-4 w-4 text-muted shrink-0" />
        <input
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder="Enter Order ID (e.g. NH-...)"
          className="w-full bg-transparent text-sm outline-none"
        />
        <button type="submit" disabled={loading} className="nh-btn-primary py-2.5 px-6 text-xs">
          {loading ? "Checking..." : "Track"}
        </button>
      </form>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-700 mb-6">
          {error}
        </div>
      )}

      {tracking && (
        <div className="space-y-6">
          <div className="nh-card bg-white p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-forest/10 pb-5">
              <div>
                <p className="text-xs text-muted uppercase tracking-wider">Order Number</p>
                <p className="font-serif text-3xl font-semibold text-forest">{tracking.orderNumber}</p>
                <p className="text-xs text-muted mt-1">
                  Placed {formatDateTime(tracking.orderDate)} • Destination: {tracking.shippingCity}
                  {tracking.shippingState ? `, ${tracking.shippingState}` : ""}
                </p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusBadgeClass(tracking.orderStatus)}`}>
                  {orderStatusLabel(tracking.orderStatus)}
                </span>
                <span className={`rounded-full border px-3 py-0.5 text-[11px] font-medium ${statusBadgeClass(tracking.paymentStatus)}`}>
                  Payment: {tracking.paymentStatus}
                </span>
              </div>
            </div>

            {currentStepIdx >= 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-7 gap-3 pt-1">
                {STEPS.map((st, idx) => {
                  const done = idx <= currentStepIdx;
                  return (
                    <div key={st} className="flex flex-col items-center text-center gap-1.5">
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-full border ${
                          done ? "border-forest bg-forest text-cream" : "border-forest/20 bg-cream-50 text-muted"
                        }`}
                      >
                        {done ? <CheckCircle2 className="h-4 w-4" /> : <Clock className="h-3.5 w-3.5" />}
                      </div>
                      <span className={`text-[10px] leading-tight ${done ? "font-semibold text-forest" : "text-muted"}`}>
                        {orderStatusLabel(st)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="rounded-2xl border border-forest/10 bg-cream-50 p-5 grid gap-4 sm:grid-cols-2 text-xs">
              <div className="space-y-1">
                <p className="font-semibold text-forest flex items-center gap-1.5">
                  <Truck className="h-4 w-4" /> Shipment Details
                </p>
                {tracking.shipment?.trackingNumber ? (
                  <>
                    <p className="text-muted">Provider: <strong className="text-charcoal">{tracking.shipment.shippingProvider || "To be confirmed"}</strong></p>
                    <p className="text-muted">Tracking Number: <strong className="text-charcoal">{tracking.shipment.trackingNumber}</strong></p>
                    {tracking.shipment.estimatedDeliveryDate && (
                      <p className="text-muted">Estimated Delivery: <strong className="text-charcoal">{tracking.shipment.estimatedDeliveryDate}</strong></p>
                    )}
                    {tracking.shipment.trackingUrl && (
                      <a
                        href={tracking.shipment.trackingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-forest font-semibold underline mt-1"
                      >
                        Open Courier Tracking <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </>
                ) : (
                  <p className="text-muted">
                    Tracking details have not yet been dispatched. Updates appear here as soon as
                    our dispatch team records the courier information.
                  </p>
                )}
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-forest">Items in Order</p>
                <ul className="space-y-1 text-muted">
                  {tracking.items.map((item) => (
                    <li key={item.id}>
                      {item.productName} ({item.variantLabel}) × {item.quantity} — {formatINR(item.lineTotal)}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="nh-card bg-white p-6 sm:p-8">
            <h2 className="font-serif text-2xl font-medium text-forest mb-5">Status History</h2>
            <ol className="space-y-4 border-l-2 border-forest/15 pl-5">
              {tracking.timeline.map((h) => (
                <li key={h.id} className="relative">
                  <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-forest ring-4 ring-white" />
                  <p className="text-sm font-semibold text-forest">{orderStatusLabel(h.newStatus)}</p>
                  {h.note && <p className="text-xs text-muted mt-0.5">{h.note}</p>}
                  <p className="text-[11px] text-muted/80 mt-0.5">{formatDateTime(h.createdAt)}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="nh-container py-20 text-center text-sm text-muted">Loading tracker...</div>}>
      <TrackContent />
    </Suspense>
  );
}
