"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Eye, Heart, ShoppingBag, ArrowUpRight, Check } from "lucide-react";
import { cn, formatINR } from "@/lib/utils";
import type { ProductSummaryDto } from "@/lib/types";
import { useApp } from "@/components/providers";

export function ProductCard({
  product,
  index = 0,
}: {
  product: ProductSummaryDto;
  index?: number;
}) {
  const { addToCart, wishlistIds, toggleWishlist, setQuickViewProduct } = useApp();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const isWished = wishlistIds.has(product.id);
  const defaultVariant = product.variants?.find((v) => v.inStock) || product.variants?.[0];
  const isDraft = product.status === "DRAFT";

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!defaultVariant || !product.purchasable) return;
    setAdding(true);
    const ok = await addToCart(defaultVariant.id, 1);
    setAdding(false);
    if (ok) {
      setAdded(true);
      setTimeout(() => setAdded(false), 1600);
    }
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.45, delay: Math.min(index * 0.05, 0.25), ease: [0.22, 1, 0.36, 1] }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-forest/[0.08] bg-white shadow-card transition-all duration-500 hover:border-forest/20 hover:shadow-lift"
    >
      <div className="relative aspect-square overflow-hidden bg-white p-4">
        <Link
          href={`/products/${product.slug}${isDraft ? "?preview=true" : ""}`}
          className="block h-full w-full"
        >
          <img
            src={product.primaryImageUrl || "/images/cat-dried-vegetables.jpg"}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-contain transition-transform duration-700 ease-out group-hover:scale-105"
          />
        </Link>

        {/* Badges */}
        <div className="pointer-events-none absolute left-3.5 top-3.5 flex flex-col gap-1.5">
          {product.bestseller && (
            <span className="rounded-full bg-forest px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-cream">
              Bestseller
            </span>
          )}
          {product.newArrival && (
            <span className="rounded-full bg-gold/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-forest-900">
              New
            </span>
          )}
          {isDraft && (
            <span className="rounded-full border border-forest/15 bg-cream/95 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-forest-700 backdrop-blur-sm">
              Upcoming SKU
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="absolute right-3 top-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleWishlist(product.id);
            }}
            aria-label={isWished ? "Remove from wishlist" : "Add to wishlist"}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-forest/10 bg-white/90 text-forest shadow-sm backdrop-blur-sm transition-all duration-200 hover:scale-105 hover:bg-cream"
          >
            <Heart
              className={cn(
                "h-4 w-4 transition-colors",
                isWished ? "fill-forest text-forest" : "text-forest/70"
              )}
            />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setQuickViewProduct(product);
            }}
            aria-label={`Quick view ${product.name}`}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-forest/10 bg-white/90 text-forest opacity-0 shadow-sm backdrop-blur-sm transition-all duration-300 hover:scale-105 hover:bg-cream group-hover:opacity-100 focus:opacity-100"
          >
            <Eye className="h-4 w-4 text-forest/75" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col border-t border-forest/[0.06] bg-cream-50/60 p-5">
        {product.categoryName && (
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-gold-dark">
            {product.categoryName}
          </p>
        )}
        <Link
          href={`/products/${product.slug}${isDraft ? "?preview=true" : ""}`}
          className="mt-1.5 font-serif text-[1.28rem] font-semibold leading-snug text-forest transition-colors group-hover:text-forest-500"
        >
          {product.name}
        </Link>
        {product.shortDescription && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted">
            {product.shortDescription}
          </p>
        )}

        <div className="mt-auto pt-4 flex items-center justify-between gap-3">
          <div>
            {product.minPrice != null ? (
              <div className="flex items-baseline gap-2">
                <span className="text-base font-semibold text-forest">
                  {formatINR(product.minPrice)}
                </span>
                {product.minDiscountPrice != null && product.minDiscountPrice > product.minPrice && (
                  <span className="text-xs text-muted line-through">
                    {formatINR(product.minDiscountPrice)}
                  </span>
                )}
              </div>
            ) : (
              <span className="text-xs font-medium text-muted">Price to be confirmed</span>
            )}
          </div>

          {product.purchasable && defaultVariant ? (
            <button
              type="button"
              disabled={adding}
              onClick={handleQuickAdd}
              className="inline-flex items-center gap-1.5 rounded-full bg-forest px-3.5 py-2 text-xs font-medium text-cream transition-all duration-300 hover:bg-forest-700 active:scale-95 disabled:opacity-60"
            >
              {added ? (
                <>
                  <Check className="h-3.5 w-3.5 text-gold" /> Added
                </>
              ) : (
                <>
                  <ShoppingBag className="h-3.5 w-3.5" /> Add
                </>
              )}
            </button>
          ) : (
            <Link
              href={`/wholesale?product=${encodeURIComponent(product.name)}`}
              className="inline-flex items-center gap-1 rounded-full border border-forest/20 bg-white px-3.5 py-1.5 text-xs font-medium text-forest transition-colors hover:border-forest hover:bg-cream"
            >
              Enquire <ArrowUpRight className="h-3 w-3" />
            </Link>
          )}
        </div>
      </div>
    </motion.article>
  );
}
