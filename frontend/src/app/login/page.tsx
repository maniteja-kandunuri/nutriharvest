"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/brand/Logo";
import { useApp } from "@/components/providers";

export default function LoginPage() {
  const router = useRouter();
  const { login, toast } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email, password);
      if (user.roles.includes("ROLE_ADMIN")) {
        router.push("/admin");
      } else {
        router.push("/account");
      }
    } catch (err) {
      toast((err as Error).message || "Invalid credentials.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="nh-container py-16 lg:py-24 flex justify-center">
      <div className="w-full max-w-md nh-card bg-white p-8 sm:p-10 shadow-lift">
        <div className="flex flex-col items-center text-center mb-8">
          <BrandLogo />
          <h1 className="mt-6 font-serif text-3xl font-medium text-forest">Welcome back</h1>
          <p className="mt-1.5 text-sm text-muted">
            Sign in to view orders, track shipments, and manage your account.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="nh-label">Email Address</label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="nh-input"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="password" className="nh-label mb-0">Password</label>
              <Link href="/forgot-password" className="text-xs text-forest hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="nh-input"
            />
          </div>
          <button type="submit" disabled={loading} className="nh-btn-primary w-full mt-2 py-3.5">
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-muted">
          New to NutriHarvest?{" "}
          <Link href="/register" className="font-semibold text-forest hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
