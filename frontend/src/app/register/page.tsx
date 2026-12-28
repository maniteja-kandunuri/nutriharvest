"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/brand/Logo";
import { useApp } from "@/components/providers";

export default function RegisterPage() {
  const router = useRouter();
  const { register, toast } = useApp();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    mobileNumber: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register(form);
      router.push("/account");
    } catch (err) {
      toast((err as Error).message || "Could not create account.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="nh-container py-16 lg:py-24 flex justify-center">
      <div className="w-full max-w-md nh-card bg-white p-8 sm:p-10 shadow-lift">
        <div className="flex flex-col items-center text-center mb-8">
          <BrandLogo />
          <h1 className="mt-6 font-serif text-3xl font-medium text-forest">Create your account</h1>
          <p className="mt-1.5 text-sm text-muted">
            Save addresses, manage orders, wishlist favourites, and reorder easily.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="fullName" className="nh-label">Full Name</label>
            <input
              id="fullName"
              required
              minLength={2}
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="Your full name"
              className="nh-input"
            />
          </div>
          <div>
            <label htmlFor="email" className="nh-label">Email Address</label>
            <input
              id="email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              className="nh-input"
            />
          </div>
          <div>
            <label htmlFor="mobile" className="nh-label">Mobile Number</label>
            <input
              id="mobile"
              value={form.mobileNumber}
              onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
              placeholder="+91 XXXXX XXXXX"
              className="nh-input"
            />
          </div>
          <div>
            <label htmlFor="password" className="nh-label">Password (min 8 chars)</label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Create a strong password"
              className="nh-input"
            />
          </div>
          <button type="submit" disabled={loading} className="nh-btn-primary w-full mt-2 py-3.5">
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-forest hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
