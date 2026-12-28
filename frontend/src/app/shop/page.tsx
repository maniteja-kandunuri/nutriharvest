"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { PageResponse, ProductSummaryDto } from "@/lib/types";
import { useApp } from "@/components/providers";
import { ProductCard } from "@/components/store/ProductCard";

function ShopContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { storefront } = useApp();

  const [q, setQ] = useState(params.get("q") || "");
  const [category, setCategory] = useState(params.get("category") || "");
  const [sort, setSort] = useState(params.get("sort") || "popular");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [showProposed, setShowProposed] = useState(true);
  const [page, setPage] = useState(0);

  const [data, setData] = useState<PageResponse<ProductSummaryDto> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setQ(params.get("q") || "");
    setCategory(params.get("category") || "");
  }, [params]);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set("q", q.trim());
      if (category) sp.set("category", category);
      if (minPrice) sp.set("minPrice", minPrice);
      if (maxPrice) sp.set("maxPrice", maxPrice);
      if (inStockOnly) sp.set("inStock", "true");
      if (showProposed) sp.set("includeDraftPreview", "true");
      sp.set("sort", sort);
      sp.set("page", String(page));
      sp.set("size", "12");
      const res = await apiFetch<PageResponse<ProductSummaryDto>>(`/products?${sp.toString()}`, {
        skipAuth: true,
      });
      setData(res);
    } catch {
      setData({ content: [], page: 0, size: 12, totalElements: 0, totalPages: 0 });
    } finally {
      setLoading(false);
    }
  }, [q, category, minPrice, maxPrice, inStockOnly, showProposed, sort, page]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const categories = storefront?.categories || [];

  const clearFilters = () => {
    setQ("");
    setCategory("");
    setMinPrice("");
    setMaxPrice("");
    setInStockOnly(false);
    setSort("popular");
    setPage(0);
    router.push("/shop");
  };

  return (
    <div className="nh-container py-12 lg:py-16">
      <div className="border-b border-forest/10 pb-8 mb-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
            Product Catalogue
          </p>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-medium text-forest">
            {category
              ? categories.find((c) => c.slug === category)?.name || "Selected Category"
              : "All NutriHarvest Products"}
          </h1>
          <p className="mt-2 text-sm text-muted max-w-xl">
            Browse dehydrated vegetable powders, flakes, fruit powders, dried fruits, dried
            vegetables, oil-free snacks, and dry fruits.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(0);
            loadProducts();
          }}
          className="flex w-full max-w-md items-center rounded-full border border-forest/15 bg-white p-1.5 pl-4 shadow-sm"
        >
          <Search className="h-4 w-4 text-muted shrink-0" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(0);
            }}
            placeholder="Search products..."
            className="w-full bg-transparent px-3 text-sm outline-none"
          />
          {q && (
            <button
              type="button"
              onClick={() => setQ("")}
              className="p-1.5 text-muted hover:text-forest"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button type="submit" className="nh-btn-primary py-2 px-5 text-xs">
            Search
          </button>
        </form>
      </div>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Sidebar Filters */}
        <aside className="lg:col-span-3 space-y-6">
          <div className="nh-card p-5 space-y-6 bg-white sticky top-28">
            <div className="flex items-center justify-between">
              <h2 className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-forest">
                <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
              </h2>
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs text-muted underline hover:text-forest"
              >
                Reset
              </button>
            </div>

            <div>
              <p className="nh-label">Category</p>
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setCategory("");
                    setPage(0);
                  }}
                  className={`rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                    !category ? "bg-forest text-cream font-medium" : "text-charcoal hover:bg-cream-100"
                  }`}
                >
                  All Categories
                </button>
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setCategory(c.slug);
                      setPage(0);
                    }}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                      category === c.slug
                        ? "bg-forest text-cream font-medium"
                        : "text-charcoal hover:bg-cream-100"
                    }`}
                  >
                    <span className="truncate">{c.name}</span>
                    <span className="opacity-65 ml-2">{c.productCount}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="nh-label">Price Range (INR)</p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min="0"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => {
                    setMinPrice(e.target.value);
                    setPage(0);
                  }}
                  className="nh-input py-2 text-xs"
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => {
                    setMaxPrice(e.target.value);
                    setPage(0);
                  }}
                  className="nh-input py-2 text-xs"
                />
              </div>
            </div>

            <div className="space-y-2.5 border-t border-forest/10 pt-4 text-xs text-charcoal">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => {
                    setInStockOnly(e.target.checked);
                    setPage(0);
                  }}
                  className="rounded border-forest/30 accent-forest"
                />
                In-stock & purchasable only
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showProposed}
                  onChange={(e) => {
                    setShowProposed(e.target.checked);
                    setPage(0);
                  }}
                  className="rounded border-forest/30 accent-forest"
                />
                Include upcoming proposed SKUs
              </label>
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-muted">
              Showing <strong className="text-forest">{data?.content.length || 0}</strong> of{" "}
              <strong className="text-forest">{data?.totalElements || 0}</strong> product(s)
            </p>
            <div className="flex items-center gap-2">
              <label htmlFor="sort" className="text-xs text-muted">
                Sort by:
              </label>
              <select
                id="sort"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(0);
                }}
                className="nh-input w-auto py-1.5 text-xs"
              >
                <option value="popular">Popularity</option>
                <option value="newest">Newest</option>
                <option value="name">Name (A–Z)</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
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
          ) : !data || data.content.length === 0 ? (
            <div className="nh-card bg-white p-14 text-center">
              <p className="font-serif text-2xl font-medium text-forest">No matching products found</p>
              <p className="mt-2 text-sm text-muted">
                Try clearing filters or enable &ldquo;Include upcoming proposed SKUs&rdquo; to preview
                our planned range awaiting admin pricing and launch.
              </p>
              <button type="button" onClick={clearFilters} className="nh-btn-secondary mt-6 text-xs">
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {data.content.map((p, i) => (
                  <ProductCard key={p.id} product={p} index={i} />
                ))}
              </div>

              {data.totalPages > 1 && (
                <div className="mt-12 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={page === 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    className="nh-btn-secondary py-2 px-4 text-xs"
                  >
                    Previous
                  </button>
                  <span className="px-4 text-xs text-muted">
                    Page <strong className="text-forest">{page + 1}</strong> of {data.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page + 1 >= data.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="nh-btn-secondary py-2 px-4 text-xs"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="nh-container py-20 text-center text-sm text-muted">Loading catalogue...</div>}>
      <ShopContent />
    </Suspense>
  );
}
