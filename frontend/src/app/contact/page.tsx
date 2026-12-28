"use client";

import React, { useState } from "react";
import { Mail, MapPin, MessageCircle, Phone, CheckCircle2 } from "lucide-react";
import { useApp } from "@/components/providers";
import { apiFetch } from "@/lib/api";
import { buildWhatsAppUrl } from "@/lib/utils";

export default function ContactPage() {
  const { storefront, toast } = useApp();
  const s = storefront?.settings || {};
  const waUrl = buildWhatsAppUrl(
    s.whatsapp_number,
    "Hello NutriHarvest, I have an enquiry from your website."
  );

  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "" });
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await apiFetch("/contact", {
        method: "POST",
        skipAuth: true,
        body: JSON.stringify(form),
      });
      setSent(true);
      toast("Message sent. Thank you for contacting us.");
    } catch (err) {
      toast((err as Error).message || "Could not send message.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="nh-container py-12 lg:py-20">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
            Get in Touch
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-medium text-forest">
            Contact NutriHarvest
          </h1>
          <p className="text-sm leading-relaxed text-muted">
            Questions about our proposed product range, retail orders, wholesale pricing, or custom
            packaging? Reach out using the details below or send us a message directly.
          </p>
          <p className="text-[11px] text-muted italic">
            Official contact details below are editable placeholders managed from the Admin Settings
            panel until final business information is confirmed.
          </p>

          <div className="space-y-4 pt-2">
            <div className="nh-card bg-white p-5 flex items-start gap-4">
              <Mail className="h-5 w-5 text-forest shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gold-dark">Email</p>
                <p className="text-sm text-forest font-medium">{s.business_email || "hello@nutriharvest.example"}</p>
              </div>
            </div>
            <div className="nh-card bg-white p-5 flex items-start gap-4">
              <Phone className="h-5 w-5 text-forest shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gold-dark">Phone</p>
                <p className="text-sm text-forest font-medium">{s.business_phone || "To be confirmed"}</p>
              </div>
            </div>
            <div className="nh-card bg-white p-5 flex items-start gap-4">
              <MapPin className="h-5 w-5 text-forest shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gold-dark">Address</p>
                <p className="text-sm text-forest font-medium">{s.business_address || "Official business address to be confirmed"}</p>
              </div>
            </div>
          </div>

          {waUrl && (
            <a href={waUrl} target="_blank" rel="noopener noreferrer" className="nh-btn-primary">
              <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
            </a>
          )}
        </div>

        <div className="lg:col-span-7">
          {sent ? (
            <div className="nh-card bg-white p-12 text-center space-y-4">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
              <h2 className="font-serif text-3xl text-forest">Message Received</h2>
              <p className="text-sm text-muted">Thank you for reaching out. Our team will respond shortly.</p>
              <button type="button" onClick={() => setSent(false)} className="nh-btn-secondary">
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="nh-card bg-white p-7 sm:p-9 space-y-4 shadow-lift">
              <h2 className="font-serif text-3xl font-medium text-forest mb-2">Send a Message</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="nh-label">Your Name *</label>
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="nh-input" />
                </div>
                <div>
                  <label className="nh-label">Email *</label>
                  <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="nh-input" />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="nh-label">Phone</label>
                  <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="nh-input" />
                </div>
                <div>
                  <label className="nh-label">Subject *</label>
                  <input required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="nh-input" />
                </div>
              </div>
              <div>
                <label className="nh-label">Message *</label>
                <textarea required rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="nh-input" />
              </div>
              <button type="submit" disabled={loading} className="nh-btn-primary px-8 py-3.5">
                {loading ? "Sending..." : "Send Message"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
