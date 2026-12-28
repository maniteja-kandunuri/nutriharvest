"use client";

import React, { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type {
  CategoryDto,
  CouponDto,
  InventoryRowDto,
  PageResponse,
  ReviewDto,
  UserDto,
  WholesaleEnquiryDto,
} from "@/lib/types";
import { useApp } from "@/components/providers";
import { formatDateTime, formatINR, statusBadgeClass } from "@/lib/utils";

export function AdminInventoryTab() {
  const { toast } = useApp();
  const [rows, setRows] = useState<InventoryRowDto[]>([]);
  const load = useCallback(() => apiFetch<InventoryRowDto[]>("/admin/inventory").then(setRows).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);

  const updateRow = async (variantId: string, qty: number, threshold: number) => {
    try {
      await apiFetch(`/admin/inventory/${variantId}`, {
        method: "PUT",
        body: JSON.stringify({ quantityAvailable: qty, lowStockThreshold: threshold }),
      });
      toast("Inventory updated.");
      load();
    } catch (err) { toast((err as Error).message, "error"); }
  };

  return (
    <div className="nh-card bg-white overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-cream-100 text-forest uppercase tracking-wider">
            <tr><th className="p-4">Product</th><th className="p-4">Pack</th><th className="p-4">SKU</th><th className="p-4">Available</th><th className="p-4">Low-Stock Alert</th><th className="p-4 text-right">Status</th></tr>
          </thead>
          <tbody className="divide-y divide-forest/10">
            {rows.length === 0 ? (
              <tr><td colSpan={6} className="p-8 text-center text-muted">No product variants yet. Add pack-size variants inside Products.</td></tr>
            ) : rows.map((r) => (
              <tr key={r.variantId}>
                <td className="p-4 font-semibold text-forest">{r.productName}</td>
                <td className="p-4">{r.packSizeLabel}</td>
                <td className="p-4 font-mono">{r.sku}</td>
                <td className="p-4">
                  <input type="number" min="0" defaultValue={r.quantityAvailable} onBlur={(e) => updateRow(r.variantId, Number(e.target.value), r.lowStockThreshold)} className="nh-input w-20 py-1 text-xs" />
                </td>
                <td className="p-4">
                  <input type="number" min="0" defaultValue={r.lowStockThreshold} onBlur={(e) => updateRow(r.variantId, r.quantityAvailable, Number(e.target.value))} className="nh-input w-20 py-1 text-xs" />
                </td>
                <td className="p-4 text-right">
                  <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${r.lowStock ? "bg-amber-50 text-amber-800 border-amber-200" : "bg-emerald-50 text-emerald-800 border-emerald-200"}`}>
                    {r.lowStock ? "Low Stock" : "Healthy"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminCustomersTab() {
  const { toast } = useApp();
  const [customers, setCustomers] = useState<UserDto[]>([]);
  const [q, setQ] = useState("");
  const load = useCallback(() => {
    apiFetch<PageResponse<UserDto>>(`/admin/customers?q=${encodeURIComponent(q)}&size=50`)
      .then((r) => setCustomers(r.content)).catch(() => {});
  }, [q]);
  useEffect(() => { load(); }, [load]);

  const toggle = async (u: UserDto) => {
    if (!confirm(`${u.enabled ? "Disable" : "Enable"} account for ${u.email}?`)) return;
    try {
      await apiFetch(`/admin/users/${u.id}/enabled`, { method: "PATCH", body: JSON.stringify({ enabled: !u.enabled }) });
      toast("Account status updated.");
      load();
    } catch (err) { toast((err as Error).message, "error"); }
  };

  return (
    <div className="space-y-4">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search customers by name, email, phone..." className="nh-input max-w-sm py-2 text-xs" />
      <div className="nh-card bg-white overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-cream-100 text-forest uppercase tracking-wider">
            <tr><th className="p-4">Name</th><th className="p-4">Email</th><th className="p-4">Phone</th><th className="p-4">Joined</th><th className="p-4">Status</th><th className="p-4 text-right">Action</th></tr>
          </thead>
          <tbody className="divide-y divide-forest/10">
            {customers.map((u) => (
              <tr key={u.id}>
                <td className="p-4 font-semibold text-forest">{u.fullName}</td>
                <td className="p-4">{u.email}</td>
                <td className="p-4 text-muted">{u.mobileNumber || "—"}</td>
                <td className="p-4 text-muted">{formatDateTime(u.createdAt)}</td>
                <td className="p-4">{u.enabled ? "Active" : "Disabled"}</td>
                <td className="p-4 text-right"><button type="button" onClick={() => toggle(u)} className="nh-btn-secondary py-1 px-3 text-xs">{u.enabled ? "Disable" : "Enable"}</button></td>
              </tr>
            ))}
            {customers.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-muted">No registered customers yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminWholesaleTab() {
  const { toast } = useApp();
  const [enquiries, setEnquiries] = useState<WholesaleEnquiryDto[]>([]);
  const [quoteAmounts, setQuoteAmounts] = useState<Record<string, string>>({});
  const load = useCallback(() => {
    apiFetch<PageResponse<WholesaleEnquiryDto>>("/admin/wholesale/enquiries?size=50")
      .then((r) => setEnquiries(r.content)).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load]);

  const sendQuote = async (id: string) => {
    const amt = Number(quoteAmounts[id]);
    if (!amt || amt <= 0) { toast("Enter a valid quotation amount.", "error"); return; }
    try {
      await apiFetch(`/admin/wholesale/enquiries/${id}/quotations`, {
        method: "POST",
        body: JSON.stringify({ amount: amt, notes: "Prepared from admin dashboard", sendNow: true }),
      });
      toast("Quotation created and sent.");
      load();
    } catch (err) { toast((err as Error).message, "error"); }
  };

  return (
    <div className="space-y-4">
      {enquiries.length === 0 && <div className="nh-card bg-white p-10 text-center text-sm text-muted">No wholesale enquiries yet.</div>}
      {enquiries.map((e) => (
        <div key={e.id} className="nh-card bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-serif text-xl font-semibold text-forest">{e.businessName} — {e.referenceNumber}</p>
              <p className="text-xs text-muted">{e.contactPerson} • {e.email} • {e.mobileNumber} • {e.deliveryLocation}</p>
            </div>
            <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${statusBadgeClass(e.status)}`}>{e.status}</span>
          </div>
          <p className="text-xs text-charcoal"><strong>Products:</strong> {e.productInterest} | <strong>Qty:</strong> {e.requiredQuantity} | <strong>Packaging:</strong> {e.preferredPackaging || "Flexible"}</p>
          {e.quotations.map((q) => (
            <div key={q.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-cream-50 p-3 text-xs border border-forest/10">
              <span><strong>{q.quoteNumber}</strong> — {formatINR(q.amount)} ({q.status})</span>
              {!q.convertedOrderId && (
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/admin/wholesale/quotations/${q.id}/convert`, { method: "POST" });
                    toast("Quotation converted to order!");
                    load();
                  }}
                  className="nh-btn-primary py-1.5 px-3 text-xs"
                >
                  Convert to Order
                </button>
              )}
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <input
              type="number"
              placeholder="Quote amount (INR)"
              value={quoteAmounts[e.id] || ""}
              onChange={(ev) => setQuoteAmounts({ ...quoteAmounts, [e.id]: ev.target.value })}
              className="nh-input w-48 py-2 text-xs"
            />
            <button type="button" onClick={() => sendQuote(e.id)} className="nh-btn-secondary py-2 px-4 text-xs">
              Issue & Send Quotation
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function AdminCouponsAndReviewsTab({ mode }: { mode: "coupons" | "reviews" | "categories" | "settings" }) {
  const { toast, refreshStorefront } = useApp();
  const [coupons, setCoupons] = useState<CouponDto[]>([]);
  const [reviews, setReviews] = useState<ReviewDto[]>([]);
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [settings, setSettings] = useState<{ settingKey: string; settingValue: string; settingGroup: string; description?: string }[]>([]);
  const [newCoupon, setNewCoupon] = useState({ code: "", discountType: "PERCENTAGE", discountValue: "10", minOrderAmount: "500" });

  const load = useCallback(async () => {
    if (mode === "coupons") setCoupons(await apiFetch("/admin/coupons"));
    if (mode === "reviews") setReviews(await apiFetch("/admin/reviews"));
    if (mode === "categories") setCategories(await apiFetch("/admin/categories"));
    if (mode === "settings") setSettings(await apiFetch("/admin/settings"));
  }, [mode]);

  useEffect(() => { load().catch(() => {}); }, [load]);

  if (mode === "coupons") {
    return (
      <div className="space-y-6">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiFetch("/admin/coupons", {
              method: "POST",
              body: JSON.stringify({ ...newCoupon, discountValue: Number(newCoupon.discountValue), minOrderAmount: Number(newCoupon.minOrderAmount), active: true }),
            });
            setNewCoupon({ code: "", discountType: "PERCENTAGE", discountValue: "10", minOrderAmount: "500" });
            toast("Coupon created.");
            load();
          }}
          className="nh-card bg-white p-5 flex flex-wrap gap-3 items-end"
        >
          <input required placeholder="CODE" value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })} className="nh-input w-36 py-2 text-xs" />
          <select value={newCoupon.discountType} onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value })} className="nh-input w-36 py-2 text-xs">
            <option value="PERCENTAGE">Percentage</option><option value="FIXED">Fixed INR</option>
          </select>
          <input type="number" step="0.01" value={newCoupon.discountValue} onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: e.target.value })} className="nh-input w-28 py-2 text-xs" />
          <input type="number" step="0.01" value={newCoupon.minOrderAmount} onChange={(e) => setNewCoupon({ ...newCoupon, minOrderAmount: e.target.value })} className="nh-input w-32 py-2 text-xs" />
          <button type="submit" className="nh-btn-primary py-2 text-xs">Add Coupon</button>
        </form>
        <div className="nh-card bg-white overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cream-100 text-forest"><tr><th className="p-4">Code</th><th className="p-4">Discount</th><th className="p-4">Min Order</th><th className="p-4">Used</th><th className="p-4 text-right">Action</th></tr></thead>
            <tbody className="divide-y divide-forest/10">
              {coupons.map((c) => (
                <tr key={c.id}>
                  <td className="p-4 font-mono font-semibold text-forest">{c.code}</td>
                  <td className="p-4">{c.discountType === "PERCENTAGE" ? `${c.discountValue}%` : formatINR(c.discountValue)}</td>
                  <td className="p-4">{formatINR(c.minOrderAmount)}</td>
                  <td className="p-4">{c.usedCount}</td>
                  <td className="p-4 text-right"><button type="button" onClick={async () => { await apiFetch(`/admin/coupons/${c.id}`, { method: "DELETE" }); load(); }} className="text-red-600">Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (mode === "reviews") {
    return (
      <div className="space-y-4">
        {reviews.length === 0 && <div className="nh-card bg-white p-10 text-center text-sm text-muted">No reviews submitted yet.</div>}
        {reviews.map((r) => (
          <div key={r.id} className="nh-card bg-white p-5 flex flex-wrap justify-between gap-4">
            <div>
              <p className="font-semibold text-forest">{r.productName} — {r.rating}/5 by {r.authorName}</p>
              <p className="text-xs text-muted mt-1">{r.comment}</p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await apiFetch(`/admin/reviews/${r.id}/approval`, { method: "PATCH", body: JSON.stringify({ approved: !r.approved }) });
                toast(r.approved ? "Review hidden." : "Review approved.");
                load();
              }}
              className="nh-btn-secondary py-1.5 px-3 text-xs h-fit"
            >
              {r.approved ? "Unapprove" : "Approve"}
            </button>
          </div>
        ))}
      </div>
    );
  }

  if (mode === "categories") {
    return (
      <div className="nh-card bg-white overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-cream-100 text-forest"><tr><th className="p-4">Code</th><th className="p-4">Name</th><th className="p-4">Slug</th><th className="p-4">Products</th></tr></thead>
          <tbody className="divide-y divide-forest/10">
            {categories.map((c) => (
              <tr key={c.id}>
                <td className="p-4 font-semibold text-forest">{c.code}</td>
                <td className="p-4 font-medium">{c.name}</td>
                <td className="p-4 font-mono text-muted">{c.slug}</td>
                <td className="p-4">{c.productCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const map: Record<string, string> = {};
        settings.forEach((s) => (map[s.settingKey] = s.settingValue || ""));
        await apiFetch("/admin/settings", { method: "PUT", body: JSON.stringify({ settings: map }) });
        await refreshStorefront();
        toast("Business, shipping & tax settings saved.");
      }}
      className="nh-card bg-white p-6 space-y-5"
    >
      <h3 className="font-serif text-2xl font-medium text-forest">Business, Shipping, Tax & Payment Settings</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        {settings.map((s, idx) => (
          <div key={s.settingKey}>
            <label className="nh-label">{s.settingKey.replaceAll("_", " ")}</label>
            <input
              value={s.settingValue || ""}
              onChange={(e) => {
                const next = [...settings];
                next[idx] = { ...s, settingValue: e.target.value };
                setSettings(next);
              }}
              className="nh-input text-xs"
            />
            {s.description && <p className="text-[11px] text-muted mt-1">{s.description}</p>}
          </div>
        ))}
      </div>
      <button type="submit" className="nh-btn-primary">Save All Settings</button>
    </form>
  );
}
