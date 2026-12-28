"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  ArrowLeft,
  MessageCircle,
  Package,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { ProductDetailDto, ProductSummaryDto, ReviewDto } from "@/lib/types";
import { useApp } from "@/components/providers";
import { ProductCard } from "@/components/store/ProductCard";
import { buildWhatsAppUrl, cn, formatDate, formatINR } from "@/lib/utils";

export default function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const searchParams = useSearchParams();
  const router = useRouter();
  const isPreview = searchParams.get("preview") === "true";

  const { user, addToCart, wishlistIds, toggleWishlist, storefront, toast } = useApp();

  const [product, setProduct] = useState<ProductDetailDto | null>(null);
  const [related, setRelated] = useState<ProductSummaryDto[]>([]);
  const [reviews, setReviews] = useState<ReviewDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [openAccordion, setOpenAccordion] = useState<string>("ingredients");

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      try {
        const p = await apiFetch<ProductDetailDto>(
          `/products/${slug}${isPreview ? "?preview=true" : ""}`,
          { skipAuth: true }
        );
        if (!mounted) return;
        setProduct(p);
        const def = p.variants.find((v) => v.inStock) || p.variants[0];
        setSelectedVariantId(def?.id || "");
        const [rel, rev] = await Promise.all([
          apiFetch<ProductSummaryDto[]>(`/products/${p.id}/related`, { skipAuth: true }).catch(() => []),
          apiFetch<ReviewDto[]>(`/products/${p.id}/reviews`, { skipAuth: true }).catch(() => []),
        ]);
        if (!mounted) return;
        setRelated(rel);
        setReviews(rev);
      } catch {
        setProduct(null);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [slug, isPreview]);

  if (loading) {
    return (
      <div className="nh-container py-16">
        <div className="grid gap-12 lg:grid-cols-2">
          <div className="aspect-square rounded-3xl skeleton-shimmer" />
          <div className="space-y-4">
            <div className="h-4 w-32 rounded skeleton-shimmer" />
            <div className="h-12 w-3/4 rounded skeleton-shimmer" />
            <div className="h-24 w-full rounded skeleton-shimmer" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="nh-container py-24 text-center">
        <h1 className="font-serif text-4xl text-forest">Product Not Found</h1>
        <p className="mt-3 text-sm text-muted">
          This product may currently be in draft review or archived.
        </p>
        <Link href="/shop" className="nh-btn-primary mt-6">
          Return to Shop
        </Link>
      </div>
    );
  }

  const activeVariant = product.variants.find((v) => v.id === selectedVariantId);
  const images =
    product.images.length > 0
      ? product.images
      : [{ id: "fallback", imageUrl: "/images/cat-dried-vegetables.jpg", storageProvider: "LOCAL", primary: true, displayOrder: 0 }];
  const isDraft = product.status === "DRAFT";
  const isWished = wishlistIds.has(product.id);
  const waUrl = buildWhatsAppUrl(
    storefront?.settings?.whatsapp_number,
    `Hello NutriHarvest, I would like to enquire about ${product.name}.`
  );

  const techSections = [
    { key: "ingredients", label: "Ingredients", value: product.ingredients },
    { key: "usage", label: "Usage Instructions", value: product.usageInstructions },
    { key: "storage", label: "Storage Instructions", value: product.storageInstructions },
    { key: "shelf", label: "Shelf Life", value: product.shelfLife },
    { key: "nutrition", label: "Nutritional Information", value: product.nutritionalInfo },
    { key: "allergens", label: "Allergen Information", value: product.allergenInfo },
    { key: "packaging", label: "Packaging Information", value: product.packagingInfo },
  ].filter((sec) => product.technicalInfoApproved && sec.value);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast("Please sign in to submit a review.", "error");
      return;
    }
    setSubmittingReview(true);
    try {
      await apiFetch(`/customer/products/${product.id}/reviews`, {
        method: "POST",
        body: JSON.stringify({
          rating: reviewRating,
          title: reviewTitle.trim(),
          comment: reviewComment.trim(),
        }),
      });
      toast("Thank you! Your review has been submitted for moderation.");
      setReviewTitle("");
      setReviewComment("");
    } catch (err) {
      toast((err as Error).message || "Could not submit review.", "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  // JSON-LD structured data (without fabricated offers/ratings)
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.shortDescription || product.description || undefined,
    image: images.map((i) => i.imageUrl),
    brand: { "@type": "Brand", name: "NutriHarvest" },
    ...(activeVariant?.effectivePrice
      ? {
          offers: {
            "@type": "Offer",
            priceCurrency: "INR",
            price: activeVariant.effectivePrice,
            availability: activeVariant.inStock
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
          },
        }
      : {}),
  };

  return (
    <div className="nh-container py-10 lg:py-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Link
        href="/shop"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-forest mb-8"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Catalogue
      </Link>

      <div className="grid gap-12 lg:grid-cols-12">
        {/* Image Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="group relative aspect-square overflow-hidden rounded-3xl border border-forest/10 bg-white p-8 shadow-card">
            <AnimatePresence mode="wait">
              <motion.img
                key={images[activeImage]?.id}
                src={images[activeImage]?.imageUrl}
                alt={images[activeImage]?.altText || product.name}
                initial={{ opacity: 0.4, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0.4 }}
                transition={{ duration: 0.3 }}
                className="h-full w-full object-contain transition-transform duration-700 group-hover:scale-110"
              />
            </AnimatePresence>
            {isDraft && (
              <span className="absolute left-5 top-5 rounded-full border border-forest/15 bg-cream px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-forest">
                Proposed Draft SKU
              </span>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {images.map((img, i) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImage(i)}
                  className={cn(
                    "h-20 w-20 shrink-0 overflow-hidden rounded-2xl border bg-white p-1.5 transition-all",
                    activeImage === i ? "border-forest ring-2 ring-forest/15" : "border-forest/10 opacity-75 hover:opacity-100"
                  )}
                >
                  <img src={img.imageUrl} alt="" className="h-full w-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="lg:col-span-6 flex flex-col">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-dark">
            {product.categoryName || "NutriHarvest"}
          </p>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-medium text-forest">
            {product.name}
          </h1>

          {product.reviewCount > 0 && (
            <div className="mt-3 flex items-center gap-2 text-xs text-muted">
              <div className="flex gap-0.5">
                {Array.from({ length: Math.round(product.averageRating) }).map((_, i) => (
                  <Star key={i} className="h-3.5 w-3.5 fill-gold text-gold" />
                ))}
              </div>
              <span>
                {product.averageRating} ({product.reviewCount} review{product.reviewCount > 1 ? "s" : ""})
              </span>
            </div>
          )}

          <p className="mt-5 text-sm leading-relaxed text-muted">
            {product.description || product.shortDescription || "Product details are awaiting final approval."}
          </p>

          {isDraft ? (
            <div className="mt-7 rounded-2xl border border-gold/40 bg-cream-100 p-5 space-y-2">
              <p className="text-sm font-semibold text-forest flex items-center gap-2">
                <Package className="h-4 w-4 text-gold-dark" /> Awaiting Final Pricing & Technical Approval
              </p>
              <p className="text-xs leading-relaxed text-muted">
                This item is a proposed NutriHarvest product SKU. Retail pricing, pack sizes,
                ingredients, nutrition facts, and shelf life are kept unconfirmed until finalised by
                the administrator. You may submit a bulk enquiry below.
              </p>
            </div>
          ) : (
            <>
              <div className="mt-6 flex items-baseline gap-3">
                <span className="text-3xl font-semibold text-forest">
                  {formatINR(activeVariant?.effectivePrice)}
                </span>
                {activeVariant?.discountPrice != null && activeVariant.price != null && (
                  <span className="text-base text-muted line-through">
                    {formatINR(activeVariant.price)}
                  </span>
                )}
              </div>

              {activeVariant && (
                <p className="mt-1.5 text-xs font-medium">
                  {activeVariant.inStock ? (
                    <span className="text-emerald-700">
                      In stock ({activeVariant.quantityAvailable} available)
                    </span>
                  ) : (
                    <span className="text-red-600">Currently out of stock</span>
                  )}
                </p>
              )}

              {/* Pack Size Selector */}
              {product.variants.length > 0 && (
                <div className="mt-7">
                  <p className="nh-label">Select Pack Size</p>
                  <div className="flex flex-wrap gap-2.5">
                    {product.variants.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          setSelectedVariantId(v.id);
                          setQuantity(1);
                        }}
                        className={cn(
                          "rounded-2xl border px-4 py-2.5 text-xs font-medium transition-all",
                          selectedVariantId === v.id
                            ? "border-forest bg-forest text-cream shadow-sm"
                            : "border-forest/20 bg-white text-forest hover:border-forest"
                        )}
                      >
                        <span className="block font-semibold">{v.packSizeLabel}</span>
                        <span className={cn("text-[11px]", selectedVariantId === v.id ? "text-cream/80" : "text-muted")}>
                          {formatINR(v.effectivePrice)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quantity & CTA */}
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center rounded-full border border-forest/20 bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-forest hover:bg-cream-100"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-semibold text-forest">{quantity}</span>
                  <button
                    type="button"
                    disabled={!activeVariant || quantity >= activeVariant.quantityAvailable}
                    onClick={() => setQuantity((q) => q + 1)}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-forest hover:bg-cream-100 disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!activeVariant?.inStock}
                  onClick={() => activeVariant && addToCart(activeVariant.id, quantity)}
                  className="nh-btn-primary flex-1 py-3.5"
                >
                  <ShoppingBag className="h-4 w-4" /> Add to Basket
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  aria-label="Save to wishlist"
                  className="flex h-12 w-12 items-center justify-center rounded-full border border-forest/20 bg-white text-forest hover:bg-cream-100"
                >
                  <Heart className={cn("h-5 w-5", isWished && "fill-forest text-forest")} />
                </button>
              </div>

              {activeVariant?.inStock && (
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await addToCart(activeVariant.id, quantity);
                    if (ok) router.push("/checkout");
                  }}
                  className="nh-btn-gold mt-3 w-full py-3.5"
                >
                  Buy Now
                </button>
              )}
            </>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href={`/wholesale?product=${encodeURIComponent(product.name)}`}
              className="nh-btn-secondary text-xs py-2.5"
            >
              Bulk / Wholesale Enquiry
            </Link>
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="nh-btn-secondary text-xs py-2.5"
              >
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Enquiry
              </a>
            )}
          </div>

          {/* Expandable Approved Technical Info */}
          <div className="mt-9 border-t border-forest/10 divide-y divide-forest/10">
            {techSections.length > 0 ? (
              techSections.map((sec) => (
                <div key={sec.key}>
                  <button
                    type="button"
                    onClick={() => setOpenAccordion(openAccordion === sec.key ? "" : sec.key)}
                    className="flex w-full items-center justify-between py-4 text-left text-sm font-semibold text-forest"
                  >
                    <span>{sec.label}</span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 transition-transform",
                        openAccordion === sec.key && "rotate-180"
                      )}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {openAccordion === sec.key && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <p className="pb-4 text-sm leading-relaxed text-muted whitespace-pre-line">
                          {sec.value}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))
            ) : (
              <div className="py-5 text-xs text-muted">
                Ingredients, nutritional information, allergen details, storage instructions, and
                shelf life are hidden on public pages until approved by the NutriHarvest team.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className="mt-20 border-t border-forest/10 pt-14 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-5">
          <h2 className="font-serif text-3xl font-medium text-forest">Customer Reviews</h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-muted">No approved reviews for this product yet.</p>
          ) : (
            reviews.map((r) => (
              <div key={r.id} className="nh-card bg-white p-5">
                <div className="flex items-center justify-between">
                  <div className="flex gap-1">
                    {Array.from({ length: r.rating }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-gold text-gold" />
                    ))}
                  </div>
                  <span className="text-[11px] text-muted">{formatDate(r.createdAt)}</span>
                </div>
                {r.title && <p className="mt-2 font-serif text-lg font-semibold text-forest">{r.title}</p>}
                <p className="mt-1 text-sm text-muted leading-relaxed">{r.comment}</p>
                <p className="mt-3 text-xs font-medium text-forest">
                  {r.authorName}
                  {r.verifiedPurchase && (
                    <span className="ml-2 text-emerald-700">• Verified Purchase</span>
                  )}
                </p>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleReviewSubmit} className="lg:col-span-5 nh-card bg-white p-6 space-y-4 h-fit">
          <h3 className="font-serif text-2xl font-medium text-forest">Write a Review</h3>
          <p className="text-xs text-muted">
            Reviews are moderated before appearing publicly.
          </p>
          <div>
            <label className="nh-label">Rating</label>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  className="p-1"
                  aria-label={`${star} stars`}
                >
                  <Star
                    className={cn(
                      "h-6 w-6",
                      star <= reviewRating ? "fill-gold text-gold" : "text-forest/20"
                    )}
                  />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="nh-label">Title</label>
            <input
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              placeholder="Summary of your experience"
              className="nh-input"
            />
          </div>
          <div>
            <label className="nh-label">Your Review</label>
            <textarea
              required
              rows={4}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share how you used this product..."
              className="nh-input"
            />
          </div>
          <button type="submit" disabled={submittingReview} className="nh-btn-primary w-full">
            {submittingReview ? "Submitting..." : "Submit Review"}
          </button>
        </form>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="font-serif text-3xl font-medium text-forest mb-8">Related Products</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
