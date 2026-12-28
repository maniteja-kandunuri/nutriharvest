"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, ArrowRight, Tag } from "lucide-react";
import { useApp } from "@/components/providers";
import { formatINR } from "@/lib/utils";
import { apiFetch } from "@/lib/api";

export default function CartPage() {
  const { cart, updateCartItem, removeCartItem, refreshCart, toast } = useApp();
  const [couponInput, setCouponInput] = useState("");

  const applyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cart || !couponInput.trim()) return;
    try {
      const res = await apiFetch<{ valid: boolean; message: string }>("/coupons/validate", {
        method: "POST",
        body: JSON.stringify({ code: couponInput.trim(), subtotal: cart.subtotal }),
      });
      if (res.valid) {
        await refreshCart(couponInput.trim());
        toast(res.message);
      } else {
        toast(res.message, "error");
      }
    } catch (err) {
      toast((err as Error).message || "Could not validate coupon.", "error");
    }
  };

  return (
    <div className="nh-container py-12 lg:py-16">
      <h1 className="font-serif text-4xl sm:text-5xl font-medium text-forest mb-10">
        Shopping Basket
      </h1>

      {!cart || cart.items.length === 0 ? (
        <div className="nh-card bg-white p-16 text-center max-w-2xl mx-auto">
          <ShoppingBag className="mx-auto h-10 w-10 text-forest/40" />
          <p className="mt-4 font-serif text-2xl font-medium text-forest">Your basket is empty</p>
          <p className="mt-2 text-sm text-muted">
            Browse our catalogue to add published products to your basket.
          </p>
          <Link href="/shop" className="nh-btn-primary mt-6">
            Browse Catalogue
          </Link>
        </div>
      ) : (
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-4">
            {cart.items.map((item) => (
              <div
                key={item.id}
                className="nh-card bg-white p-4 sm:p-5 flex flex-col sm:flex-row gap-5 items-start sm:items-center"
              >
                <img
                  src={item.imageUrl || "/images/cat-dried-vegetables.jpg"}
                  alt={item.productName}
                  className="h-24 w-24 rounded-2xl border border-forest/10 bg-white object-contain p-1.5"
                />
                <div className="flex-1">
                  <Link
                    href={`/products/${item.productSlug}`}
                    className="font-serif text-xl font-semibold text-forest hover:underline"
                  >
                    {item.productName}
                  </Link>
                  <p className="text-xs text-muted mt-0.5">
                    Pack: {item.packSizeLabel} • SKU: {item.sku}
                  </p>
                  <p className="text-xs font-medium text-forest mt-1.5">
                    {formatINR(item.unitPrice)} each
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="inline-flex items-center rounded-full border border-forest/20 bg-cream-50">
                    <button
                      type="button"
                      onClick={() =>
                        item.quantity > 1
                          ? updateCartItem(item.id, item.quantity - 1)
                          : removeCartItem(item.id)
                      }
                      className="p-2 text-forest hover:bg-cream-200 rounded-l-full"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="px-3 text-xs font-semibold text-forest">{item.quantity}</span>
                    <button
                      type="button"
                      disabled={item.quantity >= item.availableStock}
                      onClick={() => updateCartItem(item.id, item.quantity + 1)}
                      className="p-2 text-forest hover:bg-cream-200 rounded-r-full disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="w-24 text-right font-semibold text-forest">
                    {formatINR(item.lineTotal)}
                  </p>
                  <button
                    type="button"
                    onClick={() => removeCartItem(item.id)}
                    className="p-2 text-muted hover:text-red-600"
                    aria-label="Remove item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4 space-y-5">
            <div className="nh-card bg-white p-6 space-y-4">
              <h2 className="font-serif text-2xl font-medium text-forest">Order Summary</h2>
              <form onSubmit={applyCoupon} className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="h-3.5 w-3.5 text-muted absolute left-3 top-3" />
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon code"
                    className="nh-input pl-9 py-2 text-xs"
                  />
                </div>
                <button type="submit" className="nh-btn-secondary py-2 px-4 text-xs">
                  Apply
                </button>
              </form>

              <div className="space-y-2 border-t border-forest/10 pt-4 text-sm">
                <div className="flex justify-between text-muted">
                  <span>Subtotal</span>
                  <span className="text-charcoal">{formatINR(cart.subtotal)}</span>
                </div>
                {cart.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount ({cart.appliedCoupon})</span>
                    <span>-{formatINR(cart.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-muted">
                  <span>Tax (computed server-side)</span>
                  <span className="text-charcoal">{formatINR(cart.taxAmount)}</span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>Shipping</span>
                  <span className="text-charcoal">
                    {cart.shippingAmount === 0 ? "Complimentary" : formatINR(cart.shippingAmount)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-forest/10 pt-3 text-base font-semibold text-forest">
                  <span>Total</span>
                  <span>{formatINR(cart.totalAmount)}</span>
                </div>
              </div>

              <Link href="/checkout" className="nh-btn-primary w-full py-3.5">
                Proceed to Checkout <ArrowRight className="h-4 w-4" />
              </Link>
              <p className="text-[11px] text-center text-muted">
                All prices, availability, and taxes are verified on our server at checkout.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
