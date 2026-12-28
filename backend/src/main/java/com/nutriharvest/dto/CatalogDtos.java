package com.nutriharvest.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class CatalogDtos {
    private CatalogDtos() {}

    public record CategoryDto(
            UUID id,
            String code,
            String name,
            String slug,
            String description,
            String imageUrl,
            int displayOrder,
            boolean active,
            long productCount
    ) {}

    public record CategoryUpsertRequest(
            @Size(max = 10) String code,
            @NotBlank @Size(max = 150) String name,
            @Size(max = 160) String slug,
            String description,
            @Size(max = 500) String imageUrl,
            int displayOrder,
            boolean active
    ) {}

    public record ProductImageDto(
            UUID id,
            String imageUrl,
            String storageProvider,
            String altText,
            boolean primary,
            int displayOrder
    ) {}

    public record VariantDto(
            UUID id,
            String sku,
            String packSizeLabel,
            Integer weightGrams,
            BigDecimal price,
            BigDecimal discountPrice,
            BigDecimal effectivePrice,
            BigDecimal wholesalePrice,
            Integer wholesaleMinQty,
            boolean active,
            int displayOrder,
            int quantityAvailable,
            int lowStockThreshold,
            boolean inStock
    ) {}

    public record VariantUpsertRequest(
            @NotBlank @Size(max = 80) String sku,
            @NotBlank @Size(max = 60) String packSizeLabel,
            Integer weightGrams,
            @DecimalMin("0.00") BigDecimal price,
            @DecimalMin("0.00") BigDecimal discountPrice,
            @DecimalMin("0.00") BigDecimal wholesalePrice,
            @Min(1) Integer wholesaleMinQty,
            boolean active,
            int displayOrder,
            @Min(0) int quantityAvailable,
            @Min(0) int lowStockThreshold
    ) {}

    public record ProductSummaryDto(
            UUID id,
            String name,
            String slug,
            String shortDescription,
            String status,
            UUID categoryId,
            String categoryName,
            String categorySlug,
            boolean featured,
            boolean bestseller,
            boolean newArrival,
            String primaryImageUrl,
            BigDecimal minPrice,
            BigDecimal minDiscountPrice,
            boolean inStock,
            boolean purchasable,
            double averageRating,
            long reviewCount,
            List<VariantDto> variants
    ) {}

    public record ProductDetailDto(
            UUID id,
            String name,
            String slug,
            String shortDescription,
            String description,
            String status,
            UUID categoryId,
            String categoryName,
            String categorySlug,
            boolean featured,
            boolean bestseller,
            boolean newArrival,
            String ingredients,
            String usageInstructions,
            String storageInstructions,
            String shelfLife,
            String nutritionalInfo,
            String allergenInfo,
            String packagingInfo,
            boolean technicalInfoApproved,
            BigDecimal taxRate,
            String seoTitle,
            String seoDescription,
            int popularityScore,
            boolean purchasable,
            double averageRating,
            long reviewCount,
            List<ProductImageDto> images,
            List<VariantDto> variants,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record ProductUpsertRequest(
            UUID categoryId,
            @NotBlank @Size(max = 200) String name,
            @Size(max = 220) String slug,
            @Size(max = 400) String shortDescription,
            String description,
            String status,
            boolean featured,
            boolean bestseller,
            boolean newArrival,
            String ingredients,
            String usageInstructions,
            String storageInstructions,
            @Size(max = 120) String shelfLife,
            String nutritionalInfo,
            String allergenInfo,
            String packagingInfo,
            boolean technicalInfoApproved,
            @DecimalMin("0.00") @DecimalMax("50.00") BigDecimal taxRate,
            @Size(max = 200) String seoTitle,
            @Size(max = 320) String seoDescription
    ) {}

    public record AddImageUrlRequest(
            @NotBlank @Size(max = 600) String imageUrl,
            @Size(max = 250) String altText,
            boolean primary,
            int displayOrder
    ) {}

    public record ReorderImagesRequest(@NotEmpty List<UUID> orderedImageIds) {}

    public record InventoryUpdateRequest(
            @Min(0) int quantityAvailable,
            @Min(0) int lowStockThreshold
    ) {}

    public record InventoryRowDto(
            UUID variantId,
            UUID productId,
            String productName,
            String sku,
            String packSizeLabel,
            int quantityAvailable,
            int quantityReserved,
            int lowStockThreshold,
            boolean lowStock,
            Instant updatedAt
    ) {}

    public record ReviewDto(
            UUID id,
            UUID productId,
            String productName,
            String authorName,
            int rating,
            String title,
            String comment,
            boolean verifiedPurchase,
            boolean approved,
            Instant createdAt
    ) {}

    public record CreateReviewRequest(
            @Min(1) @Max(5) int rating,
            @Size(max = 160) String title,
            @NotBlank @Size(min = 5, max = 2000) String comment
    ) {}
}
