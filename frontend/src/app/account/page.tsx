"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Heart,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  Printer,
  RotateCcw,
  Trash2,
  Truck,
  User,
  XCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import type {
  AddressDto,
  OrderDto,
  PageResponse,
  ProductSummaryDto,
} from "@/lib/types";
import { useApp } from "@/components/providers";
import {
  formatDate,
  formatDateTime,
  formatINR,
  orderStatusLabel,
  statusBadgeClass,
} from "@/lib/utils";
import { ProductCard } from "@/components/store/ProductCard";

type Tab = "overview" | "profile" | "orders" | "addresses" | "wishlist" | "password";

export default function CustomerAccountPage() {
  const router = useRouter();
  const { user, authLoading, logout, refreshUser, refreshCart, toast } = useApp();
  const [tab, setTab] = useState<Tab>("overview");
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [addresses, setAddresses] = useState<AddressDto[]>([]);
  const [wishlist, setWishlist] = useState<ProductSummaryDto[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<OrderDto | null>(null);

  const [profileForm, setProfileForm] = useState({ fullName: "", mobileNumber: "" });
  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "" });
  const [addrForm, setAddrForm] = useState({
    label: "Home",
    recipientName: "",
    phone: "",
    line1: "",
    line2: "",
    landmark: "",
    city: "",
    state: "",
    postalCode: "",
    country: "India",
    isDefault: false,
  });

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const [ordRes, addrRes, wishRes] = await Promise.all([
        apiFetch<PageResponse<OrderDto>>("/customer/orders?size=30"),
        apiFetch<AddressDto[]>("/customer/addresses"),
        apiFetch<ProductSummaryDto[]>("/customer/wishlist"),
      ]);
      setOrders(ordRes.content);
      setAddresses(addrRes);
      setWishlist(wishRes);
    } catch {
      // handled silently
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      setProfileForm({ fullName: user.fullName, mobileNumber: user.mobileNumber || "" });
      loadData();
    }
  }, [user, loadData]);

  if (authLoading) {
    return <div className="nh-container py-20 text-center text-sm text-muted">Loading dashboard...</div>;
  }

  if (!user) {
    return (
      <div className="nh-container py-24 text-center max-w-md mx-auto">
        <h1 className="font-serif text-4xl text-forest">Customer Dashboard</h1>
        <p className="mt-2 text-sm text-muted">Sign in to access your orders, addresses, and wishlist.</p>
        <Link href="/login" className="nh-btn-primary mt-6">Sign In</Link>
      </div>
    );
  }

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/customer/profile", {
        method: "PUT",
        body: JSON.stringify(profileForm),
      });
      await refreshUser();
      toast("Profile updated.");
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/customer/change-password", {
        method: "POST",
        body: JSON.stringify(pwForm),
      });
      setPwForm({ currentPassword: "", newPassword: "" });
      toast("Password changed successfully.");
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/customer/addresses", {
        method: "POST",
        body: JSON.stringify(addrForm),
      });
      setAddrForm({
        label: "Home", recipientName: "", phone: "", line1: "", line2: "",
        landmark: "", city: "", state: "", postalCode: "", country: "India", isDefault: false,
      });
      await loadData();
      toast("Address saved.");
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      await apiFetch(`/customer/addresses/${id}`, { method: "DELETE" });
      await loadData();
      toast("Address removed.");
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    if (!confirm("Are you sure you want to cancel this order?")) return;
    try {
      const updated = await apiFetch<OrderDto>(`/customer/orders/${orderId}/cancel`, {
        method: "POST",
        body: JSON.stringify({ reason: "Cancelled by customer from dashboard" }),
      });
      setSelectedOrder(updated);
      await loadData();
      toast("Order cancelled.");
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  const handleReorder = async (orderId: string) => {
    try {
      await apiFetch(`/customer/orders/${orderId}/reorder`, { method: "POST" });
      await refreshCart();
      toast("Available items added back to your basket.");
      router.push("/cart");
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  const printInvoice = (order: OrderDto) => {
    const win = window.open("", "_blank");
    if (!win) return;
    const rows = order.items
      .map(
        (i) =>
          `<tr><td style="padding:8px;border-bottom:1px solid #eee">${i.productName} (${i.variantLabel})</td><td style="padding:8px;border-bottom:1px solid #eee">${i.quantity}</td><td style="padding:8px;border-bottom:1px solid #eee;text-align:right">₹${i.unitPrice}</td><td style="padding:8px;border-bottom:1px solid #eee;text-align:right">₹${i.lineTotal}</td></tr>`
      )
      .join("");
    win.document.write(`
      <html><head><title>Invoice ${order.orderNumber}</title></head>
      <body style="font-family:system-ui,sans-serif;padding:40px;color:#173F32">
        <h1>NutriHarvest Invoice</h1>
        <p><strong>Order:</strong> ${order.orderNumber} | <strong>Date:</strong> ${formatDate(order.createdAt)}</p>
        <p><strong>Customer:</strong> ${order.customerName} (${order.customerEmail}, ${order.customerPhone})</p>
        <table style="width:100%;border-collapse:collapse;margin-top:24px">
          <thead><tr style="background:#F7F3E9"><th style="padding:8px;text-align:left">Item</th><th style="padding:8px;text-align:left">Qty</th><th style="padding:8px;text-align:right">Unit Price</th><th style="padding:8px;text-align:right">Total</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <div style="margin-top:24px;text-align:right;font-size:14px">
          <p>Subtotal: ₹${order.subtotalAmount}</p>
          <p>Discount: -₹${order.discountAmount}</p>
          <p>Tax: ₹${order.taxAmount}</p>
          <p>Shipping: ₹${order.shippingAmount}</p>
          <h2>Grand Total: ₹${order.totalAmount}</h2>
        </div>
        <script>window.print()</script>
      </body></html>
    `);
    win.document.close();
  };

  const navItems: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "profile", label: "My Profile", icon: User },
    { id: "orders", label: "My Orders", icon: Package },
    { id: "addresses", label: "Saved Addresses", icon: MapPin },
    { id: "wishlist", label: "Wishlist", icon: Heart },
    { id: "password", label: "Change Password", icon: KeyRound },
  ];

  return (
    <div className="nh-container py-12 lg:py-16">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-dark">
            Customer Portal
          </p>
          <h1 className="mt-1 font-serif text-4xl font-medium text-forest">
            Hello, {user.fullName}
          </h1>
        </div>
        <button
          type="button"
          onClick={async () => {
            await logout();
            router.push("/");
          }}
          className="nh-btn-secondary py-2 px-4 text-xs text-red-700 border-red-200 hover:bg-red-50"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign Out
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <nav className="nh-card bg-white p-3 space-y-1 sticky top-28">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setSelectedOrder(null);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    tab === item.id ? "bg-forest text-cream" : "text-charcoal hover:bg-cream-100"
                  }`}
                >
                  <Icon className="h-4 w-4" /> {item.label}
                </button>
              );
            })}
            <Link
              href="/track-order"
              className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-charcoal hover:bg-cream-100"
            >
              <Truck className="h-4 w-4" /> Track Orders
            </Link>
          </nav>
        </aside>

        <section className="lg:col-span-9 space-y-6">
          {tab === "overview" && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="nh-card bg-white p-6">
                  <p className="text-xs text-muted uppercase tracking-wider">Orders</p>
                  <p className="mt-2 font-serif text-4xl font-semibold text-forest">{orders.length}</p>
                </div>
                <div className="nh-card bg-white p-6">
                  <p className="text-xs text-muted uppercase tracking-wider">Saved Addresses</p>
                  <p className="mt-2 font-serif text-4xl font-semibold text-forest">{addresses.length}</p>
                </div>
                <div className="nh-card bg-white p-6">
                  <p className="text-xs text-muted uppercase tracking-wider">Wishlist Items</p>
                  <p className="mt-2 font-serif text-4xl font-semibold text-forest">{wishlist.length}</p>
                </div>
              </div>
              <div className="nh-card bg-white p-6">
                <h2 className="font-serif text-2xl font-medium text-forest mb-4">Recent Orders</h2>
                {orders.length === 0 ? (
                  <p className="text-sm text-muted">You haven&apos;t placed any orders yet.</p>
                ) : (
                  <div className="divide-y divide-forest/10">
                    {orders.slice(0, 5).map((o) => (
                      <div key={o.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-forest">{o.orderNumber}</p>
                          <p className="text-xs text-muted">{formatDate(o.createdAt)} • {o.items.length} item(s)</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusBadgeClass(o.orderStatus)}`}>
                            {orderStatusLabel(o.orderStatus)}
                          </span>
                          <span className="text-sm font-semibold text-forest">{formatINR(o.totalAmount)}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setTab("orders");
                              setSelectedOrder(o);
                            }}
                            className="text-xs text-forest underline"
                          >
                            View
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {tab === "profile" && (
            <form onSubmit={handleUpdateProfile} className="nh-card bg-white p-6 sm:p-8 space-y-4 max-w-xl">
              <h2 className="font-serif text-2xl font-medium text-forest">My Profile</h2>
              <div>
                <label className="nh-label">Full Name</label>
                <input required value={profileForm.fullName} onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })} className="nh-input" />
              </div>
              <div>
                <label className="nh-label">Email Address</label>
                <input disabled value={user.email} className="nh-input opacity-60" />
              </div>
              <div>
                <label className="nh-label">Mobile Number</label>
                <input value={profileForm.mobileNumber} onChange={(e) => setProfileForm({ ...profileForm, mobileNumber: e.target.value })} className="nh-input" />
              </div>
              <p className="text-xs text-muted">Member since {formatDate(user.createdAt)}</p>
              <button type="submit" className="nh-btn-primary">Save Changes</button>
            </form>
          )}

          {tab === "orders" && (
            <div className="space-y-4">
              {selectedOrder ? (
                <div className="nh-card bg-white p-6 sm:p-8 space-y-6">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-forest/10 pb-4">
                    <div>
                      <button type="button" onClick={() => setSelectedOrder(null)} className="text-xs text-muted hover:text-forest mb-1">
                        ← Back to all orders
                      </button>
                      <h2 className="font-serif text-3xl font-semibold text-forest">{selectedOrder.orderNumber}</h2>
                      <p className="text-xs text-muted">{formatDateTime(selectedOrder.createdAt)}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => printInvoice(selectedOrder)} className="nh-btn-secondary py-2 px-3.5 text-xs">
                        <Printer className="h-3.5 w-3.5" /> Invoice
                      </button>
                      <button type="button" onClick={() => handleReorder(selectedOrder.id)} className="nh-btn-secondary py-2 px-3.5 text-xs">
                        <RotateCcw className="h-3.5 w-3.5" /> Reorder
                      </button>
                      {selectedOrder.canCancel && (
                        <button type="button" onClick={() => handleCancelOrder(selectedOrder.id)} className="nh-btn-secondary py-2 px-3.5 text-xs text-red-700 border-red-200 hover:bg-red-50">
                          <XCircle className="h-3.5 w-3.5" /> Cancel
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span className={`rounded-full border px-3 py-1 text-xs font-medium ${statusBadgeClass(selectedOrder.orderStatus)}`}>
                      Order: {orderStatusLabel(selectedOrder.orderStatus)}
                    </span>
                    <span className={`rounded-full border px-3 py-1 text-xs font-medium ${statusBadgeClass(selectedOrder.paymentStatus)}`}>
                      Payment: {selectedOrder.paymentStatus} ({selectedOrder.paymentMethod})
                    </span>
                  </div>
                  <div className="divide-y divide-forest/10 border-y border-forest/10">
                    {selectedOrder.items.map((item) => (
                      <div key={item.id} className="py-3 flex justify-between text-sm">
                        <span>{item.productName} ({item.variantLabel}) × {item.quantity}</span>
                        <span className="font-semibold text-forest">{formatINR(item.lineTotal)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="text-sm space-y-1 text-right">
                    <p className="text-muted">Subtotal: {formatINR(selectedOrder.subtotalAmount)}</p>
                    <p className="text-muted">Tax: {formatINR(selectedOrder.taxAmount)}</p>
                    <p className="text-muted">Shipping: {formatINR(selectedOrder.shippingAmount)}</p>
                    <p className="text-lg font-semibold text-forest">Total: {formatINR(selectedOrder.totalAmount)}</p>
                  </div>
                  {selectedOrder.shipment?.trackingNumber && (
                    <div className="rounded-2xl bg-cream-100 p-4 text-xs text-forest">
                      <strong>Shipment:</strong> {selectedOrder.shipment.shippingProvider} — {selectedOrder.shipment.trackingNumber}
                    </div>
                  )}
                </div>
              ) : orders.length === 0 ? (
                <div className="nh-card bg-white p-12 text-center text-sm text-muted">No orders yet.</div>
              ) : (
                orders.map((o) => (
                  <div key={o.id} className="nh-card bg-white p-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="font-serif text-xl font-semibold text-forest">{o.orderNumber}</p>
                      <p className="text-xs text-muted">{formatDate(o.createdAt)} • {o.items.length} item(s) • {o.paymentMethod}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusBadgeClass(o.orderStatus)}`}>
                        {orderStatusLabel(o.orderStatus)}
                      </span>
                      <span className="font-semibold text-forest">{formatINR(o.totalAmount)}</span>
                      <button type="button" onClick={() => setSelectedOrder(o)} className="nh-btn-secondary py-1.5 px-3.5 text-xs">
                        Details
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "addresses" && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                {addresses.map((a) => (
                  <div key={a.id} className="nh-card bg-white p-5 flex flex-col justify-between gap-3">
                    <div className="text-xs leading-relaxed">
                      <p className="font-semibold text-forest">{a.label} {a.isDefault && <span className="ml-1 text-[10px] text-gold-dark">(Default)</span>}</p>
                      <p className="text-charcoal mt-1">{a.recipientName} • {a.phone}</p>
                      <p className="text-muted">{a.line1}{a.line2 ? `, ${a.line2}` : ""}, {a.city}, {a.state} - {a.postalCode}</p>
                    </div>
                    <button type="button" onClick={() => handleDeleteAddress(a.id)} className="inline-flex items-center gap-1 text-xs text-red-600 self-start">
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                ))}
              </div>
              <form onSubmit={handleAddAddress} className="nh-card bg-white p-6 space-y-4">
                <h3 className="font-serif text-2xl font-medium text-forest">Add New Address</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input placeholder="Label (Home / Office)" required value={addrForm.label} onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })} className="nh-input" />
                  <input placeholder="Recipient Name" required value={addrForm.recipientName} onChange={(e) => setAddrForm({ ...addrForm, recipientName: e.target.value })} className="nh-input" />
                  <input placeholder="Phone" required value={addrForm.phone} onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })} className="nh-input" />
                  <input placeholder="Postal Code" required value={addrForm.postalCode} onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })} className="nh-input" />
                  <input placeholder="Address Line 1" required value={addrForm.line1} onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })} className="nh-input sm:col-span-2" />
                  <input placeholder="City" required value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} className="nh-input" />
                  <input placeholder="State" required value={addrForm.state} onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })} className="nh-input" />
                </div>
                <label className="flex items-center gap-2 text-xs text-charcoal">
                  <input type="checkbox" checked={addrForm.isDefault} onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })} className="accent-forest" />
                  Set as default address
                </label>
                <button type="submit" className="nh-btn-primary">Save Address</button>
              </form>
            </div>
          )}

          {tab === "wishlist" && (
            wishlist.length === 0 ? (
              <div className="nh-card bg-white p-12 text-center text-sm text-muted">
                Your wishlist is empty. Click the heart icon on any product to save it.
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {wishlist.map((p, i) => (
                  <ProductCard key={p.id} product={p} index={i} />
                ))}
              </div>
            )
          )}

          {tab === "password" && (
            <form onSubmit={handleChangePassword} className="nh-card bg-white p-6 sm:p-8 space-y-4 max-w-md">
              <h2 className="font-serif text-2xl font-medium text-forest">Change Password</h2>
              <div>
                <label className="nh-label">Current Password</label>
                <input type="password" required value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} className="nh-input" />
              </div>
              <div>
                <label className="nh-label">New Password (min 8 chars)</label>
                <input type="password" required minLength={8} value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} className="nh-input" />
              </div>
              <button type="submit" className="nh-btn-primary">Update Password</button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
