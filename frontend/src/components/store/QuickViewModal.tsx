"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { X, ShoppingBag, ArrowRight } from "lucide-react";
import { useApp } from "@/components/providers";
import { cn, formatINR } from "@/lib/utils";

export function QuickViewModal() {
  const { quickViewProduct, setQuickViewProduct, addToCart } = useApp();
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");

  useEffect(() => {
    if (quickViewProduct) {
      const def =
        quickViewProduct.variants.find((v) => v.inStock) || quickViewProduct.variants[0];
      setSelectedVariantId(def?.id || "");
    }
  }, [quickViewProduct]);

  const variant = quickViewProduct?.variants.find((v) => v.id === selectedVariantId);
  const isDraft = quickViewProduct?.status === "DRAFT";

  return (
    <AnimatePresence>
      {quickViewProduct && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setQuickViewProduct(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-forest-900/55 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.24 }}
            onClick={(e) => e.stopPropagation()}
            className="relative grid w-full max-w-3xl overflow-hidden rounded-3xl border border-forest/10 bg-cream-50 shadow-lift md:grid-cols-2"
          >
            <button
              type="button"
              onClick={() => setQuickViewProduct(null)}
              aria-label="Close quick view"
              className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-forest shadow-sm hover:bg-cream"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center justify-center bg-white p-8">
              <img
                src={quickViewProduct.primaryImageUrl || "/images/cat-dried-vegetables.jpg"}
                alt={quickViewProduct.name}
                className="aspect-square w-full max-w-[300px] object-contain"
              />
            </div>

            <div className="flex flex-col p-7">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-dark">
                {quickViewProduct.categoryName || "NutriHarvest"}
              </p>
              <h2 className="mt-1.5 font-serif text-3xl font-semibold text-forest">
                {quickViewProduct.name}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {quickViewProduct.shortDescription || "Specifications to be confirmed."}
              </p>

              {isDraft ? (
                <div className="mt-5 rounded-2xl border border-forest/10 bg-cream-100 p-4 text-xs text-forest-700 leading-relaxed">
                  This SKU is part of our proposed catalogue and is awaiting final pricing and
                  product approval before retail purchase opens.
                </div>
              ) : (
                <>
                  <div className="mt-5">
                    <span className="text-2xl font-semibold text-forest">
                      {formatINR(variant?.effectivePrice ?? quickViewProduct.minPrice)}
                    </span>
                    {variant?.discountPrice != null && variant.price != null && (
                      <span className="ml-2 text-sm text-muted line-through">
                        {formatINR(variant.price)}
                      </span>
                    )}
                  </div>

                  {quickViewProduct.variants.length > 0 && (
                    <div className="mt-5">
                      <p className="nh-label">Pack Size</p>
                      <div className="flex flex-wrap gap-2">
                        {quickViewProduct.variants.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => setSelectedVariantId(v.id)}
                            className={cn(
                              "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all",
                              selectedVariantId === v.id
                                ? "border-forest bg-forest text-cream"
                                : "border-forest/20 bg-white text-forest hover:border-forest"
                            )}
                          >
                            {v.packSizeLabel}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              <div className="mt-auto pt-6 flex flex-col gap-2.5">
                {quickViewProduct.purchasable && variant?.inStock ? (
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await addToCart(variant.id, 1);
                      if (ok) setQuickViewProduct(null);
                    }}
                    className="nh-btn-primary w-full"
                  >
                    <ShoppingBag className="h-4 w-4" /> Add to Basket
                  </button>
                ) : (
                  <Link
                    href={`/wholesale?product=${encodeURIComponent(quickViewProduct.name)}`}
                    onClick={() => setQuickViewProduct(null)}
                    className="nh-btn-primary w-full"
                  >
                    Request Bulk Enquiry
                  </Link>
                )}
                <Link
                  href={`/products/${quickViewProduct.slug}${isDraft ? "?preview=true" : ""}`}
                  onClick={() => setQuickViewProduct(null)}
                  className="nh-btn-secondary w-full"
                >
                  View Full Details <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
