package com.nutriharvest.service;

import com.nutriharvest.dto.CatalogDtos;
import com.nutriharvest.dto.OperationsDtos;
import com.nutriharvest.entity.*;
import com.nutriharvest.exception.ApiException;
import com.nutriharvest.mapper.DtoMapper;
import com.nutriharvest.repository.*;
import com.nutriharvest.validation.SlugUtils;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;

@Service
public class CatalogService {
    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;
    private final ProductImageRepository imageRepository;
    private final InventoryRepository inventoryRepository;
    private final ReviewRepository reviewRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final MediaStorageService mediaStorageService;
    private final AuditLogService auditLogService;
    private final DtoMapper mapper;

    public CatalogService(CategoryRepository categoryRepository,
                          ProductRepository productRepository,
                          ProductVariantRepository variantRepository,
                          ProductImageRepository imageRepository,
                          InventoryRepository inventoryRepository,
                          ReviewRepository reviewRepository,
                          OrderRepository orderRepository,
                          UserRepository userRepository,
                          MediaStorageService mediaStorageService,
                          AuditLogService auditLogService,
                          DtoMapper mapper) {
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
        this.variantRepository = variantRepository;
        this.imageRepository = imageRepository;
        this.inventoryRepository = inventoryRepository;
        this.reviewRepository = reviewRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.mediaStorageService = mediaStorageService;
        this.auditLogService = auditLogService;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public List<CatalogDtos.CategoryDto> getPublicCategories() {
        return categoryRepository.findByActiveTrueOrderByDisplayOrderAscNameAsc().stream()
                .map(c -> mapper.toCategoryDto(c, productRepository.countByCategoryId(c.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CatalogDtos.CategoryDto> getAllCategoriesAdmin() {
        return categoryRepository.findAllByOrderByDisplayOrderAscNameAsc().stream()
                .map(c -> mapper.toCategoryDto(c, productRepository.countByCategoryId(c.getId())))
                .toList();
    }

    @Transactional
    public CatalogDtos.CategoryDto upsertCategory(UUID id, CatalogDtos.CategoryUpsertRequest req) {
        Category cat = id == null ? new Category() : categoryRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Category not found."));
        cat.setCode(req.code() != null && !req.code().isBlank() ? req.code().trim().toUpperCase() : null);
        cat.setName(req.name().trim());
        String slug = req.slug() != null && !req.slug().isBlank() ? SlugUtils.toSlug(req.slug()) : SlugUtils.toSlug(req.name());
        cat.setSlug(slug);
        cat.setDescription(req.description());
        cat.setImageUrl(req.imageUrl());
        cat.setDisplayOrder(req.displayOrder());
        cat.setActive(req.active());
        cat = categoryRepository.save(cat);
        auditLogService.log(id == null ? "CATEGORY_CREATED" : "CATEGORY_UPDATED", "CATEGORY", cat.getId().toString(), Map.of("name", cat.getName()));
        return mapper.toCategoryDto(cat, productRepository.countByCategoryId(cat.getId()));
    }

    @Transactional
    public void deleteCategory(UUID id) {
        Category cat = categoryRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Category not found."));
        categoryRepository.delete(cat);
        auditLogService.log("CATEGORY_DELETED", "CATEGORY", id.toString(), Map.of("name", cat.getName()));
    }

    @Transactional(readOnly = true)
    public OperationsDtos.PageResponse<CatalogDtos.ProductSummaryDto> searchPublicProducts(
            String q, String categorySlug, BigDecimal minPrice, BigDecimal maxPrice,
            Boolean inStockOnly, Boolean featured, Boolean bestseller, Boolean includeDraftPreview,
            String sort, int page, int size) {

        Specification<Product> spec = (root, query, cb) -> {
            List<Predicate> preds = new ArrayList<>();
            if (Boolean.TRUE.equals(includeDraftPreview)) {
                preds.add(root.get("status").in(Product.Status.PUBLISHED, Product.Status.DRAFT));
            } else {
                preds.add(cb.equal(root.get("status"), Product.Status.PUBLISHED));
            }
            if (q != null && !q.isBlank()) {
                String pattern = "%" + q.trim().toLowerCase() + "%";
                preds.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("shortDescription"), "")), pattern)
                ));
            }
            if (categorySlug != null && !categorySlug.isBlank()) {
                Join<Product, Category> cat = root.join("category", JoinType.LEFT);
                preds.add(cb.equal(cat.get("slug"), categorySlug.trim()));
            }
            if (Boolean.TRUE.equals(featured)) preds.add(cb.isTrue(root.get("featured")));
            if (Boolean.TRUE.equals(bestseller)) preds.add(cb.isTrue(root.get("bestseller")));
            if (minPrice != null || maxPrice != null || Boolean.TRUE.equals(inStockOnly)) {
                query.distinct(true);
                Join<Product, ProductVariant> v = root.join("variants", JoinType.INNER);
                preds.add(cb.isTrue(v.get("active")));
                if (minPrice != null) preds.add(cb.ge(cb.coalesce(v.get("discountPrice"), v.get("price")), minPrice));
                if (maxPrice != null) preds.add(cb.le(cb.coalesce(v.get("discountPrice"), v.get("price")), maxPrice));
                if (Boolean.TRUE.equals(inStockOnly)) {
                    Join<ProductVariant, Inventory> inv = v.join("inventory", JoinType.INNER);
                    preds.add(cb.gt(inv.get("quantityAvailable"), 0));
                }
            }
            return cb.and(preds.toArray(new Predicate[0]));
        };

        Sort springSort = switch (sort == null ? "popular" : sort) {
            case "newest" -> Sort.by(Sort.Direction.DESC, "createdAt");
            case "name" -> Sort.by(Sort.Direction.ASC, "name");
            default -> Sort.by(Sort.Direction.DESC, "popularityScore", "createdAt");
        };

        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 60), springSort);
        Page<Product> result = productRepository.findAll(spec, pageable);
        List<CatalogDtos.ProductSummaryDto> items = new ArrayList<>(result.getContent().stream().map(mapper::toProductSummary).toList());

        if ("price_asc".equals(sort)) {
            items.sort(Comparator.comparing(CatalogDtos.ProductSummaryDto::minPrice, Comparator.nullsLast(Comparator.naturalOrder())));
        } else if ("price_desc".equals(sort)) {
            items.sort(Comparator.comparing(CatalogDtos.ProductSummaryDto::minPrice, Comparator.nullsLast(Comparator.reverseOrder())));
        }

        return new OperationsDtos.PageResponse<>(items, result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
    }

    @Transactional(readOnly = true)
    public CatalogDtos.ProductDetailDto getPublicProductBySlug(String slug, boolean allowDraftPreview) {
        Product p = productRepository.findBySlug(slug)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "PRODUCT_NOT_FOUND", "Product not found."));
        if (p.getStatus() == Product.Status.ARCHIVED || (p.getStatus() == Product.Status.DRAFT && !allowDraftPreview)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "PRODUCT_NOT_FOUND", "Product not available.");
        }
        return mapper.toProductDetail(p, false);
    }

    @Transactional(readOnly = true)
    public List<CatalogDtos.ProductSummaryDto> getRelatedProducts(UUID productId) {
        Product p = productRepository.findById(productId).orElse(null);
        if (p == null || p.getCategory() == null) return List.of();
        return productRepository.findByStatusAndCategoryIdAndIdNotOrderByPopularityScoreDesc(
                Product.Status.PUBLISHED, p.getCategory().getId(), p.getId(), PageRequest.of(0, 4)
        ).stream().map(mapper::toProductSummary).toList();
    }

    @Transactional(readOnly = true)
    public OperationsDtos.PageResponse<CatalogDtos.ProductDetailDto> listAdminProducts(String q, String status, int page, int size) {
        Specification<Product> spec = (root, query, cb) -> {
            List<Predicate> preds = new ArrayList<>();
            if (q != null && !q.isBlank()) {
                String pattern = "%" + q.trim().toLowerCase() + "%";
                preds.add(cb.or(cb.like(cb.lower(root.get("name")), pattern), cb.like(cb.lower(root.get("slug")), pattern)));
            }
            if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
                preds.add(cb.equal(root.get("status"), Product.Status.valueOf(status.toUpperCase())));
            }
            return cb.and(preds.toArray(new Predicate[0]));
        };
        Page<Product> res = productRepository.findAll(spec, PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100), Sort.by(Sort.Direction.DESC, "updatedAt")));
        return new OperationsDtos.PageResponse<>(
                res.getContent().stream().map(p -> mapper.toProductDetail(p, true)).toList(),
                res.getNumber(), res.getSize(), res.getTotalElements(), res.getTotalPages()
        );
    }

    @Transactional(readOnly = true)
    public CatalogDtos.ProductDetailDto getAdminProduct(UUID id) {
        Product p = productRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Product not found."));
        return mapper.toProductDetail(p, true);
    }

    @Transactional
    public CatalogDtos.ProductDetailDto upsertProduct(UUID id, CatalogDtos.ProductUpsertRequest req) {
        Product p = id == null ? new Product() : productRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Product not found."));
        if (req.categoryId() != null) {
            Category cat = categoryRepository.findById(req.categoryId())
                    .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CATEGORY", "Selected category does not exist."));
            p.setCategory(cat);
        } else {
            p.setCategory(null);
        }
        p.setName(req.name().trim());
        String desiredSlug = req.slug() != null && !req.slug().isBlank() ? SlugUtils.toSlug(req.slug()) : SlugUtils.toSlug(req.name());
        if (id == null && productRepository.existsBySlug(desiredSlug)) {
            desiredSlug = desiredSlug + "-" + UUID.randomUUID().toString().substring(0, 6);
        }
        p.setSlug(desiredSlug);
        p.setShortDescription(req.shortDescription());
        p.setDescription(req.description());
        if (req.status() != null && !req.status().isBlank()) {
            Product.Status nextStatus = Product.Status.valueOf(req.status().toUpperCase());
            p.setStatus(nextStatus);
        }
        p.setFeatured(req.featured());
        p.setBestseller(req.bestseller());
        p.setNewArrival(req.newArrival());
        p.setIngredients(req.ingredients());
        p.setUsageInstructions(req.usageInstructions());
        p.setStorageInstructions(req.storageInstructions());
        p.setShelfLife(req.shelfLife());
        p.setNutritionalInfo(req.nutritionalInfo());
        p.setAllergenInfo(req.allergenInfo());
        p.setPackagingInfo(req.packagingInfo());
        p.setTechnicalInfoApproved(req.technicalInfoApproved());
        p.setTaxRate(req.taxRate());
        p.setSeoTitle(req.seoTitle());
        p.setSeoDescription(req.seoDescription());
        p = productRepository.save(p);
        auditLogService.log(id == null ? "PRODUCT_CREATED" : "PRODUCT_UPDATED", "PRODUCT", p.getId().toString(),
                Map.of("name", p.getName(), "status", p.getStatus().name()));
        return mapper.toProductDetail(p, true);
    }

    @Transactional
    public void archiveOrDeleteProduct(UUID id, boolean hardDelete) {
        Product p = productRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Product not found."));
        if (hardDelete) {
            productRepository.delete(p);
            auditLogService.log("PRODUCT_DELETED", "PRODUCT", id.toString(), Map.of("name", p.getName()));
        } else {
            p.setStatus(Product.Status.ARCHIVED);
            productRepository.save(p);
            auditLogService.log("PRODUCT_ARCHIVED", "PRODUCT", id.toString(), Map.of("name", p.getName()));
        }
    }

    @Transactional
    public CatalogDtos.VariantDto upsertVariant(UUID productId, UUID variantId, CatalogDtos.VariantUpsertRequest req) {
        Product p = productRepository.findById(productId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Product not found."));
        ProductVariant v;
        if (variantId == null) {
            if (variantRepository.existsBySku(req.sku().trim())) {
                throw new ApiException(HttpStatus.CONFLICT, "SKU_EXISTS", "A variant with this SKU already exists.");
            }
            v = new ProductVariant();
            v.setProduct(p);
        } else {
            v = variantRepository.findById(variantId)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Variant not found."));
        }
        v.setSku(req.sku().trim().toUpperCase());
        v.setPackSizeLabel(req.packSizeLabel().trim());
        v.setWeightGrams(req.weightGrams());
        v.setPrice(req.price());
        if (req.discountPrice() != null && req.price() != null && req.discountPrice().compareTo(req.price()) > 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DISCOUNT", "Discount price cannot exceed base price.");
        }
        v.setDiscountPrice(req.discountPrice());
        v.setWholesalePrice(req.wholesalePrice());
        v.setWholesaleMinQty(req.wholesaleMinQty() != null ? req.wholesaleMinQty() : 10);
        v.setActive(req.active());
        v.setDisplayOrder(req.displayOrder());
        v = variantRepository.save(v);

        Inventory inv = inventoryRepository.findByVariantId(v.getId()).orElseGet(Inventory::new);
        inv.setVariant(v);
        inv.setQuantityAvailable(req.quantityAvailable());
        inv.setLowStockThreshold(req.lowStockThreshold());
        inv = inventoryRepository.save(inv);
        v.setInventory(inv);
        auditLogService.log(variantId == null ? "VARIANT_CREATED" : "VARIANT_UPDATED", "VARIANT", v.getId().toString(),
                Map.of("sku", v.getSku(), "packSize", v.getPackSizeLabel(), "qty", inv.getQuantityAvailable()));
        return mapper.toVariantDto(v);
    }

    @Transactional
    public void deleteVariant(UUID productId, UUID variantId) {
        ProductVariant v = variantRepository.findById(variantId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Variant not found."));
        if (!v.getProduct().getId().equals(productId)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "MISMATCH", "Variant does not belong to product.");
        }
        variantRepository.delete(v);
        auditLogService.log("VARIANT_DELETED", "VARIANT", variantId.toString(), Map.of("sku", v.getSku()));
    }

    @Transactional
    public CatalogDtos.ProductImageDto addImage(UUID productId, String url, String provider, String storageKey, String altText, boolean primary, int displayOrder) {
        Product p = productRepository.findById(productId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Product not found."));
        if (primary) {
            p.getImages().forEach(i -> i.setPrimary(false));
        }
        ProductImage img = new ProductImage();
        img.setProduct(p);
        img.setImageUrl(url);
        img.setStorageProvider(provider);
        img.setStorageKey(storageKey);
        img.setAltText(altText != null ? altText : p.getName());
        img.setPrimary(primary || p.getImages().isEmpty());
        img.setDisplayOrder(displayOrder);
        img = imageRepository.save(img);
        auditLogService.log("PRODUCT_IMAGE_ADDED", "PRODUCT", productId.toString(), Map.of("imageId", img.getId().toString()));
        return mapper.toImageDto(img);
    }

    @Transactional
    public void setPrimaryImage(UUID productId, UUID imageId) {
        List<ProductImage> images = imageRepository.findByProductIdOrderByDisplayOrderAscCreatedAtAsc(productId);
        boolean found = false;
        for (ProductImage img : images) {
            boolean match = img.getId().equals(imageId);
            if (match) found = true;
            img.setPrimary(match);
        }
        if (!found) throw new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Image not found for this product.");
        imageRepository.saveAll(images);
    }

    @Transactional
    public void reorderImages(UUID productId, List<UUID> orderedIds) {
        List<ProductImage> images = imageRepository.findByProductIdOrderByDisplayOrderAscCreatedAtAsc(productId);
        Map<UUID, ProductImage> map = new HashMap<>();
        for (ProductImage img : images) map.put(img.getId(), img);
        int idx = 0;
        for (UUID id : orderedIds) {
            ProductImage img = map.get(id);
            if (img != null) img.setDisplayOrder(idx++);
        }
        imageRepository.saveAll(images);
    }

    @Transactional
    public void deleteImage(UUID productId, UUID imageId) {
        ProductImage img = imageRepository.findById(imageId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Image not found."));
        if (!img.getProduct().getId().equals(productId)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "MISMATCH", "Image does not belong to product.");
        }
        mediaStorageService.deleteLocalIfApplicable(img.getStorageProvider(), img.getStorageKey());
        imageRepository.delete(img);
        auditLogService.log("PRODUCT_IMAGE_DELETED", "PRODUCT", productId.toString(), Map.of("imageId", imageId.toString()));
    }

    @Transactional(readOnly = true)
    public List<CatalogDtos.InventoryRowDto> listInventory() {
        return inventoryRepository.findAllWithVariantAndProduct().stream()
                .map(i -> new CatalogDtos.InventoryRowDto(
                        i.getVariant().getId(),
                        i.getVariant().getProduct().getId(),
                        i.getVariant().getProduct().getName(),
                        i.getVariant().getSku(),
                        i.getVariant().getPackSizeLabel(),
                        i.getQuantityAvailable(),
                        i.getQuantityReserved(),
                        i.getLowStockThreshold(),
                        i.getQuantityAvailable() <= i.getLowStockThreshold(),
                        i.getUpdatedAt()
                )).toList();
    }

    @Transactional
    public CatalogDtos.InventoryRowDto updateInventory(UUID variantId, CatalogDtos.InventoryUpdateRequest req) {
        Inventory inv = inventoryRepository.findByVariantId(variantId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Inventory record not found."));
        inv.setQuantityAvailable(req.quantityAvailable());
        inv.setLowStockThreshold(req.lowStockThreshold());
        inv = inventoryRepository.save(inv);
        auditLogService.log("INVENTORY_UPDATED", "VARIANT", variantId.toString(),
                Map.of("quantityAvailable", req.quantityAvailable(), "lowStockThreshold", req.lowStockThreshold()));
        return new CatalogDtos.InventoryRowDto(
                inv.getVariant().getId(), inv.getVariant().getProduct().getId(),
                inv.getVariant().getProduct().getName(), inv.getVariant().getSku(),
                inv.getVariant().getPackSizeLabel(), inv.getQuantityAvailable(),
                inv.getQuantityReserved(), inv.getLowStockThreshold(),
                inv.getQuantityAvailable() <= inv.getLowStockThreshold(), inv.getUpdatedAt()
        );
    }

    @Transactional(readOnly = true)
    public List<CatalogDtos.ReviewDto> getApprovedReviews(UUID productId) {
        return reviewRepository.findByProductIdAndApprovedTrueOrderByCreatedAtDesc(productId).stream()
                .map(mapper::toReviewDto).toList();
    }

    @Transactional(readOnly = true)
    public List<CatalogDtos.ReviewDto> getRecentApprovedReviews() {
        return reviewRepository.findByApprovedTrueOrderByCreatedAtDesc(PageRequest.of(0, 6)).stream()
                .map(mapper::toReviewDto).toList();
    }

    @Transactional
    public CatalogDtos.ReviewDto submitReview(UUID productId, UUID userId, CatalogDtos.CreateReviewRequest req) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Product not found."));
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "User not found."));
        Review review = new Review();
        review.setProduct(product);
        review.setUser(user);
        review.setAuthorName(user.getFullName());
        review.setRating(req.rating());
        review.setTitle(req.title());
        review.setComment(req.comment().trim());
        review.setVerifiedPurchase(orderRepository.hasDeliveredPurchase(userId, productId));
        review.setApproved(false); // Requires admin moderation
        return mapper.toReviewDto(reviewRepository.save(review));
    }

    @Transactional(readOnly = true)
    public List<CatalogDtos.ReviewDto> listAllReviewsAdmin() {
        return reviewRepository.findAllByOrderByCreatedAtDesc().stream().map(mapper::toReviewDto).toList();
    }

    @Transactional
    public CatalogDtos.ReviewDto setReviewApproval(UUID reviewId, boolean approved) {
        Review r = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Review not found."));
        r.setApproved(approved);
        return mapper.toReviewDto(reviewRepository.save(r));
    }
}
