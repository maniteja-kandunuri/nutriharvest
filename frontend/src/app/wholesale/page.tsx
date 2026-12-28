"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Building2, CheckCircle2, MessageCircle, Package } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/components/providers";
import { buildWhatsAppUrl } from "@/lib/utils";
import type { WholesaleEnquiryDto } from "@/lib/types";

function WholesaleForm() {
  const params = useSearchParams();
  const { storefront, toast } = useApp();
  const [form, setForm] = useState({
    businessName: "",
    contactPerson: "",
    email: "",
    mobileNumber: "",
    productInterest: params.get("product") || "",
    requiredQuantity: "",
    preferredPackaging: "",
    deliveryLocation: "",
    additionalRequirements: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<WholesaleEnquiryDto | null>(null);

  const waUrl = buildWhatsAppUrl(
    storefront?.settings?.whatsapp_number,
    `Hello NutriHarvest, I would like a bulk quotation for: ${form.productInterest || "dehydrated food products"} (${form.requiredQuantity || "quantity TBD"}).`
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch<WholesaleEnquiryDto>("/wholesale/enquiries", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setSubmitted(res);
      toast("Wholesale enquiry submitted!");
    } catch (err) {
      toast((err as Error).message || "Could not submit enquiry.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="nh-card bg-white p-10 text-center space-y-4">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h2 className="font-serif text-3xl text-forest">Enquiry Received</h2>
        <p className="text-sm text-muted">
          Your wholesale reference number is{" "}
          <strong className="text-forest">{submitted.referenceNumber}</strong>. Our team will review
          your requirements and prepare a quotation.
        </p>
        <button type="button" onClick={() => setSubmitted(null)} className="nh-btn-secondary mt-2">
          Submit Another Enquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="nh-card bg-white p-7 sm:p-9 space-y-5 shadow-lift">
      <h2 className="font-serif text-3xl font-medium text-forest">Request a Bulk Quotation</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="nh-label">Business Name *</label>
          <input required value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="nh-input" />
        </div>
        <div>
          <label className="nh-label">Contact Person *</label>
          <input required value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} className="nh-input" />
        </div>
        <div>
          <label className="nh-label">Email *</label>
          <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="nh-input" />
        </div>
        <div>
          <label className="nh-label">Mobile Number *</label>
          <input required value={form.mobileNumber} onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })} className="nh-input" />
        </div>
        <div className="sm:col-span-2">
          <label className="nh-label">Product Interest *</label>
          <input
            required
            placeholder="e.g., Beetroot Powder, Onion Flakes, Dried Okra"
            value={form.productInterest}
            onChange={(e) => setForm({ ...form, productInterest: e.target.value })}
            className="nh-input"
          />
        </div>
        <div>
          <label className="nh-label">Required Quantity *</label>
          <input
            required
            placeholder="e.g., 25 kg / 100 kg per month"
            value={form.requiredQuantity}
            onChange={(e) => setForm({ ...form, requiredQuantity: e.target.value })}
            className="nh-input"
          />
        </div>
        <div>
          <label className="nh-label">Preferred Packaging</label>
          <input
            placeholder="e.g., 1 kg / 5 kg kraft bags, bulk sacks"
            value={form.preferredPackaging}
            onChange={(e) => setForm({ ...form, preferredPackaging: e.target.value })}
            className="nh-input"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="nh-label">Delivery Location *</label>
          <input
            required
            placeholder="City, State"
            value={form.deliveryLocation}
            onChange={(e) => setForm({ ...form, deliveryLocation: e.target.value })}
            className="nh-input"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="nh-label">Additional Requirements</label>
          <textarea
            rows={4}
            placeholder="Custom mesh size, timeline, recurring schedule..."
            value={form.additionalRequirements}
            onChange={(e) => setForm({ ...form, additionalRequirements: e.target.value })}
            className="nh-input"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button type="submit" disabled={submitting} className="nh-btn-primary flex-1 sm:flex-none px-8 py-3.5">
          {submitting ? "Submitting..." : "Submit Quotation Request"}
        </button>
        {waUrl && (
          <a href={waUrl} target="_blank" rel="noopener noreferrer" className="nh-btn-secondary py-3.5">
            <MessageCircle className="h-4 w-4" /> Enquire on WhatsApp
          </a>
        )}
      </div>
    </form>
  );
}

export default function WholesalePage() {
  return (
    <div className="nh-container py-12 lg:py-16">
      <div className="grid gap-12 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 space-y-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
            Trade & B2B Supply
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-medium text-forest leading-tight">
            Wholesale & Bulk Enquiries
          </h1>
          <p className="text-sm leading-relaxed text-muted">
            Partner with NutriHarvest for dehydrated vegetable powders, flakes, dried fruits,
            dried vegetables, snacks, and dry fruits packaged to match food service, retail, or
            manufacturing requirements.
          </p>
          <div className="overflow-hidden rounded-3xl border border-forest/10 bg-white shadow-card">
            <img
              src="/images/wholesale-editorial.jpg"
              alt="Bulk apothecary jars and unbleached kraft pouches"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="nh-card bg-white p-4">
              <Building2 className="h-5 w-5 text-forest" />
              <p className="mt-2 font-serif text-lg font-semibold text-forest">Food Manufacturers</p>
              <p className="text-xs text-muted mt-1">Powders, flakes, and dried cuts for formulations.</p>
            </div>
            <div className="nh-card bg-white p-4">
              <Package className="h-5 w-5 text-forest" />
              <p className="mt-2 font-serif text-lg font-semibold text-forest">Custom Pack Sizes</p>
              <p className="text-xs text-muted mt-1">Share your target packaging and recurring volume.</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <Suspense fallback={<p className="text-sm text-muted">Loading enquiry form...</p>}>
            <WholesaleForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
