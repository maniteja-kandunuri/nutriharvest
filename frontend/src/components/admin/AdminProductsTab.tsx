"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  ImagePlus,
  Plus,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { apiFetch, getAccessToken } from "@/lib/api";
import type { CategoryDto, PageResponse, ProductDetailDto } from "@/lib/types";
import { useApp } from "@/components/providers";
import { formatINR, statusBadgeClass } from "@/lib/utils";

const EMPTY_PRODUCT = {
  categoryId: "",
  name: "",
  slug: "",
  shortDescription: "",
  description: "",
  status: "DRAFT",
  featured: false,
  bestseller: false,
  newArrival: false,
  ingredients: "",
  usageInstructions: "",
  storageInstructions: "",
  shelfLife: "",
  nutritionalInfo: "",
  allergenInfo: "",
  packagingInfo: "",
  technicalInfoApproved: false,
  taxRate: "",
  seoTitle: "",
  seoDescription: "",
};

const EMPTY_VARIANT = {
  sku: "",
  packSizeLabel: "100 g",
  weightGrams: "100",
  price: "",
  discountPrice: "",
  wholesalePrice: "",
  wholesaleMinQty: "10",
  active: true,
  displayOrder: 0,
  quantityAvailable: "0",
  lowStockThreshold: "10",
};

export function AdminProductsTab({ categories }: { categories: CategoryDto[] }) {
  const { toast } = useApp();
  const [products, setProducts] = useState<ProductDetailDto[]>([]);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState<ProductDetailDto | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [variantForm, setVariantForm] = useState(EMPTY_VARIANT);
  const [imgUrlInput, setImgUrlInput] = useState("");
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams({ size: "100" });
      if (q.trim()) sp.set("q", q.trim());
      if (statusFilter !== "ALL") sp.set("status", statusFilter);
      const res = await apiFetch<PageResponse<ProductDetailDto>>(`/admin/products?${sp.toString()}`);
      setProducts(res.content);
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setLoading(false);
    }
  }, [q, statusFilter, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openEditor = (p: ProductDetailDto) => {
    setCreating(false);
    setEditing(p);
    setForm({
      categoryId: p.categoryId || "",
      name: p.name,
      slug: p.slug,
      shortDescription: p.shortDescription || "",
      description: p.description || "",
      status: p.status,
      featured: p.featured,
      bestseller: p.bestseller,
      newArrival: p.newArrival,
      ingredients: p.ingredients || "",
      usageInstructions: p.usageInstructions || "",
      storageInstructions: p.storageInstructions || "",
      shelfLife: p.shelfLife || "",
      nutritionalInfo: p.nutritionalInfo || "",
      allergenInfo: p.allergenInfo || "",
      packagingInfo: p.packagingInfo || "",
      technicalInfoApproved: p.technicalInfoApproved,
      taxRate: p.taxRate != null ? String(p.taxRate) : "",
      seoTitle: p.seoTitle || "",
      seoDescription: p.seoDescription || "",
    });
    setVariantForm({ ...EMPTY_VARIANT, sku: `${p.slug.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10)}-100G` });
  };

  const openCreate = () => {
    setEditing(null);
    setCreating(true);
    setForm(EMPTY_PRODUCT);
  };

  const reloadSingle = async (id: string) => {
    const fresh = await apiFetch<ProductDetailDto>(`/admin/products/${id}`);
    setEditing(fresh);
    await load();
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        categoryId: form.categoryId || null,
        taxRate: form.taxRate ? Number(form.taxRate) : null,
      };
      if (editing) {
        await apiFetch(`/admin/products/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        toast("Product updated.");
        await reloadSingle(editing.id);
      } else {
        const created = await apiFetch<ProductDetailDto>("/admin/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        toast("Product created as " + created.status);
        setCreating(false);
        openEditor(created);
        await load();
      }
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  const deleteProduct = async (id: string, name: string) => {
    if (!confirm(`Archive "${name}"? Historical orders remain safely intact.`)) return;
    try {
      await apiFetch(`/admin/products/${id}`, { method: "DELETE" });
      toast("Product archived.");
      setEditing(null);
      await load();
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  const addVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await apiFetch(`/admin/products/${editing.id}/variants`, {
        method: "POST",
        body: JSON.stringify({
          sku: variantForm.sku,
          packSizeLabel: variantForm.packSizeLabel,
          weightGrams: variantForm.weightGrams ? Number(variantForm.weightGrams) : null,
          price: variantForm.price ? Number(variantForm.price) : null,
          discountPrice: variantForm.discountPrice ? Number(variantForm.discountPrice) : null,
          wholesalePrice: variantForm.wholesalePrice ? Number(variantForm.wholesalePrice) : null,
          wholesaleMinQty: variantForm.wholesaleMinQty ? Number(variantForm.wholesaleMinQty) : 10,
          active: variantForm.active,
          displayOrder: editing.variants.length,
          quantityAvailable: Number(variantForm.quantityAvailable || 0),
          lowStockThreshold: Number(variantForm.lowStockThreshold || 10),
        }),
      });
      toast("Variant added.");
      await reloadSingle(editing.id);
      setVariantForm({ ...EMPTY_VARIANT });
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  const deleteVariant = async (variantId: string) => {
    if (!editing || !confirm("Delete this pack-size variant?")) return;
    try {
      await apiFetch(`/admin/products/${editing.id}/variants/${variantId}`, { method: "DELETE" });
      await reloadSingle(editing.id);
      toast("Variant removed.");
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("altText", editing.name);
      fd.append("primary", editing.images.length === 0 ? "true" : "false");
      const token = getAccessToken();
      const res = await fetch(`/api/v1/admin/products/${editing.id}/images/upload`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Upload failed");
      }
      await reloadSingle(editing.id);
      toast("Image uploaded.");
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const addImageUrl = async () => {
    if (!editing || !imgUrlInput.trim()) return;
    try {
      await apiFetch(`/admin/products/${editing.id}/images/url`, {
        method: "POST",
        body: JSON.stringify({
          imageUrl: imgUrlInput.trim(),
          altText: editing.name,
          primary: editing.images.length === 0,
          displayOrder: editing.images.length,
        }),
      });
      setImgUrlInput("");
      await reloadSingle(editing.id);
      toast("Image added.");
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  const moveImage = async (idx: number, dir: -1 | 1) => {
    if (!editing) return;
    const arr = [...editing.images];
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= arr.length) return;
    [arr[idx], arr[swapIdx]] = [arr[swapIdx], arr[idx]];
    try {
      await apiFetch(`/admin/products/${editing.id}/images/reorder`, {
        method: "PUT",
        body: JSON.stringify({ orderedImageIds: arr.map((i) => i.id) }),
      });
      await reloadSingle(editing.id);
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search products..."
            className="nh-input w-64 py-2 text-xs"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="nh-input w-auto py-2 text-xs"
          >
            <option value="ALL">All Statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="PUBLISHED">Published</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>
        <button type="button" onClick={openCreate} className="nh-btn-primary py-2.5 text-xs">
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </div>

      {/* Editor Modal / Panel */}
      {(editing || creating) && (
        <div className="nh-card bg-white p-6 sm:p-8 space-y-6 border-forest/20 shadow-lift">
          <div className="flex items-center justify-between border-b border-forest/10 pb-4">
            <div>
              <h3 className="font-serif text-2xl font-semibold text-forest">
                {editing ? `Edit: ${editing.name}` : "Create New Product"}
              </h3>
              {editing && (
                <Link
                  href={`/products/${editing.slug}${editing.status === "DRAFT" ? "?preview=true" : ""}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 text-xs text-forest underline mt-1"
                >
                  Preview Storefront Page <ExternalLink className="h-3 w-3" />
                </Link>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setCreating(false);
              }}
              className="rounded-full p-2 hover:bg-cream-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={saveProduct} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="nh-label">Product Name *</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="nh-input" />
              </div>
              <div>
                <label className="nh-label">Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="nh-input">
                  <option value="DRAFT">DRAFT (Hidden from purchase)</option>
                  <option value="PUBLISHED">PUBLISHED (Live)</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                </select>
              </div>
              <div>
                <label className="nh-label">Category</label>
                <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="nh-input">
                  <option value="">— Select —</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="nh-label">Slug (optional)</label>
                <input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="nh-input" />
              </div>
              <div>
                <label className="nh-label">Tax Rate % (blank = default)</label>
                <input type="number" step="0.01" value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: e.target.value })} className="nh-input" />
              </div>
              <div className="sm:col-span-3">
                <label className="nh-label">Short Description</label>
                <input value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} className="nh-input" />
              </div>
              <div className="sm:col-span-3">
                <label className="nh-label">Full Description</label>
                <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="nh-input" />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 text-xs text-charcoal pt-1">
              <label className="flex items-center gap-2"><input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} className="accent-forest" /> Featured</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={form.bestseller} onChange={(e) => setForm({ ...form, bestseller: e.target.checked })} className="accent-forest" /> Bestseller</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={form.newArrival} onChange={(e) => setForm({ ...form, newArrival: e.target.checked })} className="accent-forest" /> New Arrival</label>
              <label className="flex items-center gap-2 font-semibold text-forest"><input type="checkbox" checked={form.technicalInfoApproved} onChange={(e) => setForm({ ...form, technicalInfoApproved: e.target.checked })} className="accent-forest" /> Approve technical info for public display</label>
            </div>

            <div className="border-t border-forest/10 pt-5 grid gap-4 sm:grid-cols-2">
              <p className="sm:col-span-2 text-xs font-semibold uppercase tracking-wider text-gold-dark">
                Technical Specifications (Leave blank if &ldquo;To be confirmed&rdquo;)
              </p>
              <div>
                <label className="nh-label">Ingredients</label>
                <textarea rows={2} placeholder="To be confirmed" value={form.ingredients} onChange={(e) => setForm({ ...form, ingredients: e.target.value })} className="nh-input" />
              </div>
              <div>
                <label className="nh-label">Usage Instructions</label>
                <textarea rows={2} placeholder="To be confirmed" value={form.usageInstructions} onChange={(e) => setForm({ ...form, usageInstructions: e.target.value })} className="nh-input" />
              </div>
              <div>
                <label className="nh-label">Storage Instructions</label>
                <textarea rows={2} placeholder="To be confirmed" value={form.storageInstructions} onChange={(e) => setForm({ ...form, storageInstructions: e.target.value })} className="nh-input" />
              </div>
              <div>
                <label className="nh-label">Nutritional Information</label>
                <textarea rows={2} placeholder="To be confirmed" value={form.nutritionalInfo} onChange={(e) => setForm({ ...form, nutritionalInfo: e.target.value })} className="nh-input" />
              </div>
              <div>
                <label className="nh-label">Shelf Life</label>
                <input placeholder="To be confirmed" value={form.shelfLife} onChange={(e) => setForm({ ...form, shelfLife: e.target.value })} className="nh-input" />
              </div>
              <div>
                <label className="nh-label">Allergen & Packaging Info</label>
                <input placeholder="To be confirmed" value={form.allergenInfo} onChange={(e) => setForm({ ...form, allergenInfo: e.target.value })} className="nh-input" />
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button type="submit" className="nh-btn-primary text-xs">Save Product</button>
              {editing && (
                <button type="button" onClick={() => deleteProduct(editing.id, editing.name)} className="nh-btn-secondary text-xs text-red-700 border-red-200 hover:bg-red-50">
                  <Trash2 className="h-3.5 w-3.5" /> Archive Product
                </button>
              )}
            </div>
          </form>

          {/* Variants & Pricing */}
          {editing && (
            <div className="border-t border-forest/10 pt-6 space-y-4">
              <h4 className="font-serif text-xl font-semibold text-forest">Pack Sizes, Pricing & Stock</h4>
              {editing.variants.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-cream-100 text-forest">
                        <th className="p-2.5">SKU</th>
                        <th className="p-2.5">Pack Size</th>
                        <th className="p-2.5">Price</th>
                        <th className="p-2.5">Discount</th>
                        <th className="p-2.5">Wholesale</th>
                        <th className="p-2.5">Stock</th>
                        <th className="p-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-forest/10">
                      {editing.variants.map((v) => (
                        <tr key={v.id}>
                          <td className="p-2.5 font-mono">{v.sku}</td>
                          <td className="p-2.5 font-medium">{v.packSizeLabel}</td>
                          <td className="p-2.5">{formatINR(v.price)}</td>
                          <td className="p-2.5">{v.discountPrice != null ? formatINR(v.discountPrice) : "—"}</td>
                          <td className="p-2.5">{v.wholesalePrice != null ? `${formatINR(v.wholesalePrice)} (min ${v.wholesaleMinQty})` : "—"}</td>
                          <td className="p-2.5">{v.quantityAvailable}</td>
                          <td className="p-2.5 text-right">
                            <button type="button" onClick={() => deleteVariant(v.id)} className="text-red-600 hover:underline">Delete</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <form onSubmit={addVariant} className="grid gap-3 sm:grid-cols-6 items-end bg-cream-50 p-4 rounded-2xl border border-forest/10">
                <div>
                  <label className="nh-label">SKU *</label>
                  <input required value={variantForm.sku} onChange={(e) => setVariantForm({ ...variantForm, sku: e.target.value })} className="nh-input py-2 text-xs" />
                </div>
                <div>
                  <label className="nh-label">Pack Size *</label>
                  <select value={variantForm.packSizeLabel} onChange={(e) => setVariantForm({ ...variantForm, packSizeLabel: e.target.value })} className="nh-input py-2 text-xs">
                    <option>50 g</option><option>100 g</option><option>250 g</option><option>500 g</option><option>1 kg</option><option>Custom</option>
                  </select>
                </div>
                <div>
                  <label className="nh-label">Price (INR)</label>
                  <input type="number" step="0.01" min="0" value={variantForm.price} onChange={(e) => setVariantForm({ ...variantForm, price: e.target.value })} className="nh-input py-2 text-xs" />
                </div>
                <div>
                  <label className="nh-label">Discount</label>
                  <input type="number" step="0.01" min="0" value={variantForm.discountPrice} onChange={(e) => setVariantForm({ ...variantForm, discountPrice: e.target.value })} className="nh-input py-2 text-xs" />
                </div>
                <div>
                  <label className="nh-label">Stock Qty</label>
                  <input type="number" min="0" value={variantForm.quantityAvailable} onChange={(e) => setVariantForm({ ...variantForm, quantityAvailable: e.target.value })} className="nh-input py-2 text-xs" />
                </div>
                <button type="submit" className="nh-btn-primary py-2 text-xs">Add Variant</button>
              </form>
            </div>
          )}

          {/* Image Gallery Manager */}
          {editing && (
            <div className="border-t border-forest/10 pt-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h4 className="font-serif text-xl font-semibold text-forest">Product Images</h4>
                <label className="nh-btn-secondary py-2 px-4 text-xs cursor-pointer">
                  <Upload className="h-3.5 w-3.5" /> {uploading ? "Uploading..." : "Upload from Computer"}
                  <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>
              <div className="flex gap-2">
                <input
                  value={imgUrlInput}
                  onChange={(e) => setImgUrlInput(e.target.value)}
                  placeholder="Or paste S3 / Cloudinary / external image URL..."
                  className="nh-input py-2 text-xs"
                />
                <button type="button" onClick={addImageUrl} className="nh-btn-secondary py-2 px-4 text-xs shrink-0">
                  <ImagePlus className="h-3.5 w-3.5" /> Add URL
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {editing.images.map((img, i) => (
                  <div key={img.id} className="rounded-2xl border border-forest/10 bg-cream-50 p-2.5 space-y-2">
                    <img src={img.imageUrl} alt="" className="aspect-square w-full rounded-xl bg-white object-contain" />
                    <div className="flex items-center justify-between gap-1 text-[11px]">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/admin/products/${editing.id}/images/${img.id}/primary`, { method: "PATCH" });
                          await reloadSingle(editing.id);
                        }}
                        className={`inline-flex items-center gap-1 font-medium ${img.primary ? "text-emerald-700" : "text-muted hover:text-forest"}`}
                      >
                        <Star className={`h-3 w-3 ${img.primary ? "fill-emerald-600" : ""}`} /> {img.primary ? "Primary" : "Set Primary"}
                      </button>
                      <div className="flex gap-1">
                        <button type="button" onClick={() => moveImage(i, -1)} className="p-1 hover:bg-cream-200 rounded"><ArrowUp className="h-3 w-3" /></button>
                        <button type="button" onClick={() => moveImage(i, 1)} className="p-1 hover:bg-cream-200 rounded"><ArrowDown className="h-3 w-3" /></button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!confirm("Remove this image?")) return;
                            await apiFetch(`/admin/products/${editing.id}/images/${img.id}`, { method: "DELETE" });
                            await reloadSingle(editing.id);
                          }}
                          className="p-1 text-red-600 hover:bg-red-50 rounded"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Product Table */}
      <div className="nh-card bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cream-100 text-forest uppercase tracking-wider">
              <tr>
                <th className="p-4">Product</th>
                <th className="p-4">Category</th>
                <th className="p-4">Status</th>
                <th className="p-4">Variants</th>
                <th className="p-4">Tech Info</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest/10">
              {loading ? (
                <tr><td colSpan={6} className="p-8 text-center text-muted">Loading products...</td></tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-cream-50/60">
                    <td className="p-4 flex items-center gap-3">
                      <img
                        src={p.images?.find((i) => i.primary)?.imageUrl || p.images?.[0]?.imageUrl || "/images/cat-dried-vegetables.jpg"}
                        alt=""
                        className="h-11 w-11 rounded-xl border border-forest/10 bg-white object-contain p-0.5"
                      />
                      <div>
                        <p className="font-semibold text-forest">{p.name}</p>
                        <p className="text-[11px] text-muted">{p.slug}</p>
                      </div>
                    </td>
                    <td className="p-4 text-muted">{p.categoryName || "—"}</td>
                    <td className="p-4">
                      <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${statusBadgeClass(p.status)}`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="p-4 text-muted">{p.variants.length} pack(s)</td>
                    <td className="p-4 text-muted">{p.technicalInfoApproved ? "Approved" : "To be confirmed"}</td>
                    <td className="p-4 text-right">
                      <button type="button" onClick={() => openEditor(p)} className="nh-btn-secondary py-1.5 px-3 text-xs">
                        Edit
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
