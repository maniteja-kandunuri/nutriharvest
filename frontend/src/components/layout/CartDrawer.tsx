"use client";

import React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, ShoppingBag, Trash2, X, ArrowRight } from "lucide-react";
import { useApp } from "@/components/providers";
import { formatINR } from "@/lib/utils";

export function CartDrawer() {
  const { cart, cartOpen, setCartOpen, updateCartItem, removeCartItem, storefront } = useApp();
  const freeThreshold = Number(storefront?.settings?.free_shipping_threshold || 999);
  const subtotal = cart?.subtotal || 0;
  const remaining = Math.max(0, freeThreshold - subtotal);
  const progress = Math.min(100, freeThreshold > 0 ? (subtotal / freeThreshold) * 100 : 100);

  return (
    <AnimatePresence>
      {cartOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-forest-900/50 backdrop-blur-sm"
          onClick={() => setCartOpen(false)}
        >
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="ml-auto flex h-full w-full max-w-md flex-col bg-cream-50 shadow-lift"
            aria-label="Shopping basket"
          >
            <div className="flex items-center justify-between border-b border-forest/10 px-6 py-5 bg-white">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-forest" />
                <h2 className="font-serif text-2xl font-semibold text-forest">
                  Your Basket
                </h2>
                {cart && cart.totalItems > 0 && (
                  <span className="rounded-full bg-cream-200 px-2.5 py-0.5 text-xs font-medium text-forest">
                    {cart.totalItems}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="rounded-full p-2 text-muted hover:bg-cream-200 hover:text-forest"
                aria-label="Close basket"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {cart && cart.items.length > 0 && (
              <div className="border-b border-forest/10 bg-cream-100/70 px-6 py-3">
                <p className="text-xs text-forest">
                  {remaining > 0
                    ? `Add ${formatINR(remaining)} more for complimentary standard shipping.`
                    : "Your order qualifies for complimentary standard shipping."}
                </p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-forest/10">
                  <motion.div
                    initial={false}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.4 }}
                    className="h-full rounded-full bg-forest"
                  />
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {!cart || cart.items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center py-12">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-cream-200 text-forest/60 mb-4">
                    <ShoppingBag className="h-7 w-7" />
                  </div>
                  <p className="font-serif text-xl font-semibold text-forest">Your basket is empty</p>
                  <p className="mt-2 max-w-[260px] text-sm text-muted">
                    Explore our dehydrated vegetable powders, flakes, dried fruits, and snacks.
                  </p>
                  <Link
                    href="/shop"
                    onClick={() => setCartOpen(false)}
                    className="nh-btn-primary mt-6 text-xs"
                  >
                    Explore Catalogue
                  </Link>
                </div>
              ) : (
                <ul className="space-y-4">
                  {cart.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex gap-4 rounded-2xl border border-forest/10 bg-white p-3.5 shadow-sm"
                    >
                      <img
                        src={item.imageUrl || "/images/cat-dried-vegetables.jpg"}
                        alt={item.productName}
                        className="h-20 w-20 rounded-xl border border-forest/5 bg-white object-contain p-1"
                      />
                      <div className="flex flex-1 flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Link
                              href={`/products/${item.productSlug}`}
                              onClick={() => setCartOpen(false)}
                              className="font-serif text-base font-semibold text-forest hover:underline"
                            >
                              {item.productName}
                            </Link>
                            <p className="text-[11px] text-muted">{item.packSizeLabel}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeCartItem(item.id)}
                            aria-label={`Remove ${item.productName}`}
                            className="text-muted/70 hover:text-red-600 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-auto pt-3 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-full border border-forest/15 bg-cream-50">
                            <button
                              type="button"
                              onClick={() =>
                                item.quantity > 1
                                  ? updateCartItem(item.id, item.quantity - 1)
                                  : removeCartItem(item.id)
                              }
                              className="px-2.5 py-1 text-forest hover:bg-cream-200 rounded-l-full"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="px-2.5 text-xs font-semibold text-forest">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={item.quantity >= item.availableStock}
                              onClick={() => updateCartItem(item.id, item.quantity + 1)}
                              className="px-2.5 py-1 text-forest hover:bg-cream-200 rounded-r-full disabled:opacity-40"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <span className="text-sm font-semibold text-forest">
                            {formatINR(item.lineTotal)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {cart && cart.items.length > 0 && (
              <div className="border-t border-forest/10 bg-white px-6 py-5 space-y-3">
                <div className="space-y-1.5 text-xs text-muted">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="text-charcoal font-medium">{formatINR(cart.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Estimated Tax</span>
                    <span className="text-charcoal font-medium">{formatINR(cart.taxAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span className="text-charcoal font-medium">
                      {cart.shippingAmount === 0 ? "Complimentary" : formatINR(cart.shippingAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-forest/10 pt-2 text-sm font-semibold text-forest">
                    <span>Estimated Total</span>
                    <span>{formatINR(cart.totalAmount)}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <Link
                    href="/cart"
                    onClick={() => setCartOpen(false)}
                    className="nh-btn-secondary py-2.5 text-xs"
                  >
                    View Basket
                  </Link>
                  <Link
                    href="/checkout"
                    onClick={() => setCartOpen(false)}
                    className="nh-btn-primary py-2.5 text-xs"
                  >
                    Checkout <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
