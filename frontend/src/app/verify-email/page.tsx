"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { apiFetch } from "@/lib/api";

function VerifyContent() {
  const params = useSearchParams();
  const token = params.get("token") || "";
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [message, setMessage] = useState("Verifying your email...");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Verification token is missing.");
      return;
    }
    apiFetch<{ message: string }>("/auth/verify-email", {
      method: "POST",
      skipAuth: true,
      body: JSON.stringify({ token }),
    })
      .then((res) => {
        setStatus("ok");
        setMessage(res.message);
      })
      .catch((err) => {
        setStatus("error");
        setMessage((err as Error).message || "Invalid or expired link.");
      });
  }, [token]);

  return (
    <div className="nh-card bg-white p-10 max-w-md w-full text-center space-y-4">
      {status === "ok" && <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />}
      {status === "error" && <AlertCircle className="mx-auto h-10 w-10 text-red-600" />}
      <h1 className="font-serif text-3xl text-forest">Email Verification</h1>
      <p className="text-sm text-muted">{message}</p>
      <Link href="/login" className="nh-btn-primary mt-2">
        Continue to Sign In
      </Link>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="nh-container py-24 flex justify-center">
      <Suspense fallback={<p className="text-sm text-muted">Verifying...</p>}>
        <VerifyContent />
      </Suspense>
    </div>
  );
}
