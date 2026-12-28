"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Leaf,
  Package,
  ShieldCheck,
  Sparkles,
  Sun,
  Star,
  Truck,
  Building2,
  MessageCircle,
} from "lucide-react";
import { useApp } from "@/components/providers";
import { apiFetch } from "@/lib/api";
import type { PageResponse, ProductSummaryDto } from "@/lib/types";
import { ProductCard } from "@/components/store/ProductCard";
import { FromNatureToNutrition } from "@/components/home/FromNatureToNutrition";
import { Reveal, MaskedImageReveal } from "@/components/motion/Reveal";
import { buildWhatsAppUrl } from "@/lib/utils";

export default function HomePage() {
  const { storefront, toast } = useApp();
  const [products, setProducts] = useState<ProductSummaryDto[]>([]);
  const [isDraftMode, setIsDraftMode] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [subscribing, setSubscribing] = useState(false);

  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroImgY = useTransform(scrollYProgress, [0, 1], ["0%", "12%"]);
  const heroImgScale = useTransform(scrollYProgress, [0, 1], [1, 1.06]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const pub = await apiFetch<PageResponse<ProductSummaryDto>>(
          "/products?sort=popular&size=8",
          { skipAuth: true }
        );
        if (!active) return;
        if (pub.totalElements > 0) {
          setProducts(pub.content);
          setIsDraftMode(false);
        } else {
          // Honest preview of proposed draft SKUs until admin approves & prices them
          const drafts = await apiFetch<PageResponse<ProductSummaryDto>>(
            "/products?includeDraftPreview=true&sort=popular&size=8",
            { skipAuth: true }
          );
          if (!active) return;
          setProducts(drafts.content);
          setIsDraftMode(true);
        }
      } catch {
        // leave empty gracefully
      } finally {
        if (active) setLoadingProducts(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const banner = storefront?.banners?.[0];
  const categories = storefront?.categories || [];
  const reviews = storefront?.recentReviews || [];
  const settings = storefront?.settings || {};
  const waUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    "Hello NutriHarvest, I would like to enquire about retail or wholesale supply."
  );

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    try {
      await apiFetch("/newsletter/subscribe", {
        method: "POST",
        skipAuth: true,
        body: JSON.stringify({ email: newsletterEmail.trim() }),
      });
      toast("Thank you for subscribing to NutriHarvest.");
      setNewsletterEmail("");
    } catch (err) {
      toast((err as Error).message || "Subscription failed.", "error");
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div className="overflow-x-clip">
      {/* 1. Asymmetrical Editorial Hero */}
      <section
        ref={heroRef}
        className="relative overflow-hidden bg-cream-100 border-b border-forest/[0.08]"
      >
        <div className="pointer-events-none absolute -left-24 top-20 h-72 w-72 rounded-full bg-gold/10 blur-3xl" />
        <div className="pointer-events-none absolute right-0 top-0 h-96 w-96 rounded-full bg-forest/[0.04] blur-3xl" />

        <div className="nh-container relative grid items-center gap-12 py-14 lg:grid-cols-12 lg:gap-10 lg:py-20">
          <div className="lg:col-span-6 space-y-6">
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark"
            >
              <Leaf className="h-3.5 w-3.5" /> Solar-Dried & Dehydrated Foods
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="font-serif text-[3.1rem] sm:text-[4.2rem] lg:text-[4.8rem] font-medium leading-[1.03] tracking-[-0.02em] text-forest"
            >
              {banner?.title || "Nature preserved. Goodness delivered."}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.16 }}
              className="max-w-xl text-base sm:text-lg leading-relaxed text-forest/85 font-medium"
            >
              {banner?.subtitle ||
                "Discover a convenient world of dehydrated fruits, vegetables, powders, flakes and delicious snacks."}
            </motion.p>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.24 }}
              className="max-w-lg text-sm leading-relaxed text-muted"
            >
              {banner?.supportingText ||
                "Explore thoughtfully processed food products for everyday cooking, snacking and food manufacturing."}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.32 }}
              className="flex flex-wrap items-center gap-3 pt-2"
            >
              <Link href="/shop" className="nh-btn-primary px-7 py-3.5">
                Shop Products <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#categories" className="nh-btn-secondary px-6 py-3.5">
                Explore Categories
              </a>
              <Link
                href="/wholesale"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-forest underline decoration-gold underline-offset-4 transition-colors hover:text-gold-dark"
              >
                Wholesale Enquiry <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.45 }}
              className="grid grid-cols-3 gap-4 border-t border-forest/10 pt-6 max-w-md"
            >
              <div>
                <p className="font-serif text-2xl font-semibold text-forest">7</p>
                <p className="text-[11px] uppercase tracking-wider text-muted">Categories</p>
              </div>
              <div>
                <p className="font-serif text-2xl font-semibold text-forest">28</p>
                <p className="text-[11px] uppercase tracking-wider text-muted">Planned SKUs</p>
              </div>
              <div>
                <p className="font-serif text-2xl font-semibold text-forest">D2C & B2B</p>
                <p className="text-[11px] uppercase tracking-wider text-muted">Supply Ready</p>
              </div>
            </motion.div>
          </div>

          <div className="lg:col-span-6 relative">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              className="relative overflow-hidden rounded-[2rem] border border-forest/10 bg-white shadow-lift aspect-[4/3]"
            >
              <motion.img
                style={{ y: heroImgY, scale: heroImgScale }}
                src={banner?.imageUrl || "/images/hero-editorial.jpg"}
                alt="Curated bowls of NutriHarvest dehydrated beetroot powder, dried mango, carrot slices, okra, vegetable flakes, and dry fruits"
                className="h-full w-full object-cover"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.5 }}
              className="hidden sm:flex absolute -bottom-5 -left-6 items-center gap-3.5 rounded-2xl border border-forest/10 bg-white/95 px-5 py-3.5 shadow-lift backdrop-blur-md"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cream-200 text-forest">
                <Sun className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-forest">Thoughtfully Dehydrated</p>
                <p className="text-[11px] text-muted">Everyday pantry & bulk formats</p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Shop by Category */}
      <section id="categories" className="nh-container py-20 lg:py-24">
        <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
              Explore Our Range
            </p>
            <h2 className="mt-2 font-serif text-4xl sm:text-5xl font-medium text-forest">
              Shop by Category
            </h2>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:text-gold-dark transition-colors"
          >
            View full catalogue <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat, idx) => (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.5, delay: Math.min(idx * 0.05, 0.3) }}
              className={idx === 0 ? "sm:col-span-2 lg:col-span-2" : ""}
            >
              <Link
                href={`/shop?category=${cat.slug}`}
                className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-forest/[0.08] bg-white shadow-card transition-all duration-500 hover:border-forest/20 hover:shadow-lift"
              >
                <div
                  className={`relative overflow-hidden bg-white p-5 ${
                    idx === 0 ? "aspect-[16/9]" : "aspect-square"
                  }`}
                >
                  <img
                    src={cat.imageUrl || "/images/cat-dried-vegetables.jpg"}
                    alt={cat.name}
                    loading="lazy"
                    className="h-full w-full object-contain transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
                <div className="mt-auto flex items-center justify-between gap-3 border-t border-forest/[0.06] bg-cream-50/70 px-5 py-4">
                  <div>
                    <p className="font-serif text-xl font-semibold text-forest">{cat.name}</p>
                    <p className="text-xs text-muted mt-0.5 line-clamp-1">
                      {cat.productCount} proposed product(s)
                    </p>
                  </div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-forest/15 bg-white text-forest transition-all group-hover:bg-forest group-hover:text-cream">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 3. Bestselling Products / Proposed Catalogue Preview */}
      <section className="bg-cream-100/70 border-y border-forest/[0.07] py-20 lg:py-24">
        <div className="nh-container">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
                {isDraftMode ? "Proposed Catalogue Preview" : "Customer Favourites"}
              </p>
              <h2 className="mt-2 font-serif text-4xl sm:text-5xl font-medium text-forest">
                {isDraftMode ? "Signature Upcoming Range" : "Bestselling Products"}
              </h2>
            </div>
            <Link href="/shop" className="nh-btn-secondary text-xs py-2.5">
              Browse All Products <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Reveal>

          {isDraftMode && (
            <div className="mb-8 rounded-2xl border border-gold/40 bg-white/90 px-5 py-3.5 text-xs sm:text-sm text-forest-700 leading-relaxed">
              <span className="font-semibold text-forest">Transparency note:</span> Products shown
              below are proposed draft SKUs awaiting final pricing, nutritional specs, and admin
              approval. No prices or claims are fabricated; click any item to preview or submit a
              wholesale enquiry.
            </div>
          )}

          {loadingProducts ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="overflow-hidden rounded-2xl border border-forest/10 bg-white">
                  <div className="aspect-square skeleton-shimmer" />
                  <div className="p-5 space-y-2">
                    <div className="h-3 w-20 rounded skeleton-shimmer" />
                    <div className="h-5 w-3/4 rounded skeleton-shimmer" />
                    <div className="h-4 w-1/2 rounded skeleton-shimmer" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product, i) => (
                <ProductCard key={product.id} product={product} index={i} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. Featured Studio Collections */}
      <section className="nh-container py-20 lg:py-24">
        <div className="grid gap-8 lg:grid-cols-3">
          {[
            {
              title: "Culinary Powders",
              copy: "Beetroot, carrot, spinach, tomato, onion, and garlic powders designed for effortless kitchen use.",
              image: "/images/prod-beetroot.jpg",
              href: "/shop?category=dehydrated-vegetable-powders",
            },
            {
              title: "Crisp Dried Vegetables",
              copy: "Thoughtfully dried okra, carrot slices, beetroot chips, and mixed vegetable cuts.",
              image: "/images/prod-okra.jpg",
              href: "/shop?category=dried-vegetables",
            },
            {
              title: "Everyday Carrot Cuts",
              copy: "Natural dehydrated carrot slices crafted for easy storage, soups, gravies, and formulations.",
              image: "/images/prod-carrot.jpg",
              href: "/shop?category=dried-vegetables",
            },
          ].map((col, idx) => (
            <Reveal key={col.title} delay={idx * 0.08}>
              <Link
                href={col.href}
                className="group block overflow-hidden rounded-3xl border border-forest/[0.08] bg-white shadow-card transition-all duration-500 hover:shadow-lift"
              >
                <div className="aspect-[4/3] overflow-hidden bg-white p-6">
                  <img
                    src={col.image}
                    alt={col.title}
                    loading="lazy"
                    className="h-full w-full object-contain transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
                <div className="border-t border-forest/[0.06] bg-cream-50 p-6">
                  <h3 className="font-serif text-2xl font-semibold text-forest">{col.title}</h3>
                  <p className="mt-2 text-sm text-muted leading-relaxed">{col.copy}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-forest group-hover:text-gold-dark">
                    Explore Collection <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 5. Why Choose NutriHarvest */}
      <section className="nh-container pb-20 lg:pb-24">
        <Reveal className="max-w-2xl mb-12">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
            Brand Commitments
          </p>
          <h2 className="mt-2 font-serif text-4xl sm:text-5xl font-medium text-forest">
            Why Choose NutriHarvest?
          </h2>
        </Reveal>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Sparkles,
              title: "Everyday Convenience",
              desc: "Simple, ready-to-store powders, flakes, and slices that streamline home cooking and commercial prep.",
            },
            {
              icon: Sun,
              title: "Thoughtful Dehydration",
              desc: "Focused on gentle moisture removal to retain authentic colour and texture without unnecessary clutter.",
            },
            {
              icon: ShieldCheck,
              title: "Transparent Specifications",
              desc: "Ingredients, nutrition, storage, and certifications are published strictly once verified by our team.",
            },
            {
              icon: Package,
              title: "Flexible Pack Sizes",
              desc: "Configurable retail pouches (50 g to 1 kg) alongside custom bulk packaging for food businesses.",
            },
          ].map((item, i) => {
            const Icon = item.icon;
            return (
              <Reveal key={item.title} delay={i * 0.06} className="nh-card p-6 bg-white">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cream-200 text-forest">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 font-serif text-2xl font-semibold text-forest">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{item.desc}</p>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* 6. Solar-Drying Visual Feature */}
      <section className="nh-container pb-20 lg:pb-28">
        <div className="grid gap-10 lg:grid-cols-12 items-center">
          <MaskedImageReveal className="lg:col-span-7 overflow-hidden rounded-[2rem] border border-forest/10 shadow-lift bg-white">
            <img
              src="/images/process-solar-drying.jpg"
              alt="Clean drying trays filled with fresh sliced fruits and vegetables in natural sunlight"
              loading="lazy"
              className="aspect-[16/9] w-full object-cover"
            />
          </MaskedImageReveal>
          <Reveal className="lg:col-span-5 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
              Solar-Drying & Dehydration
            </p>
            <h2 className="font-serif text-4xl font-medium leading-tight text-forest">
              Crafted with patience, sunlight, and precision.
            </h2>
            <p className="text-sm leading-relaxed text-muted">
              Dehydration extends the everyday utility of seasonal produce while keeping kitchen
              storage effortless. Each proposed product category is designed around real culinary
              workflows—from smoothies and gravies to snacks and food manufacturing.
            </p>
            <Link href="/about" className="nh-btn-secondary">
              Read Our Brand Story <ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* 7. Distinctive Animated Timeline */}
      <FromNatureToNutrition note={settings.brand_story_note} />

      {/* 8. Retail & Wholesale Supply + Quality Info */}
      <section className="nh-container py-20 lg:py-28">
        <div className="grid gap-10 lg:grid-cols-12 items-center">
          <Reveal className="lg:col-span-5 space-y-5 order-2 lg:order-1">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
              Retail & Wholesale Supply
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl font-medium leading-tight text-forest">
              Built for home pantries and food manufacturers.
            </h2>
            <p className="text-sm leading-relaxed text-muted">
              Whether you are stocking a household kitchen or sourcing bulk dehydrated ingredients
              for restaurants, bakeries, spice blends, or packaged foods, NutriHarvest supports both
              retail orders and custom bulk quotations.
            </p>
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="rounded-2xl border border-forest/10 bg-white p-4">
                <Truck className="h-5 w-5 text-forest" />
                <p className="mt-2 font-serif text-lg font-semibold text-forest">Retail Packs</p>
                <p className="text-xs text-muted mt-1">50 g, 100 g, 250 g, 500 g, 1 kg formats</p>
              </div>
              <div className="rounded-2xl border border-forest/10 bg-white p-4">
                <Building2 className="h-5 w-5 text-forest" />
                <p className="mt-2 font-serif text-lg font-semibold text-forest">Bulk Supply</p>
                <p className="text-xs text-muted mt-1">Tailored packaging & direct quotations</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/wholesale" className="nh-btn-primary">
                Request Bulk Quotation <ArrowRight className="h-4 w-4" />
              </Link>
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nh-btn-secondary"
                >
                  <MessageCircle className="h-4 w-4" /> WhatsApp Enquiry
                </a>
              )}
            </div>
          </Reveal>

          <MaskedImageReveal className="lg:col-span-7 order-1 lg:order-2 overflow-hidden rounded-[2rem] border border-forest/10 shadow-lift bg-white">
            <img
              src="/images/wholesale-editorial.jpg"
              alt="Glass apothecary jars and unbleached kraft pouches with dehydrated powders and dry fruits"
              loading="lazy"
              className="aspect-[4/3] w-full object-cover"
            />
          </MaskedImageReveal>
        </div>
      </section>

      {/* 9. Customer Reviews */}
      <section className="bg-cream-100/70 border-y border-forest/[0.07] py-20">
        <div className="nh-container">
          <Reveal className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
              Community Feedback
            </p>
            <h2 className="mt-2 font-serif text-4xl font-medium text-forest">
              Customer Reviews
            </h2>
          </Reveal>

          {reviews.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-3">
              {reviews.map((r) => (
                <div key={r.id} className="nh-card p-6 bg-white flex flex-col">
                  <div className="flex gap-1 text-gold-dark">
                    {Array.from({ length: r.rating }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-gold text-gold" />
                    ))}
                  </div>
                  {r.title && (
                    <h3 className="mt-3 font-serif text-xl font-semibold text-forest">{r.title}</h3>
                  )}
                  <p className="mt-2 text-sm text-muted leading-relaxed flex-1">{r.comment}</p>
                  <div className="mt-4 border-t border-forest/10 pt-3 text-xs text-forest">
                    <span className="font-semibold">{r.authorName}</span>
                    {r.verifiedPurchase && (
                      <span className="ml-2 text-emerald-700">• Verified Purchase</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mx-auto max-w-2xl rounded-3xl border border-forest/10 bg-white p-10 text-center shadow-card">
              <Star className="mx-auto h-7 w-7 text-gold" />
              <p className="mt-4 font-serif text-2xl font-medium text-forest">
                Authentic reviews appear here as customers share them
              </p>
              <p className="mt-2 text-sm text-muted leading-relaxed">
                NutriHarvest never displays fabricated testimonials. Once orders are fulfilled and
                verified customers submit feedback, approved reviews will automatically appear here.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 10. Bulk Enquiry CTA & Newsletter */}
      <section className="nh-container py-20 lg:py-24">
        <Reveal className="grid gap-8 lg:grid-cols-2">
          <div className="rounded-3xl bg-forest p-8 sm:p-10 text-cream flex flex-col justify-between shadow-lift">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-soft">
                Trade & Manufacturing
              </p>
              <h2 className="mt-3 font-serif text-3xl sm:text-4xl font-medium">
                Looking for bulk quantities or custom packaging?
              </h2>
              <p className="mt-3 text-sm text-cream/75 leading-relaxed">
                Share your product interest, quantity requirements, and delivery location to receive
                a tailored quotation directly from our team.
              </p>
            </div>
            <div className="mt-8">
              <Link href="/wholesale" className="nh-btn-gold">
                Submit Wholesale Enquiry <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="rounded-3xl border border-forest/10 bg-cream-100 p-8 sm:p-10 flex flex-col justify-between shadow-card">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
                Newsletter
              </p>
              <h2 className="mt-3 font-serif text-3xl sm:text-4xl font-medium text-forest">
                Be first to know when new batches launch.
              </h2>
              <p className="mt-3 text-sm text-muted leading-relaxed">
                Receive updates as proposed products move from preparation into live availability,
                along with seasonal pantry notes.
              </p>
            </div>
            <form onSubmit={handleNewsletter} className="mt-8 flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="you@example.com"
                className="nh-input flex-1 rounded-full px-5"
              />
              <button type="submit" disabled={subscribing} className="nh-btn-primary shrink-0">
                {subscribing ? "Joining..." : "Subscribe"}
              </button>
            </form>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
