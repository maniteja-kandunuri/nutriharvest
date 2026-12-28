package com.nutriharvest.mapper;

import com.nutriharvest.dto.AuthDtos;
import com.nutriharvest.dto.CatalogDtos;
import com.nutriharvest.dto.CommerceDtos;
import com.nutriharvest.entity.*;
import com.nutriharvest.repository.ReviewRepository;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Set;

@Component
public class DtoMapper {
    private final ReviewRepository reviewRepository;

    public DtoMapper(ReviewRepository reviewRepository) {
        this.reviewRepository = reviewRepository;
    }

    public AuthDtos.UserDto toUserDto(User u) {
        return new AuthDtos.UserDto(
                u.getId(), u.getFullName(), u.getEmail(), u.getMobileNumber(),
                u.isEnabled(), u.isEmailVerified(),
                u.getRoles().stream().map(Role::getName).sorted().toList(),
                u.getLastLoginAt(), u.getCreatedAt()
        );
    }

    public CatalogDtos.CategoryDto toCategoryDto(Category c, long count) {
        return new CatalogDtos.CategoryDto(
                c.getId(), c.getCode(), c.getName(), c.getSlug(),
                c.getDescription(), c.getImageUrl(), c.getDisplayOrder(), c.isActive(), count
        );
    }

    public CatalogDtos.VariantDto toVariantDto(ProductVariant v) {
        int available = v.getInventory() != null ? v.getInventory().getQuantityAvailable() : 0;
        int threshold = v.getInventory() != null ? v.getInventory().getLowStockThreshold() : 10;
        return new CatalogDtos.VariantDto(
                v.getId(), v.getSku(), v.getPackSizeLabel(), v.getWeightGrams(),
                v.getPrice(), v.getDiscountPrice(), v.effectivePrice(),
                v.getWholesalePrice(), v.getWholesaleMinQty(),
                v.isActive(), v.getDisplayOrder(), available, threshold,
                v.isActive() && available > 0 && v.getPrice() != null
        );
    }

    public CatalogDtos.ProductImageDto toImageDto(ProductImage img) {
        return new CatalogDtos.ProductImageDto(
                img.getId(), img.getImageUrl(), img.getStorageProvider(),
                img.getAltText(), img.isPrimary(), img.getDisplayOrder()
        );
    }

    public CatalogDtos.ProductSummaryDto toProductSummary(Product p) {
        List<CatalogDtos.VariantDto> variants = p.getVariants().stream()
                .filter(ProductVariant::isActive)
                .map(this::toVariantDto)
                .toList();
        BigDecimal minPrice = variants.stream()
                .map(CatalogDtos.VariantDto::effectivePrice)
                .filter(pr -> pr != null)
                .min(Comparator.naturalOrder())
                .orElse(null);
        BigDecimal minOrig = variants.stream()
                .filter(v -> v.discountPrice() != null && v.price() != null)
                .map(CatalogDtos.VariantDto::price)
                .min(Comparator.naturalOrder())
                .orElse(null);
        boolean inStock = variants.stream().anyMatch(CatalogDtos.VariantDto::inStock);
        boolean purchasable = p.getStatus() == Product.Status.PUBLISHED && minPrice != null && inStock;
        String primaryImg = p.getImages().stream()
                .filter(ProductImage::isPrimary).map(ProductImage::getImageUrl).findFirst()
                .orElse(p.getImages().isEmpty() ? null : p.getImages().get(0).getImageUrl());
        Double avg = reviewRepository.findAverageRating(p.getId());
        long count = reviewRepository.countByProductIdAndApprovedTrue(p.getId());
        return new CatalogDtos.ProductSummaryDto(
                p.getId(), p.getName(), p.getSlug(), p.getShortDescription(), p.getStatus().name(),
                p.getCategory() != null ? p.getCategory().getId() : null,
                p.getCategory() != null ? p.getCategory().getName() : null,
                p.getCategory() != null ? p.getCategory().getSlug() : null,
                p.isFeatured(), p.isBestseller(), p.isNewArrival(),
                primaryImg, minPrice, minOrig, inStock, purchasable,
                avg != null ? Math.round(avg * 10.0) / 10.0 : 0.0, count, variants
        );
    }

    public CatalogDtos.ProductDetailDto toProductDetail(Product p, boolean includeUnapprovedTechnical) {
        List<CatalogDtos.VariantDto> variants = p.getVariants().stream().map(this::toVariantDto).toList();
        List<CatalogDtos.ProductImageDto> images = p.getImages().stream().map(this::toImageDto).toList();
        boolean exposeTech = includeUnapprovedTechnical || p.isTechnicalInfoApproved();
        boolean purchasable = p.getStatus() == Product.Status.PUBLISHED &&
                variants.stream().anyMatch(CatalogDtos.VariantDto::inStock);
        Double avg = reviewRepository.findAverageRating(p.getId());
        long count = reviewRepository.countByProductIdAndApprovedTrue(p.getId());
        return new CatalogDtos.ProductDetailDto(
                p.getId(), p.getName(), p.getSlug(), p.getShortDescription(), p.getDescription(),
                p.getStatus().name(),
                p.getCategory() != null ? p.getCategory().getId() : null,
                p.getCategory() != null ? p.getCategory().getName() : null,
                p.getCategory() != null ? p.getCategory().getSlug() : null,
                p.isFeatured(), p.isBestseller(), p.isNewArrival(),
                exposeTech ? p.getIngredients() : null,
                exposeTech ? p.getUsageInstructions() : null,
                exposeTech ? p.getStorageInstructions() : null,
                exposeTech ? p.getShelfLife() : null,
                exposeTech ? p.getNutritionalInfo() : null,
                exposeTech ? p.getAllergenInfo() : null,
                exposeTech ? p.getPackagingInfo() : null,
                p.isTechnicalInfoApproved(),
                p.getTaxRate(), p.getSeoTitle(), p.getSeoDescription(), p.getPopularityScore(),
                purchasable, avg != null ? Math.round(avg * 10.0) / 10.0 : 0.0, count,
                images, variants, p.getCreatedAt(), p.getUpdatedAt()
        );
    }

    public CommerceDtos.AddressDto toAddressDto(CustomerAddress a) {
        return new CommerceDtos.AddressDto(
                a.getId(), a.getLabel(), a.getRecipientName(), a.getPhone(),
                a.getLine1(), a.getLine2(), a.getLandmark(), a.getCity(),
                a.getState(), a.getPostalCode(), a.getCountry(), a.isDefault()
        );
    }

    public CommerceDtos.OrderDto toOrderDto(Order o, Set<String> cancellableStatuses) {
        List<CommerceDtos.OrderItemDto> items = o.getItems().stream().map(oi -> new CommerceDtos.OrderItemDto(
                oi.getId(), oi.getProductId(), oi.getVariantId(), oi.getProductName(), oi.getProductSlug(),
                oi.getVariantLabel(), oi.getSku(), oi.getImageUrl(), oi.getUnitPrice(),
                oi.getQuantity(), oi.getTaxRate(), oi.getLineTotal()
        )).toList();

        List<CommerceDtos.PaymentDto> payments = o.getPayments().stream().map(p -> new CommerceDtos.PaymentDto(
                p.getId(), p.getProvider(), p.getProviderOrderId(), p.getProviderPaymentId(),
                p.getAmount(), p.getCurrency(), p.getStatus().name(), p.getRefundId(),
                p.getRefundAmount(), p.getFailureReason(), p.getCreatedAt()
        )).toList();

        CommerceDtos.ShipmentDto shipmentDto = null;
        if (o.getShipment() != null) {
            Shipment s = o.getShipment();
            shipmentDto = new CommerceDtos.ShipmentDto(
                    s.getId(), s.getShippingProvider(), s.getTrackingNumber(), s.getTrackingUrl(),
                    s.getEstimatedDeliveryDate(), s.getShippedAt(), s.getDeliveredAt(), s.getNotes()
            );
        }

        List<CommerceDtos.StatusHistoryDto> history = o.getStatusHistory().stream().map(h -> new CommerceDtos.StatusHistoryDto(
                h.getId(), h.getPreviousStatus(), h.getNewStatus(), h.getNote(), h.getChangedByName(), h.getCreatedAt()
        )).toList();

        boolean canCancel = cancellableStatuses.contains(o.getOrderStatus().name());

        return new CommerceDtos.OrderDto(
                o.getId(), o.getOrderNumber(), o.getUser() != null ? o.getUser().getId() : null,
                o.getCustomerName(), o.getCustomerEmail(), o.getCustomerPhone(),
                o.getShippingAddressSnapshot(), o.getOrderStatus().name(),
                o.getPaymentMethod().name(), o.getPaymentStatus().name(),
                o.getShippingMethod(), o.getCouponCode(),
                o.getSubtotalAmount(), o.getDiscountAmount(), o.getShippingAmount(),
                o.getTaxAmount(), o.getTotalAmount(), o.getNotes(), o.getCancelledReason(),
                canCancel, items, payments, shipmentDto, history, o.getCreatedAt(), o.getUpdatedAt()
        );
    }

    public CatalogDtos.ReviewDto toReviewDto(Review r) {
        return new CatalogDtos.ReviewDto(
                r.getId(), r.getProduct().getId(), r.getProduct().getName(),
                r.getAuthorName(), r.getRating(), r.getTitle(), r.getComment(),
                r.isVerifiedPurchase(), r.isApproved(), r.getCreatedAt()
        );
    }
}
