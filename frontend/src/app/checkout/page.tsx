"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { motion } from "framer-motion";
import { CheckCircle2, CreditCard, Lock, ShieldCheck, Truck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { AddressDto, OrderDto } from "@/lib/types";
import { useApp } from "@/components/providers";
import { formatINR } from "@/lib/utils";

interface CheckoutRes {
  order: OrderDto;
  razorpayRequired: boolean;
  razorpayConfigured: boolean;
  razorpayKeyId: string;
  razorpayOrderId: string | null;
  amountInPaise: number;
  currency: string;
}

declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => { open: () => void };
  }
}

export default function CheckoutPage() {
  const { user, authLoading, cart, refreshCart, storefront, toast } = useApp();
  const [addresses, setAddresses] = useState<AddressDto[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("NEW");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [shippingMethod, setShippingMethod] = useState<"STANDARD" | "EXPRESS">("STANDARD");
  const [paymentMethod, setPaymentMethod] = useState<"RAZORPAY" | "COD">("COD");
  const [couponCode, setCouponCode] = useState("");
  const [notes, setNotes] = useState("");
  const [newAddress, setNewAddress] = useState({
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
    isDefault: true,
  });

  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderDto | null>(null);
  const [gatewayNote, setGatewayNote] = useState<string | null>(null);

  const codEnabled = storefront?.settings?.cod_enabled !== "false";

  useEffect(() => {
    if (!user) return;
    setCustomerName(user.fullName || "");
    setCustomerEmail(user.email || "");
    setCustomerPhone(user.mobileNumber || "");
    setNewAddress((prev) => ({
      ...prev,
      recipientName: prev.recipientName || user.fullName || "",
      phone: prev.phone || user.mobileNumber || "",
    }));
    apiFetch<AddressDto[]>("/customer/addresses")
      .then((list) => {
        setAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) setSelectedAddressId(def.id);
      })
      .catch(() => {});
  }, [user]);

  if (authLoading) {
    return <div className="nh-container py-20 text-center text-sm text-muted">Loading checkout...</div>;
  }

  if (!user) {
    return (
      <div className="nh-container py-24 text-center max-w-lg mx-auto">
        <Lock className="mx-auto h-10 w-10 text-forest/60" />
        <h1 className="mt-4 font-serif text-4xl text-forest">Sign in to checkout</h1>
        <p className="mt-2 text-sm text-muted">
          Sign in or create an account so your order, invoice, and tracking stay securely linked to
          your profile.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/login" className="nh-btn-primary">Sign In</Link>
          <Link href="/register" className="nh-btn-secondary">Create Account</Link>
        </div>
      </div>
    );
  }

  if (confirmedOrder) {
    return (
      <div className="nh-container py-20 max-w-2xl mx-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="nh-card bg-white p-10 text-center space-y-4 shadow-lift"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="font-serif text-4xl font-medium text-forest">Order Placed</h1>
          <p className="text-sm text-muted">
            Order reference <strong className="text-forest">{confirmedOrder.orderNumber}</strong>{" "}
            has been recorded for <strong>{formatINR(confirmedOrder.totalAmount)}</strong>.
          </p>
          {gatewayNote && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 leading-relaxed text-left">
              {gatewayNote}
            </div>
          )}
          <div className="flex flex-wrap justify-center gap-3 pt-4">
            <Link
              href={`/track-order?order=${encodeURIComponent(confirmedOrder.orderNumber)}`}
              className="nh-btn-primary"
            >
              Track Order
            </Link>
            <Link href="/account" className="nh-btn-secondary">
              View in Dashboard
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cart || cart.items.length === 0) {
      toast("Your basket is empty.", "error");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        addressId: selectedAddressId !== "NEW" ? selectedAddressId : null,
        shippingAddress: selectedAddressId === "NEW" ? newAddress : null,
        customerName,
        customerEmail,
        customerPhone,
        shippingMethod,
        paymentMethod,
        couponCode: couponCode.trim() || null,
        notes: notes.trim() || null,
      };
      const res = await apiFetch<CheckoutRes>("/checkout", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (res.razorpayRequired) {
        if (res.razorpayConfigured && res.razorpayOrderId && window.Razorpay) {
          const rzp = new window.Razorpay({
            key: res.razorpayKeyId,
            amount: res.amountInPaise,
            currency: res.currency,
            name: "NutriHarvest",
            description: `Order ${res.order.orderNumber}`,
            order_id: res.razorpayOrderId,
            prefill: { name: customerName, email: customerEmail, contact: customerPhone },
            theme: { color: "#173F32" },
            handler: async (paymentResp: Record<string, string>) => {
              try {
                const verified = await apiFetch<OrderDto>("/payments/razorpay/verify", {
                  method: "POST",
                  body: JSON.stringify({
                    orderId: res.order.id,
                    razorpayOrderId: paymentResp.razorpay_order_id,
                    razorpayPaymentId: paymentResp.razorpay_payment_id,
                    razorpaySignature: paymentResp.razorpay_signature,
                  }),
                });
                setConfirmedOrder(verified);
                await refreshCart();
                toast("Payment verified and order confirmed!");
              } catch (err) {
                toast((err as Error).message || "Payment verification failed.", "error");
              }
            },
            modal: {
              ondismiss: () => {
                apiFetch("/payments/razorpay/failure", {
                  method: "POST",
                  body: JSON.stringify({ orderId: res.order.id, reason: "Checkout dismissed" }),
                }).catch(() => {});
                toast("Payment window closed before completion.", "error");
              },
            },
          });
          rzp.open();
        } else {
          setGatewayNote(
            "Razorpay live keys are not yet configured in the environment (RAZORPAY_ENABLED=false). Your order has been saved with payment status PENDING. Once Razorpay credentials are configured, online payments will complete directly via Razorpay Checkout."
          );
          setConfirmedOrder(res.order);
          await refreshCart();
        }
      } else {
        setConfirmedOrder(res.order);
        await refreshCart();
        toast("Order placed successfully!");
      }
    } catch (err) {
      toast((err as Error).message || "Checkout failed.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="nh-container py-12 lg:py-16">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      <h1 className="font-serif text-4xl sm:text-5xl font-medium text-forest mb-10">Checkout</h1>

      <form onSubmit={handleCheckout} className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          {/* Customer Info */}
          <div className="nh-card bg-white p-6 space-y-4">
            <h2 className="font-serif text-2xl font-medium text-forest">1. Customer Details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="nh-label">Full Name</label>
                <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="nh-input" />
              </div>
              <div>
                <label className="nh-label">Mobile Number</label>
                <input required value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className="nh-input" />
              </div>
              <div className="sm:col-span-2">
                <label className="nh-label">Email Address</label>
                <input type="email" required value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} className="nh-input" />
              </div>
            </div>
          </div>

          {/* Delivery Address */}
          <div className="nh-card bg-white p-6 space-y-4">
            <h2 className="font-serif text-2xl font-medium text-forest">2. Delivery Address</h2>
            {addresses.length > 0 && (
              <div className="space-y-2.5">
                {addresses.map((a) => (
                  <label
                    key={a.id}
                    className={`flex items-start gap-3 rounded-2xl border p-4 cursor-pointer transition-colors ${
                      selectedAddressId === a.id
                        ? "border-forest bg-forest-50/60"
                        : "border-forest/15 hover:bg-cream-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="addr"
                      checked={selectedAddressId === a.id}
                      onChange={() => setSelectedAddressId(a.id)}
                      className="mt-1 accent-forest"
                    />
                    <div className="text-xs leading-relaxed">
                      <p className="font-semibold text-forest">{a.label} — {a.recipientName}</p>
                      <p className="text-muted">
                        {a.line1}{a.line2 ? `, ${a.line2}` : ""}, {a.city}, {a.state} - {a.postalCode}
                      </p>
                      <p className="text-muted">{a.phone}</p>
                    </div>
                  </label>
                ))}
                <label className="flex items-center gap-2 text-xs font-medium text-forest cursor-pointer pt-1">
                  <input
                    type="radio"
                    name="addr"
                    checked={selectedAddressId === "NEW"}
                    onChange={() => setSelectedAddressId("NEW")}
                    className="accent-forest"
                  />
                  Deliver to a new address
                </label>
              </div>
            )}

            {selectedAddressId === "NEW" && (
              <div className="grid gap-3 sm:grid-cols-2 pt-2">
                <div>
                  <label className="nh-label">Recipient Name</label>
                  <input required value={newAddress.recipientName} onChange={(e) => setNewAddress({ ...newAddress, recipientName: e.target.value })} className="nh-input" />
                </div>
                <div>
                  <label className="nh-label">Phone</label>
                  <input required value={newAddress.phone} onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })} className="nh-input" />
                </div>
                <div className="sm:col-span-2">
                  <label className="nh-label">Address Line 1</label>
                  <input required value={newAddress.line1} onChange={(e) => setNewAddress({ ...newAddress, line1: e.target.value })} className="nh-input" />
                </div>
                <div className="sm:col-span-2">
                  <label className="nh-label">Address Line 2 / Landmark</label>
                  <input value={newAddress.line2} onChange={(e) => setNewAddress({ ...newAddress, line2: e.target.value })} className="nh-input" />
                </div>
                <div>
                  <label className="nh-label">City</label>
                  <input required value={newAddress.city} onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })} className="nh-input" />
                </div>
                <div>
                  <label className="nh-label">State</label>
                  <input required value={newAddress.state} onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })} className="nh-input" />
                </div>
                <div>
                  <label className="nh-label">PIN / Postal Code</label>
                  <input required value={newAddress.postalCode} onChange={(e) => setNewAddress({ ...newAddress, postalCode: e.target.value })} className="nh-input" />
                </div>
                <div>
                  <label className="nh-label">Country</label>
                  <input required value={newAddress.country} onChange={(e) => setNewAddress({ ...newAddress, country: e.target.value })} className="nh-input" />
                </div>
              </div>
            )}
          </div>

          {/* Shipping & Payment */}
          <div className="nh-card bg-white p-6 space-y-5">
            <div>
              <h2 className="font-serif text-2xl font-medium text-forest mb-3">3. Shipping Method</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className={`flex items-center gap-3 rounded-2xl border p-4 cursor-pointer ${shippingMethod === "STANDARD" ? "border-forest bg-forest-50/50" : "border-forest/15"}`}>
                  <input type="radio" checked={shippingMethod === "STANDARD"} onChange={() => setShippingMethod("STANDARD")} className="accent-forest" />
                  <div className="text-xs">
                    <p className="font-semibold text-forest flex items-center gap-1.5"><Truck className="h-3.5 w-3.5" /> Standard Delivery</p>
                    <p className="text-muted">Rate verified server-side</p>
                  </div>
                </label>
                <label className={`flex items-center gap-3 rounded-2xl border p-4 cursor-pointer ${shippingMethod === "EXPRESS" ? "border-forest bg-forest-50/50" : "border-forest/15"}`}>
                  <input type="radio" checked={shippingMethod === "EXPRESS"} onChange={() => setShippingMethod("EXPRESS")} className="accent-forest" />
                  <div className="text-xs">
                    <p className="font-semibold text-forest">Express Delivery</p>
                    <p className="text-muted">₹{storefront?.settings?.express_shipping_fee || "140"}</p>
                  </div>
                </label>
              </div>
            </div>

            <div>
              <h2 className="font-serif text-2xl font-medium text-forest mb-3">4. Payment Method</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className={`flex items-center gap-3 rounded-2xl border p-4 cursor-pointer ${paymentMethod === "RAZORPAY" ? "border-forest bg-forest-50/50" : "border-forest/15"}`}>
                  <input type="radio" checked={paymentMethod === "RAZORPAY"} onChange={() => setPaymentMethod("RAZORPAY")} className="accent-forest" />
                  <div className="text-xs">
                    <p className="font-semibold text-forest flex items-center gap-1.5"><CreditCard className="h-3.5 w-3.5" /> Razorpay Online</p>
                    <p className="text-muted">UPI, Cards, Net Banking, Wallets</p>
                  </div>
                </label>
                {codEnabled && (
                  <label className={`flex items-center gap-3 rounded-2xl border p-4 cursor-pointer ${paymentMethod === "COD" ? "border-forest bg-forest-50/50" : "border-forest/15"}`}>
                    <input type="radio" checked={paymentMethod === "COD"} onChange={() => setPaymentMethod("COD")} className="accent-forest" />
                    <div className="text-xs">
                      <p className="font-semibold text-forest">Cash on Delivery</p>
                      <p className="text-muted">Pay when delivered</p>
                    </div>
                  </label>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="nh-label">Coupon Code (Optional)</label>
                <input value={couponCode} onChange={(e) => setCouponCode(e.target.value)} className="nh-input" placeholder="ENTER CODE" />
              </div>
              <div>
                <label className="nh-label">Order Notes (Optional)</label>
                <input value={notes} onChange={(e) => setNotes(e.target.value)} className="nh-input" placeholder="Delivery instructions" />
              </div>
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-5">
          <div className="nh-card bg-white p-6 space-y-5 sticky top-28">
            <h2 className="font-serif text-2xl font-medium text-forest">Order Summary</h2>
            {!cart || cart.items.length === 0 ? (
              <p className="text-sm text-muted">
                Your basket is empty. <Link href="/shop" className="text-forest underline">Shop now</Link>
              </p>
            ) : (
              <>
                <ul className="divide-y divide-forest/10 max-h-72 overflow-y-auto pr-1">
                  {cart.items.map((item) => (
                    <li key={item.id} className="py-3 flex justify-between gap-3 text-sm">
                      <div>
                        <p className="font-medium text-forest">{item.productName}</p>
                        <p className="text-xs text-muted">{item.packSizeLabel} × {item.quantity}</p>
                      </div>
                      <span className="font-medium text-charcoal">{formatINR(item.lineTotal)}</span>
                    </li>
                  ))}
                </ul>
                <div className="space-y-2 border-t border-forest/10 pt-4 text-sm">
                  <div className="flex justify-between text-muted">
                    <span>Subtotal</span>
                    <span>{formatINR(cart.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-muted">
                    <span>Estimated Tax</span>
                    <span>{formatINR(cart.taxAmount)}</span>
                  </div>
                  <div className="flex justify-between text-muted">
                    <span>Shipping</span>
                    <span>
                      {shippingMethod === "EXPRESS"
                        ? formatINR(storefront?.settings?.express_shipping_fee || 140)
                        : cart.shippingAmount === 0
                        ? "Complimentary"
                        : formatINR(cart.shippingAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-forest/10 pt-3 text-base font-semibold text-forest">
                    <span>Estimated Total</span>
                    <span>{formatINR(cart.totalAmount)}</span>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="nh-btn-primary w-full py-3.5"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {submitting ? "Placing Order..." : paymentMethod === "RAZORPAY" ? "Place Order & Pay" : "Place Order (COD)"}
                </button>
              </>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
