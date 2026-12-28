import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "To be confirmed";
  const num = Number(value);
  if (Number.isNaN(num)) return "To be confirmed";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function orderStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    ORDER_PLACED: "Order Placed",
    PAYMENT_CONFIRMED: "Payment Confirmed",
    PROCESSING: "Processing",
    PACKED: "Packed",
    SHIPPED: "Shipped",
    OUT_FOR_DELIVERY: "Out for Delivery",
    DELIVERED: "Delivered",
    CANCELLED: "Cancelled",
    REFUNDED: "Refunded",
  };
  return labels[status] || status.replaceAll("_", " ");
}

export function statusBadgeClass(status: string): string {
  switch (status) {
    case "DELIVERED":
    case "PAID":
    case "CAPTURED":
    case "PUBLISHED":
    case "APPROVED":
    case "CONVERTED":
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
    case "CANCELLED":
    case "FAILED":
    case "REJECTED":
    case "ARCHIVED":
      return "bg-red-50 text-red-700 border-red-200";
    case "REFUNDED":
    case "REFUND_PENDING":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "DRAFT":
    case "NEW":
    case "PENDING":
      return "bg-cream-200 text-forest-700 border-forest/15";
    default:
      return "bg-forest-50 text-forest border-forest/20";
  }
}

export function buildWhatsAppUrl(number: string | undefined, message: string): string | null {
  const digits = (number || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(/[^\d]/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
