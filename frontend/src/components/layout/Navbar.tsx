"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Menu,
  Search,
  ShoppingBag,
  ShieldCheck,
  User,
  X,
  LogOut,
  Package,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/Logo";
import { useApp } from "@/components/providers";
import { cn } from "@/lib/utils";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAdmin, logout, cart, setCartOpen, storefront } = useApp();
  const [scrolled, setScrolled] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setCatOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchOpen(false);
    router.push(`/shop?q=${encodeURIComponent(searchQuery.trim())}`);
    setSearchQuery("");
  };

  if (pathname?.startsWith("/admin")) return null;

  const categories = storefront?.categories || [];
  const itemCount = cart?.totalItems || 0;

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 w-full transition-all duration-300",
          scrolled
            ? "border-b border-forest/10 bg-cream-50/90 backdrop-blur-md shadow-sm"
            : "border-b border-forest/[0.06] bg-cream-50/80 backdrop-blur-sm"
        )}
      >
        {/* Top subtle announcement bar */}
        <div className="bg-forest text-cream text-[11px] tracking-[0.08em] py-2 text-center px-4">
          <span className="font-medium text-gold-soft">Nature preserved. Goodness delivered.</span>
          <span className="hidden sm:inline mx-2 opacity-40">•</span>
          <span className="hidden sm:inline text-cream/85">
            Retail & Wholesale Dehydrated Foods — Enquire for Bulk Quotations
          </span>
        </div>

        <div className="nh-container flex h-[74px] items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-forest hover:bg-cream-200 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link href="/" className="focus:outline-none">
              <BrandLogo />
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-charcoal/85">
            <Link
              href="/shop"
              className={cn("transition-colors hover:text-forest", pathname === "/shop" && "text-forest")}
            >
              Shop
            </Link>

            <div
              className="relative"
              onMouseEnter={() => setCatOpen(true)}
              onMouseLeave={() => setCatOpen(false)}
            >
              <button
                type="button"
                className="inline-flex items-center gap-1 py-2 transition-colors hover:text-forest"
                aria-expanded={catOpen}
              >
                Categories <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", catOpen && "rotate-180")} />
              </button>
              <AnimatePresence>
                {catOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ duration: 0.18 }}
                    className="absolute left-0 top-full w-[340px] rounded-2xl border border-forest/10 bg-white p-3 shadow-lift"
                  >
                    <div className="grid gap-1">
                      {categories.map((c) => (
                        <Link
                          key={c.id}
                          href={`/shop?category=${c.slug}`}
                          className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs text-charcoal hover:bg-cream-100 hover:text-forest transition-colors"
                        >
                          <img
                            src={c.imageUrl || "/images/cat-dried-vegetables.jpg"}
                            alt=""
                            className="h-9 w-9 rounded-lg object-cover border border-forest/10 bg-white"
                          />
                          <div className="flex-1">
                            <p className="font-semibold text-forest">{c.name}</p>
                            <p className="text-[11px] text-muted">{c.productCount} proposed SKU(s)</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Link
              href="/wholesale"
              className={cn("transition-colors hover:text-forest", pathname === "/wholesale" && "text-forest")}
            >
              Wholesale
            </Link>
            <Link
              href="/track-order"
              className={cn("transition-colors hover:text-forest", pathname === "/track-order" && "text-forest")}
            >
              Track Order
            </Link>
            <Link
              href="/about"
              className={cn("transition-colors hover:text-forest", pathname === "/about" && "text-forest")}
            >
              About
            </Link>
            <Link
              href="/contact"
              className={cn("transition-colors hover:text-forest", pathname === "/contact" && "text-forest")}
            >
              Contact
            </Link>
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search products"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-forest transition-colors hover:bg-cream-200"
            >
              <Search className="h-[19px] w-[19px]" />
            </button>

            <div className="relative">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => setAccountOpen((prev) => !prev)}
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-forest/15 bg-white px-3.5 text-xs font-medium text-forest transition-colors hover:bg-cream-100"
                  >
                    <User className="h-4 w-4" />
                    <span className="hidden sm:inline max-w-[100px] truncate">
                      {user.fullName.split(" ")[0]}
                    </span>
                  </button>
                  <AnimatePresence>
                    {accountOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        transition={{ duration: 0.16 }}
                        className="absolute right-0 top-full mt-2 w-56 rounded-2xl border border-forest/10 bg-white p-2 shadow-lift"
                      >
                        <div className="border-b border-forest/10 px-3 py-2 mb-1">
                          <p className="text-xs font-semibold text-forest truncate">{user.fullName}</p>
                          <p className="text-[11px] text-muted truncate">{user.email}</p>
                        </div>
                        <Link
                          href="/account"
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-charcoal hover:bg-cream-100"
                        >
                          <Package className="h-3.5 w-3.5 text-forest" /> Customer Dashboard
                        </Link>
                        {isAdmin && (
                          <Link
                            href="/admin"
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-forest hover:bg-forest-50"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" /> Admin Dashboard
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={logout}
                          className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-red-700 hover:bg-red-50"
                        >
                          <LogOut className="h-3.5 w-3.5" /> Sign Out
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </>
              ) : (
                <Link
                  href="/login"
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-forest/15 bg-white px-4 text-xs font-medium text-forest transition-colors hover:bg-cream-100"
                >
                  <User className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Sign In</span>
                </Link>
              )}
            </div>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open shopping basket"
              className="relative inline-flex h-10 items-center gap-2 rounded-full bg-forest px-4 text-xs font-medium text-cream transition-all hover:bg-forest-700"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Basket</span>
              {itemCount > 0 && (
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-forest-900">
                  {itemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Search Overlay */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-start justify-center bg-forest-900/50 backdrop-blur-sm pt-24 px-4"
            onClick={() => setSearchOpen(false)}
          >
            <motion.form
              initial={{ opacity: 0, y: -16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSearchSubmit}
              className="w-full max-w-2xl rounded-3xl border border-forest/10 bg-cream-50 p-6 shadow-lift"
            >
              <div className="flex items-center justify-between mb-4">
                <p className="font-serif text-xl font-semibold text-forest">Search NutriHarvest</p>
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="rounded-full p-2 text-muted hover:bg-cream-200 hover:text-forest"
                  aria-label="Close search"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-forest/20 bg-white px-4 py-3 focus-within:border-forest focus-within:ring-2 focus-within:ring-forest/10">
                <Search className="h-5 w-5 text-forest/60" />
                <input
                  autoFocus
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search powders, flakes, dried fruits, okra, beetroot..."
                  className="w-full bg-transparent text-sm outline-none placeholder:text-muted/60"
                />
                <button type="submit" className="nh-btn-primary py-2 px-5 text-xs">
                  Search
                </button>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {["Beetroot Powder", "Dried Okra", "Onion Flakes", "Dried Mango", "Almonds"].map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      router.push(`/shop?q=${encodeURIComponent(term)}`);
                    }}
                    className="rounded-full border border-forest/15 bg-white px-3 py-1 text-xs text-forest hover:bg-cream-200"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-forest-900/50 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="h-full w-[300px] max-w-[85vw] bg-cream-50 p-6 shadow-lift overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-5 border-b border-forest/10">
                <BrandLogo />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full p-2 text-forest hover:bg-cream-200"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="mt-6 flex flex-col gap-3 text-base font-medium text-forest">
                <Link href="/shop" className="py-1.5">Shop All</Link>
                <Link href="/wholesale" className="py-1.5">Wholesale & Bulk</Link>
                <Link href="/track-order" className="py-1.5">Track Order</Link>
                <Link href="/about" className="py-1.5">About NutriHarvest</Link>
                <Link href="/contact" className="py-1.5">Contact</Link>
                <Link href="/account" className="py-1.5">Customer Dashboard</Link>
                {isAdmin && (
                  <Link href="/admin" className="py-1.5 text-gold-dark font-semibold">Admin Dashboard</Link>
                )}
              </nav>
              <div className="mt-8 border-t border-forest/10 pt-5">
                <p className="text-[11px] uppercase tracking-[0.12em] text-muted font-semibold mb-3">
                  Categories
                </p>
                <div className="flex flex-col gap-2">
                  {categories.map((c) => (
                    <Link
                      key={c.id}
                      href={`/shop?category=${c.slug}`}
                      className="text-sm text-charcoal/85 hover:text-forest py-1"
                    >
                      {c.name}
                    </Link>
                  ))}
                </div>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
