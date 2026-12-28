"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Boxes,
  Building2,
  FolderTree,
  LayoutDashboard,
  MessageSquareQuote,
  Package,
  Settings,
  ShieldAlert,
  ShoppingCart,
  Tag,
  Users,
  ArrowLeft,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { BrandLogo } from "@/components/brand/Logo";
import { useApp } from "@/components/providers";
import { apiFetch } from "@/lib/api";
import type { CategoryDto, DashboardStatsDto } from "@/lib/types";
import { formatDate, formatINR, orderStatusLabel, statusBadgeClass } from "@/lib/utils";
import { AdminProductsTab } from "@/components/admin/AdminProductsTab";
import { AdminOrdersTab } from "@/components/admin/AdminOrdersTab";
import {
  AdminCouponsAndReviewsTab,
  AdminCustomersTab,
  AdminInventoryTab,
  AdminWholesaleTab,
} from "@/components/admin/AdminOperationsTabs";

type AdminTab =
  | "overview"
  | "products"
  | "orders"
  | "inventory"
  | "customers"
  | "wholesale"
  | "categories"
  | "coupons"
  | "reviews"
  | "settings";

export default function AdminDashboardPage() {
  const { user, isAdmin, authLoading } = useApp();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [stats, setStats] = useState<DashboardStatsDto | null>(null);
  const [categories, setCategories] = useState<CategoryDto[]>([]);

  useEffect(() => {
    if (!isAdmin) return;
    apiFetch<DashboardStatsDto>("/admin/dashboard").then(setStats).catch(() => {});
    apiFetch<CategoryDto[]>("/admin/categories").then(setCategories).catch(() => {});
  }, [isAdmin, tab]);

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-cream-50 text-sm text-muted">Verifying permissions...</div>;
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream-50 p-6">
        <div className="nh-card bg-white p-10 max-w-md w-full text-center space-y-4">
          <ShieldAlert className="mx-auto h-11 w-11 text-amber-700" />
          <h1 className="font-serif text-3xl text-forest">Admin Access Required</h1>
          <p className="text-sm text-muted">
            This portal is restricted to accounts with the <code className="font-mono text-forest">ROLE_ADMIN</code> permission,
            enforced strictly on every backend API endpoint.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link href="/login" className="nh-btn-primary text-xs">Admin Sign In</Link>
            <Link href="/" className="nh-btn-secondary text-xs">Storefront</Link>
          </div>
        </div>
      </div>
    );
  }

  const menu: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "products", label: "Products", icon: Package },
    { id: "orders", label: "Orders", icon: ShoppingCart },
    { id: "inventory", label: "Inventory", icon: Boxes },
    { id: "customers", label: "Customers", icon: Users },
    { id: "wholesale", label: "Wholesale", icon: Building2 },
    { id: "categories", label: "Categories", icon: FolderTree },
    { id: "coupons", label: "Coupons", icon: Tag },
    { id: "reviews", label: "Reviews", icon: MessageSquareQuote },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-cream-50 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 bg-forest text-cream p-5 flex flex-col gap-6">
        <div className="flex items-center justify-between lg:block">
          <Link href="/"><BrandLogo light /></Link>
          <span className="mt-2 inline-block rounded-full bg-gold/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-gold-soft">
            Admin Console
          </span>
        </div>

        <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
          {menu.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                  tab === item.id ? "bg-gold text-forest-900" : "text-cream/80 hover:bg-forest-700"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" /> {item.label}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto hidden lg:block border-t border-cream/15 pt-4 text-xs text-cream/70 space-y-2">
          <p className="truncate font-medium text-cream">{user.fullName}</p>
          <p className="truncate text-[11px]">{user.email}</p>
          <Link href="/" className="inline-flex items-center gap-1.5 text-gold-soft hover:underline pt-1">
            <ArrowLeft className="h-3.5 w-3.5" /> Return to Storefront
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 lg:p-10 space-y-8 overflow-x-hidden">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-forest/10 pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-dark">
              NutriHarvest Management
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-forest capitalize">
              {tab}
            </h1>
          </div>
          <Link href="/" className="nh-btn-secondary py-2 px-4 text-xs lg:hidden">
            Storefront
          </Link>
        </header>

        {tab === "overview" && stats && (
          <div className="space-y-8">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: "Total Revenue", value: formatINR(stats.totalRevenue), sub: "Verified paid orders" },
                { label: "Total Orders", value: stats.totalOrders, sub: `${stats.pendingOrders} pending • ${stats.processingOrders} active` },
                { label: "Products", value: stats.totalProducts, sub: `${stats.publishedProducts} published • ${stats.draftProducts} draft` },
                { label: "Customers", value: stats.totalCustomers, sub: `${stats.lowStockProducts} low-stock • ${stats.openWholesaleEnquiries} new B2B` },
              ].map((card) => (
                <div key={card.label} className="nh-card bg-white p-6">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{card.label}</p>
                  <p className="mt-2 font-serif text-3xl font-semibold text-forest">{card.value}</p>
                  <p className="mt-1 text-xs text-muted">{card.sub}</p>
                </div>
              ))}
            </div>

            <div className="nh-card bg-white p-6">
              <h2 className="font-serif text-2xl font-medium text-forest mb-5">14-Day Paid Revenue</h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats.salesSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E3D7BC" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#5A635E" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#5A635E" }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="revenue" stroke="#173F32" strokeWidth={2} fill="#D8E6DF" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="nh-card bg-white p-6">
              <h2 className="font-serif text-2xl font-medium text-forest mb-4">Recent Orders</h2>
              {stats.recentOrders.length === 0 ? (
                <p className="text-sm text-muted">No orders placed yet.</p>
              ) : (
                <div className="divide-y divide-forest/10 text-xs">
                  {stats.recentOrders.map((o) => (
                    <div key={o.id} className="py-3 flex flex-wrap justify-between items-center gap-3">
                      <div>
                        <p className="font-semibold text-forest">{o.orderNumber} — {o.customerName}</p>
                        <p className="text-muted">{formatDate(o.createdAt)}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusBadgeClass(o.orderStatus)}`}>
                          {orderStatusLabel(o.orderStatus)}
                        </span>
                        <span className="font-semibold text-forest">{formatINR(o.totalAmount)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "products" && <AdminProductsTab categories={categories} />}
        {tab === "orders" && <AdminOrdersTab />}
        {tab === "inventory" && <AdminInventoryTab />}
        {tab === "customers" && <AdminCustomersTab />}
        {tab === "wholesale" && <AdminWholesaleTab />}
        {tab === "categories" && <AdminCouponsAndReviewsTab mode="categories" />}
        {tab === "coupons" && <AdminCouponsAndReviewsTab mode="coupons" />}
        {tab === "reviews" && <AdminCouponsAndReviewsTab mode="reviews" />}
        {tab === "settings" && <AdminCouponsAndReviewsTab mode="settings" />}
      </main>
    </div>
  );
}
