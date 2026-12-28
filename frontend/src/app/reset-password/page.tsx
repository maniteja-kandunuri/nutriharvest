"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/components/providers";

function ResetForm() {
  const params = useSearchParams();
  const { toast } = useApp();
  const [token, setToken] = useState(params.get("token") || "");
  const [newPassword, setNewPassword] = useState("");
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/auth/reset-password", {
        method: "POST",
        skipAuth: true,
        body: JSON.stringify({ token, newPassword }),
      });
      setDone(true);
      toast("Password reset successfully.");
    } catch (err) {
      toast((err as Error).message || "Reset failed.", "error");
    }
  };

  return (
    <div className="w-full max-w-md nh-card bg-white p-8 sm:p-10">
      <h1 className="font-serif text-3xl font-medium text-forest">Set a New Password</h1>
      {done ? (
        <div className="mt-6 space-y-4">
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800">
            Your password has been updated.
          </div>
          <Link href="/login" className="nh-btn-primary w-full">Sign In</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="nh-label">Reset Token</label>
            <input required value={token} onChange={(e) => setToken(e.target.value)} className="nh-input" />
          </div>
          <div>
            <label className="nh-label">New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="nh-input"
            />
          </div>
          <button type="submit" className="nh-btn-primary w-full">Reset Password</button>
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="nh-container py-20 flex justify-center">
      <Suspense fallback={<p className="text-sm text-muted">Loading...</p>}>
        <ResetForm />
      </Suspense>
    </div>
  );
}
