"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Mail, MapPin, Phone, MessageCircle } from "lucide-react";
import { BrandLogo } from "@/components/brand/Logo";
import { useApp } from "@/components/providers";
import { apiFetch } from "@/lib/api";
import { buildWhatsAppUrl } from "@/lib/utils";

export function Footer() {
  const pathname = usePathname();
  const { storefront, toast } = useApp();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (pathname?.startsWith("/admin")) return null;

  const s = storefront?.settings || {};
  const categories = storefront?.categories || [];
  const waUrl = buildWhatsAppUrl(
    s.whatsapp_number,
    "Hello NutriHarvest, I would like to enquire about your dehydrated food products."
  );

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      await apiFetch("/newsletter/subscribe", {
        method: "POST",
        skipAuth: true,
        body: JSON.stringify({ email: email.trim() }),
      });
      toast("Subscribed to NutriHarvest updates.");
      setEmail("");
    } catch (err) {
      toast((err as Error).message || "Could not subscribe.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-forest text-cream">
      <div className="nh-container py-16 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Brand */}
          <div className="lg:col-span-4 space-y-5">
            <BrandLogo light />
            <p className="max-w-sm text-sm leading-relaxed text-cream/75">
              {s.business_tagline || "Nature preserved. Goodness delivered."} Thoughtfully processed
              dehydrated fruits, vegetables, powders, flakes, snacks, and dry fruits for modern
              kitchens and food businesses.
            </p>
            <form onSubmit={handleSubscribe} className="pt-2">
              <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gold-soft block mb-2">
                Seasonal Updates & Launches
              </label>
              <div className="flex max-w-sm items-center rounded-full border border-cream/20 bg-forest-700/70 p-1 pl-4 focus-within:border-gold">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full bg-transparent text-xs text-cream placeholder:text-cream/45 outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold text-forest-900 transition-transform hover:scale-105 disabled:opacity-50"
                  aria-label="Subscribe"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>
          </div>

          {/* Categories */}
          <div className="lg:col-span-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-soft mb-4">
              Categories
            </h3>
            <ul className="space-y-2.5 text-sm text-cream/75">
              {categories.slice(0, 7).map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/shop?category=${c.slug}`}
                    className="transition-colors hover:text-gold-soft"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Links */}
          <div className="lg:col-span-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-soft mb-4">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm text-cream/75">
              <li><Link href="/shop" className="hover:text-gold-soft transition-colors">Shop Catalogue</Link></li>
              <li><Link href="/wholesale" className="hover:text-gold-soft transition-colors">Wholesale & Bulk</Link></li>
              <li><Link href="/track-order" className="hover:text-gold-soft transition-colors">Track Order</Link></li>
              <li><Link href="/about" className="hover:text-gold-soft transition-colors">About Us</Link></li>
              <li><Link href="/contact" className="hover:text-gold-soft transition-colors">Contact Us</Link></li>
              <li><Link href="/account" className="hover:text-gold-soft transition-colors">My Account</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-soft mb-4">
              Business Enquiries
            </h3>
            <div className="flex items-start gap-2.5 text-sm text-cream/75">
              <Mail className="h-4 w-4 mt-0.5 shrink-0 text-gold-soft" />
              <span>{s.business_email || "hello@nutriharvest.example"}</span>
            </div>
            <div className="flex items-start gap-2.5 text-sm text-cream/75">
              <Phone className="h-4 w-4 mt-0.5 shrink-0 text-gold-soft" />
              <span>{s.business_phone || "To be confirmed"}</span>
            </div>
            <div className="flex items-start gap-2.5 text-sm text-cream/75">
              <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-gold-soft" />
              <span>{s.business_address || "Official business address to be confirmed"}</span>
            </div>
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-2 rounded-full border border-gold/40 bg-forest-700 px-4 py-2 text-xs font-medium text-gold-soft transition-colors hover:bg-gold hover:text-forest-900"
              >
                <MessageCircle className="h-4 w-4" /> WhatsApp Enquiry
              </a>
            )}
          </div>
        </div>

        <div className="mt-14 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-cream/15 pt-7 text-xs text-cream/55">
          <p>© {new Date().getFullYear()} {s.business_name || "NutriHarvest"}. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link href="/about" className="hover:text-cream transition-colors">Quality Transparency</Link>
            <Link href="/contact" className="hover:text-cream transition-colors">Privacy & Terms</Link>
            <Link href="/admin" className="hover:text-gold-soft transition-colors">Admin Portal</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
