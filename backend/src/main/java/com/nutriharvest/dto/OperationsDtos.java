package com.nutriharvest.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class OperationsDtos {
    private OperationsDtos() {}

    public record WholesaleEnquiryRequest(
            @NotBlank @Size(max = 200) String businessName,
            @NotBlank @Size(max = 150) String contactPerson,
            @NotBlank @Email String email,
            @NotBlank @Size(max = 30) String mobileNumber,
            @NotBlank String productInterest,
            @NotBlank @Size(max = 120) String requiredQuantity,
            @Size(max = 150) String preferredPackaging,
            @NotBlank @Size(max = 250) String deliveryLocation,
            String additionalRequirements
    ) {}

    public record QuotationDto(
            UUID id,
            String quoteNumber,
            BigDecimal amount,
            String currency,
            String notes,
            LocalDate validUntil,
            String status,
            UUID convertedOrderId,
            Instant sentAt,
            Instant createdAt
    ) {}

    public record WholesaleEnquiryDto(
            UUID id,
            String referenceNumber,
            String businessName,
            String contactPerson,
            String email,
            String mobileNumber,
            String productInterest,
            String requiredQuantity,
            String preferredPackaging,
            String deliveryLocation,
            String additionalRequirements,
            String status,
            String adminNotes,
            List<QuotationDto> quotations,
            Instant createdAt
    ) {}

    public record UpdateEnquiryRequest(
            @NotBlank String status,
            String adminNotes
    ) {}

    public record CreateQuotationRequest(
            @NotNull @DecimalMin("0.01") BigDecimal amount,
            String notes,
            LocalDate validUntil,
            boolean sendNow
    ) {}

    public record ContactRequest(
            @NotBlank @Size(max = 150) String name,
            @NotBlank @Email String email,
            @Size(max = 30) String phone,
            @NotBlank @Size(max = 200) String subject,
            @NotBlank @Size(max = 4000) String message
    ) {}

    public record NewsletterRequest(@NotBlank @Email String email) {}

    public record BannerDto(
            UUID id,
            String title,
            String subtitle,
            String supportingText,
            String imageUrl,
            String primaryCtaLabel,
            String primaryCtaHref,
            String secondaryCtaLabel,
            String secondaryCtaHref,
            int displayOrder,
            boolean active
    ) {}

    public record BannerUpsertRequest(
            @NotBlank @Size(max = 200) String title,
            @Size(max = 350) String subtitle,
            String supportingText,
            @NotBlank @Size(max = 600) String imageUrl,
            @Size(max = 80) String primaryCtaLabel,
            @Size(max = 255) String primaryCtaHref,
            @Size(max = 80) String secondaryCtaLabel,
            @Size(max = 255) String secondaryCtaHref,
            int displayOrder,
            boolean active
    ) {}

    public record SettingDto(
            String settingKey,
            String settingValue,
            String settingGroup,
            String description,
            Instant updatedAt
    ) {}

    public record UpdateSettingsRequest(@NotNull Map<String, String> settings) {}

    public record EmailTemplateDto(
            UUID id,
            String templateKey,
            String subject,
            String bodyHtml,
            String description,
            Instant updatedAt
    ) {}

    public record UpdateEmailTemplateRequest(
            @NotBlank @Size(max = 250) String subject,
            @NotBlank String bodyHtml
    ) {}

    public record CreateAdminUserRequest(
            @NotBlank @Size(min = 2, max = 150) String fullName,
            @NotBlank @Email String email,
            @Size(max = 30) String mobileNumber,
            @NotBlank @Size(min = 8, max = 100) String password,
            @NotBlank String roleName
    ) {}

    public record RevenuePointDto(String date, BigDecimal revenue, long orders) {}

    public record DashboardStatsDto(
            long totalOrders,
            BigDecimal totalRevenue,
            long pendingOrders,
            long processingOrders,
            long deliveredOrders,
            long totalCustomers,
            long totalProducts,
            long publishedProducts,
            long draftProducts,
            long lowStockProducts,
            long openWholesaleEnquiries,
            List<RevenuePointDto> salesSeries,
            List<CommerceDtos.OrderDto> recentOrders
    ) {}

    public record PageResponse<T>(
            List<T> content,
            int page,
            int size,
            long totalElements,
            int totalPages
    ) {}

    public record AdminActivityDto(
            UUID id,
            String adminEmail,
            String action,
            String entityType,
            String entityId,
            String details,
            Instant createdAt
    ) {}
}
