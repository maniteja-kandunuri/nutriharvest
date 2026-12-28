package com.nutriharvest.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class CommerceDtos {
    private CommerceDtos() {}

    public record AddressRequest(
            @NotBlank @Size(max = 60) String label,
            @NotBlank @Size(max = 150) String recipientName,
            @NotBlank @Size(max = 30) String phone,
            @NotBlank @Size(max = 255) String line1,
            @Size(max = 255) String line2,
            @Size(max = 180) String landmark,
            @NotBlank @Size(max = 100) String city,
            @NotBlank @Size(max = 100) String state,
            @NotBlank @Size(max = 20) String postalCode,
            @Size(max = 80) String country,
            boolean isDefault
    ) {}

    public record AddressDto(
            UUID id,
            String label,
            String recipientName,
            String phone,
            String line1,
            String line2,
            String landmark,
            String city,
            String state,
            String postalCode,
            String country,
            boolean isDefault
    ) {}

    public record CartItemRequest(
            @NotNull UUID variantId,
            @Min(1) @Max(500) int quantity
    ) {}

    public record UpdateCartItemRequest(@Min(1) @Max(500) int quantity) {}

    public record CartItemDto(
            UUID id,
            UUID productId,
            String productName,
            String productSlug,
            String imageUrl,
            UUID variantId,
            String packSizeLabel,
            String sku,
            BigDecimal unitPrice,
            BigDecimal originalPrice,
            int quantity,
            int availableStock,
            BigDecimal taxRate,
            BigDecimal lineTotal
    ) {}

    public record CartDto(
            UUID id,
            String sessionKey,
            List<CartItemDto> items,
            int totalItems,
            BigDecimal subtotal,
            BigDecimal discountAmount,
            BigDecimal shippingAmount,
            BigDecimal taxAmount,
            BigDecimal totalAmount,
            String appliedCoupon
    ) {}

    public record CouponValidateRequest(
            @NotBlank String code,
            @NotNull @DecimalMin("0.00") BigDecimal subtotal
    ) {}

    public record CouponValidateResponse(
            boolean valid,
            String code,
            String message,
            BigDecimal discountAmount
    ) {}

    public record CouponDto(
            UUID id,
            String code,
            String description,
            String discountType,
            BigDecimal discountValue,
            BigDecimal minOrderAmount,
            BigDecimal maxDiscountAmount,
            Integer usageLimit,
            int usedCount,
            boolean active,
            Instant startsAt,
            Instant expiresAt
    ) {}

    public record CouponUpsertRequest(
            @NotBlank @Size(max = 60) String code,
            @Size(max = 255) String description,
            @NotBlank String discountType,
            @NotNull @DecimalMin("0.01") BigDecimal discountValue,
            @DecimalMin("0.00") BigDecimal minOrderAmount,
            BigDecimal maxDiscountAmount,
            Integer usageLimit,
            boolean active,
            Instant startsAt,
            Instant expiresAt
    ) {}

    public record CheckoutRequest(
            UUID addressId,
            @Valid AddressRequest shippingAddress,
            @NotBlank @Size(max = 150) String customerName,
            @NotBlank @Email String customerEmail,
            @NotBlank @Size(max = 30) String customerPhone,
            @NotBlank String shippingMethod,
            @NotBlank String paymentMethod,
            String couponCode,
            String notes
    ) {}

    public record OrderItemDto(
            UUID id,
            UUID productId,
            UUID variantId,
            String productName,
            String productSlug,
            String variantLabel,
            String sku,
            String imageUrl,
            BigDecimal unitPrice,
            int quantity,
            BigDecimal taxRate,
            BigDecimal lineTotal
    ) {}

    public record PaymentDto(
            UUID id,
            String provider,
            String providerOrderId,
            String providerPaymentId,
            BigDecimal amount,
            String currency,
            String status,
            String refundId,
            BigDecimal refundAmount,
            String failureReason,
            Instant createdAt
    ) {}

    public record ShipmentDto(
            UUID id,
            String shippingProvider,
            String trackingNumber,
            String trackingUrl,
            LocalDate estimatedDeliveryDate,
            Instant shippedAt,
            Instant deliveredAt,
            String notes
    ) {}

    public record StatusHistoryDto(
            UUID id,
            String previousStatus,
            String newStatus,
            String note,
            String changedByName,
            Instant createdAt
    ) {}

    public record OrderDto(
            UUID id,
            String orderNumber,
            UUID userId,
            String customerName,
            String customerEmail,
            String customerPhone,
            String shippingAddressJson,
            String orderStatus,
            String paymentMethod,
            String paymentStatus,
            String shippingMethod,
            String couponCode,
            BigDecimal subtotalAmount,
            BigDecimal discountAmount,
            BigDecimal shippingAmount,
            BigDecimal taxAmount,
            BigDecimal totalAmount,
            String notes,
            String cancelledReason,
            boolean canCancel,
            List<OrderItemDto> items,
            List<PaymentDto> payments,
            ShipmentDto shipment,
            List<StatusHistoryDto> statusHistory,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record OrderTrackingDto(
            String orderNumber,
            Instant orderDate,
            String orderStatus,
            String paymentStatus,
            String shippingCity,
            String shippingState,
            ShipmentDto shipment,
            List<OrderItemDto> items,
            List<StatusHistoryDto> timeline
    ) {}

    public record CheckoutResponse(
            OrderDto order,
            boolean razorpayRequired,
            boolean razorpayConfigured,
            String razorpayKeyId,
            String razorpayOrderId,
            long amountInPaise,
            String currency
    ) {}

    public record RazorpayVerifyRequest(
            @NotNull UUID orderId,
            @NotBlank String razorpayOrderId,
            @NotBlank String razorpayPaymentId,
            @NotBlank String razorpaySignature
    ) {}

    public record RazorpayFailureRequest(
            @NotNull UUID orderId,
            String reason
    ) {}

    public record UpdateOrderStatusRequest(
            @NotBlank String status,
            String note
    ) {}

    public record UpdateShipmentRequest(
            @Size(max = 120) String shippingProvider,
            @Size(max = 120) String trackingNumber,
            @Size(max = 500) String trackingUrl,
            LocalDate estimatedDeliveryDate,
            String notes,
            boolean markShipped
    ) {}

    public record RefundRequest(
            BigDecimal amount,
            String reason,
            String externalRefundId
    ) {}
}
