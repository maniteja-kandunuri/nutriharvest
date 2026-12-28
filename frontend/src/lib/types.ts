export interface UserDto {
  id: string;
  fullName: string;
  email: string;
  mobileNumber?: string | null;
  enabled: boolean;
  emailVerified: boolean;
  roles: string[];
  lastLoginAt?: string | null;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresInMs: number;
  user: UserDto;
}

export interface CategoryDto {
  id: string;
  code?: string | null;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  displayOrder: number;
  active: boolean;
  productCount: number;
}

export interface ProductImageDto {
  id: string;
  imageUrl: string;
  storageProvider: string;
  altText?: string | null;
  primary: boolean;
  displayOrder: number;
}

export interface VariantDto {
  id: string;
  sku: string;
  packSizeLabel: string;
  weightGrams?: number | null;
  price?: number | null;
  discountPrice?: number | null;
  effectivePrice?: number | null;
  wholesalePrice?: number | null;
  wholesaleMinQty?: number | null;
  active: boolean;
  displayOrder: number;
  quantityAvailable: number;
  lowStockThreshold: number;
  inStock: boolean;
}

export interface ProductSummaryDto {
  id: string;
  name: string;
  slug: string;
  shortDescription?: string | null;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  categoryId?: string | null;
  categoryName?: string | null;
  categorySlug?: string | null;
  featured: boolean;
  bestseller: boolean;
  newArrival: boolean;
  primaryImageUrl?: string | null;
  minPrice?: number | null;
  minDiscountPrice?: number | null;
  inStock: boolean;
  purchasable: boolean;
  averageRating: number;
  reviewCount: number;
  variants: VariantDto[];
}

export interface ProductDetailDto {
  id: string;
  name: string;
  slug: string;
  shortDescription?: string | null;
  description?: string | null;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  categoryId?: string | null;
  categoryName?: string | null;
  categorySlug?: string | null;
  featured: boolean;
  bestseller: boolean;
  newArrival: boolean;
  ingredients?: string | null;
  usageInstructions?: string | null;
  storageInstructions?: string | null;
  shelfLife?: string | null;
  nutritionalInfo?: string | null;
  allergenInfo?: string | null;
  packagingInfo?: string | null;
  technicalInfoApproved: boolean;
  taxRate?: number | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  popularityScore: number;
  purchasable: boolean;
  averageRating: number;
  reviewCount: number;
  images: ProductImageDto[];
  variants: VariantDto[];
  createdAt: string;
  updatedAt: string;
}

export interface CartItemDto {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  imageUrl?: string | null;
  variantId: string;
  packSizeLabel: string;
  sku: string;
  unitPrice: number;
  originalPrice?: number | null;
  quantity: number;
  availableStock: number;
  taxRate: number;
  lineTotal: number;
}

export interface CartDto {
  id: string;
  sessionKey?: string | null;
  items: CartItemDto[];
  totalItems: number;
  subtotal: number;
  discountAmount: number;
  shippingAmount: number;
  taxAmount: number;
  totalAmount: number;
  appliedCoupon?: string | null;
}

export interface AddressDto {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  landmark?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface OrderItemDto {
  id: string;
  productId?: string | null;
  variantId?: string | null;
  productName: string;
  productSlug?: string | null;
  variantLabel: string;
  sku: string;
  imageUrl?: string | null;
  unitPrice: number;
  quantity: number;
  taxRate: number;
  lineTotal: number;
}

export interface PaymentDto {
  id: string;
  provider: string;
  providerOrderId?: string | null;
  providerPaymentId?: string | null;
  amount: number;
  currency: string;
  status: string;
  refundId?: string | null;
  refundAmount?: number | null;
  failureReason?: string | null;
  createdAt: string;
}

export interface ShipmentDto {
  id: string;
  shippingProvider?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  estimatedDeliveryDate?: string | null;
  shippedAt?: string | null;
  deliveredAt?: string | null;
  notes?: string | null;
}

export interface StatusHistoryDto {
  id: string;
  previousStatus?: string | null;
  newStatus: string;
  note?: string | null;
  changedByName?: string | null;
  createdAt: string;
}

export interface OrderDto {
  id: string;
  orderNumber: string;
  userId?: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddressJson: string;
  orderStatus: string;
  paymentMethod: string;
  paymentStatus: string;
  shippingMethod: string;
  couponCode?: string | null;
  subtotalAmount: number;
  discountAmount: number;
  shippingAmount: number;
  taxAmount: number;
  totalAmount: number;
  notes?: string | null;
  cancelledReason?: string | null;
  canCancel: boolean;
  items: OrderItemDto[];
  payments: PaymentDto[];
  shipment?: ShipmentDto | null;
  statusHistory: StatusHistoryDto[];
  createdAt: string;
  updatedAt: string;
}

export interface OrderTrackingDto {
  orderNumber: string;
  orderDate: string;
  orderStatus: string;
  paymentStatus: string;
  shippingCity: string;
  shippingState: string;
  shipment?: ShipmentDto | null;
  items: OrderItemDto[];
  timeline: StatusHistoryDto[];
}

export interface ReviewDto {
  id: string;
  productId: string;
  productName: string;
  authorName: string;
  rating: number;
  title?: string | null;
  comment: string;
  verifiedPurchase: boolean;
  approved: boolean;
  createdAt: string;
}

export interface BannerDto {
  id: string;
  title: string;
  subtitle?: string | null;
  supportingText?: string | null;
  imageUrl: string;
  primaryCtaLabel?: string | null;
  primaryCtaHref?: string | null;
  secondaryCtaLabel?: string | null;
  secondaryCtaHref?: string | null;
  displayOrder: number;
  active: boolean;
}

export interface StorefrontConfig {
  settings: Record<string, string>;
  banners: BannerDto[];
  categories: CategoryDto[];
  recentReviews: ReviewDto[];
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface WholesaleEnquiryDto {
  id: string;
  referenceNumber: string;
  businessName: string;
  contactPerson: string;
  email: string;
  mobileNumber: string;
  productInterest: string;
  requiredQuantity: string;
  preferredPackaging?: string | null;
  deliveryLocation: string;
  additionalRequirements?: string | null;
  status: string;
  adminNotes?: string | null;
  quotations: {
    id: string;
    quoteNumber: string;
    amount: number;
    currency: string;
    notes?: string | null;
    validUntil?: string | null;
    status: string;
    convertedOrderId?: string | null;
    sentAt?: string | null;
    createdAt: string;
  }[];
  createdAt: string;
}

export interface InventoryRowDto {
  variantId: string;
  productId: string;
  productName: string;
  sku: string;
  packSizeLabel: string;
  quantityAvailable: number;
  quantityReserved: number;
  lowStockThreshold: number;
  lowStock: boolean;
  updatedAt: string;
}

export interface CouponDto {
  id: string;
  code: string;
  description?: string | null;
  discountType: string;
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount?: number | null;
  usageLimit?: number | null;
  usedCount: number;
  active: boolean;
  startsAt?: string | null;
  expiresAt?: string | null;
}

export interface DashboardStatsDto {
  totalOrders: number;
  totalRevenue: number;
  pendingOrders: number;
  processingOrders: number;
  deliveredOrders: number;
  totalCustomers: number;
  totalProducts: number;
  publishedProducts: number;
  draftProducts: number;
  lowStockProducts: number;
  openWholesaleEnquiries: number;
  salesSeries: { date: string; revenue: number; orders: number }[];
  recentOrders: OrderDto[];
}
