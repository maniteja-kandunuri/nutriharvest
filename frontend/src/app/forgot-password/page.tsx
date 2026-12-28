"use client";

import React, { useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/components/providers";

export default function ForgotPasswordPage() {
  const { toast } = useApp();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await apiFetch("/auth/forgot-password", {
        method: "POST",
        skipAuth: true,
        body: JSON.stringify({ email }),
      });
      setSent(true);
      toast("Check your email for reset instructions.");
    } catch (err) {
      toast((err as Error).message || "Request failed.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="nh-container py-20 flex justify-center">
      <div className="w-full max-w-md nh-card bg-white p-8 sm:p-10">
        <h1 className="font-serif text-3xl font-medium text-forest">Forgot Password</h1>
        <p className="mt-2 text-sm text-muted">
          Enter your registered email and we&apos;ll send a secure reset link if an account exists.
        </p>
        {sent ? (
          <div className="mt-6 rounded-2xl bg-forest-50 border border-forest/15 p-4 text-sm text-forest">
            If an account exists for <strong>{email}</strong>, password reset instructions have been sent.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="nh-label">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="nh-input"
              />
            </div>
            <button type="submit" disabled={loading} className="nh-btn-primary w-full">
              {loading ? "Sending..." : "Send Reset Link"}
            </button>
          </form>
        )}
        <Link href="/login" className="mt-6 block text-center text-xs text-forest hover:underline">
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}
