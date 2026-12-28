package com.nutriharvest.controller;

import com.nutriharvest.dto.AuthDtos;
import com.nutriharvest.dto.CatalogDtos;
import com.nutriharvest.dto.CommerceDtos;
import com.nutriharvest.dto.OperationsDtos;
import com.nutriharvest.entity.*;
import com.nutriharvest.exception.ApiException;
import com.nutriharvest.mapper.DtoMapper;
import com.nutriharvest.repository.*;
import com.nutriharvest.security.SecurityUtils;
import com.nutriharvest.service.*;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.*;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin Dashboard")
public class AdminController {
    private final CatalogService catalogService;
    private final OrderService orderService;
    private final WholesaleService wholesaleService;
    private final SettingsService settingsService;
    private final MediaStorageService mediaStorageService;
    private final AuditLogService auditLogService;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final CouponRepository couponRepository;
    private final HomepageBannerRepository bannerRepository;
    private final EmailTemplateRepository emailTemplateRepository;
    private final ContactMessageRepository contactMessageRepository;
    private final AdminActivityLogRepository auditLogRepository;
    private final WholesaleEnquiryRepository enquiryRepository;
    private final PasswordEncoder passwordEncoder;
    private final DtoMapper mapper;

    public AdminController(CatalogService catalogService,
                           OrderService orderService,
                           WholesaleService wholesaleService,
                           SettingsService settingsService,
                           MediaStorageService mediaStorageService,
                           AuditLogService auditLogService,
                           UserRepository userRepository,
                           RoleRepository roleRepository,
                           CouponRepository couponRepository,
                           HomepageBannerRepository bannerRepository,
                           EmailTemplateRepository emailTemplateRepository,
                           ContactMessageRepository contactMessageRepository,
                           AdminActivityLogRepository auditLogRepository,
                           WholesaleEnquiryRepository enquiryRepository,
                           PasswordEncoder passwordEncoder,
                           DtoMapper mapper) {
        this.catalogService = catalogService;
        this.orderService = orderService;
        this.wholesaleService = wholesaleService;
        this.settingsService = settingsService;
        this.mediaStorageService = mediaStorageService;
        this.auditLogService = auditLogService;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.couponRepository = couponRepository;
        this.bannerRepository = bannerRepository;
        this.emailTemplateRepository = emailTemplateRepository;
        this.contactMessageRepository = contactMessageRepository;
        this.auditLogRepository = auditLogRepository;
        this.enquiryRepository = enquiryRepository;
        this.passwordEncoder = passwordEncoder;
        this.mapper = mapper;
    }

    @GetMapping("/dashboard")
    public OperationsDtos.DashboardStatsDto dashboard() {
        var base = orderService.getAdminDashboardStats();
        long openEnquiries = enquiryRepository.countByStatus(WholesaleEnquiry.Status.NEW);
        return new OperationsDtos.DashboardStatsDto(
                base.totalOrders(), base.totalRevenue(), base.pendingOrders(),
                base.processingOrders(), base.deliveredOrders(), base.totalCustomers(),
                base.totalProducts(), base.publishedProducts(), base.draftProducts(),
                base.lowStockProducts(), openEnquiries, base.salesSeries(), base.recentOrders()
        );
    }

    // --- Categories ---
    @GetMapping("/categories")
    public List<CatalogDtos.CategoryDto> listCategories() { return catalogService.getAllCategoriesAdmin(); }

    @PostMapping("/categories")
    public ResponseEntity<CatalogDtos.CategoryDto> createCategory(@Valid @RequestBody CatalogDtos.CategoryUpsertRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(catalogService.upsertCategory(null, req));
    }

    @PutMapping("/categories/{id}")
    public CatalogDtos.CategoryDto updateCategory(@PathVariable UUID id, @Valid @RequestBody CatalogDtos.CategoryUpsertRequest req) {
        return catalogService.upsertCategory(id, req);
    }

    @DeleteMapping("/categories/{id}")
    public ResponseEntity<Void> deleteCategory(@PathVariable UUID id) {
        catalogService.deleteCategory(id);
        return ResponseEntity.noContent().build();
    }

    // --- Products ---
    @GetMapping("/products")
    public OperationsDtos.PageResponse<CatalogDtos.ProductDetailDto> listProducts(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return catalogService.listAdminProducts(q, status, page, size);
    }

    @GetMapping("/products/{id}")
    public CatalogDtos.ProductDetailDto getProduct(@PathVariable UUID id) {
        return catalogService.getAdminProduct(id);
    }

    @PostMapping("/products")
    public ResponseEntity<CatalogDtos.ProductDetailDto> createProduct(@Valid @RequestBody CatalogDtos.ProductUpsertRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(catalogService.upsertProduct(null, req));
    }

    @PutMapping("/products/{id}")
    public CatalogDtos.ProductDetailDto updateProduct(@PathVariable UUID id, @Valid @RequestBody CatalogDtos.ProductUpsertRequest req) {
        return catalogService.upsertProduct(id, req);
    }

    @DeleteMapping("/products/{id}")
    public ResponseEntity<Void> deleteProduct(@PathVariable UUID id, @RequestParam(defaultValue = "false") boolean hard) {
        catalogService.archiveOrDeleteProduct(id, hard);
        return ResponseEntity.noContent().build();
    }

    // --- Variants ---
    @PostMapping("/products/{productId}/variants")
    public ResponseEntity<CatalogDtos.VariantDto> createVariant(
            @PathVariable UUID productId, @Valid @RequestBody CatalogDtos.VariantUpsertRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(catalogService.upsertVariant(productId, null, req));
    }

    @PutMapping("/products/{productId}/variants/{variantId}")
    public CatalogDtos.VariantDto updateVariant(
            @PathVariable UUID productId, @PathVariable UUID variantId,
            @Valid @RequestBody CatalogDtos.VariantUpsertRequest req) {
        return catalogService.upsertVariant(productId, variantId, req);
    }

    @DeleteMapping("/products/{productId}/variants/{variantId}")
    public ResponseEntity<Void> deleteVariant(@PathVariable UUID productId, @PathVariable UUID variantId) {
        catalogService.deleteVariant(productId, variantId);
        return ResponseEntity.noContent().build();
    }

    // --- Product Images ---
    @PostMapping(value = "/products/{productId}/images/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<CatalogDtos.ProductImageDto> uploadImage(
            @PathVariable UUID productId,
            @RequestPart("file") MultipartFile file,
            @RequestParam(required = false) String altText,
            @RequestParam(defaultValue = "false") boolean primary,
            @RequestParam(defaultValue = "0") int displayOrder) {
        var stored = mediaStorageService.storeImage(file);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(catalogService.addImage(productId, stored.imageUrl(), stored.storageProvider(), stored.storageKey(), altText, primary, displayOrder));
    }

    @PostMapping("/products/{productId}/images/url")
    public ResponseEntity<CatalogDtos.ProductImageDto> addImageUrl(
            @PathVariable UUID productId, @Valid @RequestBody CatalogDtos.AddImageUrlRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(catalogService.addImage(productId, req.imageUrl(), "EXTERNAL_URL", null, req.altText(), req.primary(), req.displayOrder()));
    }

    @PatchMapping("/products/{productId}/images/{imageId}/primary")
    public ResponseEntity<Void> setPrimaryImage(@PathVariable UUID productId, @PathVariable UUID imageId) {
        catalogService.setPrimaryImage(productId, imageId);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/products/{productId}/images/reorder")
    public ResponseEntity<Void> reorderImages(@PathVariable UUID productId, @Valid @RequestBody CatalogDtos.ReorderImagesRequest req) {
        catalogService.reorderImages(productId, req.orderedImageIds());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/products/{productId}/images/{imageId}")
    public ResponseEntity<Void> deleteImage(@PathVariable UUID productId, @PathVariable UUID imageId) {
        catalogService.deleteImage(productId, imageId);
        return ResponseEntity.noContent().build();
    }

    // --- Inventory ---
    @GetMapping("/inventory")
    public List<CatalogDtos.InventoryRowDto> listInventory() { return catalogService.listInventory(); }

    @PutMapping("/inventory/{variantId}")
    public CatalogDtos.InventoryRowDto updateInventory(
            @PathVariable UUID variantId, @Valid @RequestBody CatalogDtos.InventoryUpdateRequest req) {
        return catalogService.updateInventory(variantId, req);
    }

    // --- Orders ---
    @GetMapping("/orders")
    public OperationsDtos.PageResponse<CommerceDtos.OrderDto> listOrders(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String orderStatus,
            @RequestParam(required = false) String paymentStatus,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return orderService.listOrdersAdmin(q, orderStatus, paymentStatus, fromDate, toDate, page, size);
    }

    @GetMapping("/orders/export.csv")
    public ResponseEntity<String> exportOrdersCsv() {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=nutriharvest-orders.csv")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(orderService.exportOrdersCsv());
    }

    @GetMapping("/orders/{orderId}")
    public CommerceDtos.OrderDto getOrder(@PathVariable UUID orderId) {
        return orderService.getOrderAdmin(orderId);
    }

    @PatchMapping("/orders/{orderId}/status")
    public CommerceDtos.OrderDto updateOrderStatus(
            @PathVariable UUID orderId, @Valid @RequestBody CommerceDtos.UpdateOrderStatusRequest req) {
        return orderService.updateOrderStatusAdmin(orderId, req, SecurityUtils.requireCurrentPrincipal());
    }

    @PutMapping("/orders/{orderId}/shipment")
    public CommerceDtos.OrderDto updateShipment(
            @PathVariable UUID orderId, @Valid @RequestBody CommerceDtos.UpdateShipmentRequest req) {
        return orderService.updateShipmentAdmin(orderId, req, SecurityUtils.requireCurrentPrincipal());
    }

    @PostMapping("/orders/{orderId}/refund")
    public CommerceDtos.OrderDto refundOrder(
            @PathVariable UUID orderId, @RequestBody CommerceDtos.RefundRequest req) {
        return orderService.processRefundAdmin(orderId, req, SecurityUtils.requireCurrentPrincipal());
    }

    // --- Customers & Admin Users ---
    @GetMapping("/customers")
    public OperationsDtos.PageResponse<AuthDtos.UserDto> listCustomers(
            @RequestParam(required = false, defaultValue = "") String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Page<User> res = userRepository.searchByRole("ROLE_CUSTOMER", q.trim(), PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
        return new OperationsDtos.PageResponse<>(
                res.getContent().stream().map(mapper::toUserDto).toList(),
                res.getNumber(), res.getSize(), res.getTotalElements(), res.getTotalPages()
        );
    }

    @GetMapping("/customers/{customerId}/orders")
    public OperationsDtos.PageResponse<CommerceDtos.OrderDto> customerOrders(@PathVariable UUID customerId) {
        return orderService.getCustomerOrders(customerId, 0, 50);
    }

    @PatchMapping("/users/{userId}/enabled")
    @Transactional
    public AuthDtos.UserDto setUserEnabled(@PathVariable UUID userId, @RequestBody Map<String, Boolean> body) {
        User u = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "User not found."));
        boolean enabled = Boolean.TRUE.equals(body.get("enabled"));
        u.setEnabled(enabled);
        u = userRepository.save(u);
        auditLogService.log(enabled ? "USER_ENABLED" : "USER_DISABLED", "USER", userId.toString(), Map.of("email", u.getEmail()));
        return mapper.toUserDto(u);
    }

    @GetMapping("/admins")
    public List<AuthDtos.UserDto> listAdmins() {
        return userRepository.searchByRole("ROLE_ADMIN", "", PageRequest.of(0, 50, Sort.by("createdAt"))).getContent()
                .stream().map(mapper::toUserDto).toList();
    }

    @PostMapping("/admins")
    @Transactional
    public ResponseEntity<AuthDtos.UserDto> createAdminUser(@Valid @RequestBody OperationsDtos.CreateAdminUserRequest req) {
        if (userRepository.existsByEmailIgnoreCase(req.email())) {
            throw new ApiException(HttpStatus.CONFLICT, "EMAIL_EXISTS", "Email already in use.");
        }
        String normalizedRole = req.roleName().startsWith("ROLE_") ? req.roleName().toUpperCase() : "ROLE_" + req.roleName().toUpperCase();
        Role role = roleRepository.findByName(normalizedRole)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "INVALID_ROLE", "Invalid role name."));
        User u = new User();
        u.setFullName(req.fullName().trim());
        u.setEmail(req.email().trim().toLowerCase());
        u.setMobileNumber(req.mobileNumber());
        u.setPasswordHash(passwordEncoder.encode(req.password()));
        u.setEnabled(true);
        u.setEmailVerified(true);
        u.setRoles(Set.of(role));
        u = userRepository.save(u);
        auditLogService.log("ADMIN_USER_CREATED", "USER", u.getId().toString(), Map.of("email", u.getEmail(), "role", normalizedRole));
        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toUserDto(u));
    }

    // --- Coupons ---
    @GetMapping("/coupons")
    public List<CommerceDtos.CouponDto> listCoupons() {
        return couponRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt")).stream().map(this::toCouponDto).toList();
    }

    @PostMapping("/coupons")
    public ResponseEntity<CommerceDtos.CouponDto> createCoupon(@Valid @RequestBody CommerceDtos.CouponUpsertRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(upsertCoupon(null, req));
    }

    @PutMapping("/coupons/{id}")
    public CommerceDtos.CouponDto updateCoupon(@PathVariable UUID id, @Valid @RequestBody CommerceDtos.CouponUpsertRequest req) {
        return upsertCoupon(id, req);
    }

    @DeleteMapping("/coupons/{id}")
    public ResponseEntity<Void> deleteCoupon(@PathVariable UUID id) {
        couponRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    private CommerceDtos.CouponDto upsertCoupon(UUID id, CommerceDtos.CouponUpsertRequest req) {
        Coupon c = id == null ? new Coupon() : couponRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Coupon not found."));
        c.setCode(req.code().trim().toUpperCase());
        c.setDescription(req.description());
        c.setDiscountType(Coupon.DiscountType.valueOf(req.discountType().toUpperCase()));
        c.setDiscountValue(req.discountValue());
        c.setMinOrderAmount(req.minOrderAmount() != null ? req.minOrderAmount() : java.math.BigDecimal.ZERO);
        c.setMaxDiscountAmount(req.maxDiscountAmount());
        c.setUsageLimit(req.usageLimit());
        c.setActive(req.active());
        c.setStartsAt(req.startsAt());
        c.setExpiresAt(req.expiresAt());
        return toCouponDto(couponRepository.save(c));
    }

    private CommerceDtos.CouponDto toCouponDto(Coupon c) {
        return new CommerceDtos.CouponDto(c.getId(), c.getCode(), c.getDescription(), c.getDiscountType().name(),
                c.getDiscountValue(), c.getMinOrderAmount(), c.getMaxDiscountAmount(), c.getUsageLimit(),
                c.getUsedCount(), c.isActive(), c.getStartsAt(), c.getExpiresAt());
    }

    // --- Wholesale ---
    @GetMapping("/wholesale/enquiries")
    public OperationsDtos.PageResponse<OperationsDtos.WholesaleEnquiryDto> listEnquiries(
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return wholesaleService.listEnquiries(status, page, size);
    }

    @PutMapping("/wholesale/enquiries/{id}")
    public OperationsDtos.WholesaleEnquiryDto updateEnquiry(
            @PathVariable UUID id, @Valid @RequestBody OperationsDtos.UpdateEnquiryRequest req) {
        return wholesaleService.updateEnquiry(id, req);
    }

    @PostMapping("/wholesale/enquiries/{id}/quotations")
    public ResponseEntity<OperationsDtos.QuotationDto> createQuotation(
            @PathVariable UUID id, @Valid @RequestBody OperationsDtos.CreateQuotationRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(wholesaleService.createQuotation(id, req, SecurityUtils.requireCurrentPrincipal()));
    }

    @PostMapping("/wholesale/quotations/{quotationId}/convert")
    public CommerceDtos.OrderDto convertQuotation(@PathVariable UUID quotationId) {
        return wholesaleService.convertQuotationToOrder(quotationId, SecurityUtils.requireCurrentPrincipal());
    }

    // --- Reviews ---
    @GetMapping("/reviews")
    public List<CatalogDtos.ReviewDto> listReviews() { return catalogService.listAllReviewsAdmin(); }

    @PatchMapping("/reviews/{id}/approval")
    public CatalogDtos.ReviewDto approveReview(@PathVariable UUID id, @RequestBody Map<String, Boolean> body) {
        return catalogService.setReviewApproval(id, Boolean.TRUE.equals(body.get("approved")));
    }

    // --- Banners ---
    @GetMapping("/banners")
    public List<OperationsDtos.BannerDto> listBanners() {
        return bannerRepository.findAllByOrderByDisplayOrderAsc().stream()
                .map(b -> new OperationsDtos.BannerDto(b.getId(), b.getTitle(), b.getSubtitle(), b.getSupportingText(),
                        b.getImageUrl(), b.getPrimaryCtaLabel(), b.getPrimaryCtaHref(),
                        b.getSecondaryCtaLabel(), b.getSecondaryCtaHref(), b.getDisplayOrder(), b.isActive()))
                .toList();
    }

    @PostMapping("/banners")
    public OperationsDtos.BannerDto createBanner(@Valid @RequestBody OperationsDtos.BannerUpsertRequest req) {
        return upsertBanner(null, req);
    }

    @PutMapping("/banners/{id}")
    public OperationsDtos.BannerDto updateBanner(@PathVariable UUID id, @Valid @RequestBody OperationsDtos.BannerUpsertRequest req) {
        return upsertBanner(id, req);
    }

    @DeleteMapping("/banners/{id}")
    public ResponseEntity<Void> deleteBanner(@PathVariable UUID id) {
        bannerRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    private OperationsDtos.BannerDto upsertBanner(UUID id, OperationsDtos.BannerUpsertRequest req) {
        HomepageBanner b = id == null ? new HomepageBanner() : bannerRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Banner not found."));
        b.setTitle(req.title());
        b.setSubtitle(req.subtitle());
        b.setSupportingText(req.supportingText());
        b.setImageUrl(req.imageUrl());
        b.setPrimaryCtaLabel(req.primaryCtaLabel());
        b.setPrimaryCtaHref(req.primaryCtaHref());
        b.setSecondaryCtaLabel(req.secondaryCtaLabel());
        b.setSecondaryCtaHref(req.secondaryCtaHref());
        b.setDisplayOrder(req.displayOrder());
        b.setActive(req.active());
        b = bannerRepository.save(b);
        return new OperationsDtos.BannerDto(b.getId(), b.getTitle(), b.getSubtitle(), b.getSupportingText(),
                b.getImageUrl(), b.getPrimaryCtaLabel(), b.getPrimaryCtaHref(),
                b.getSecondaryCtaLabel(), b.getSecondaryCtaHref(), b.getDisplayOrder(), b.isActive());
    }

    // --- Settings & Email Templates & Messages & Activity ---
    @GetMapping("/settings")
    public List<OperationsDtos.SettingDto> listSettings() {
        return settingsService.getAll().stream()
                .map(s -> new OperationsDtos.SettingDto(s.getSettingKey(), s.getSettingValue(), s.getSettingGroup(), s.getDescription(), s.getUpdatedAt()))
                .toList();
    }

    @PutMapping("/settings")
    public List<OperationsDtos.SettingDto> updateSettings(@Valid @RequestBody OperationsDtos.UpdateSettingsRequest req) {
        settingsService.updateSettings(req.settings());
        auditLogService.log("SETTINGS_UPDATED", "SETTINGS", "global", Map.of("keys", req.settings().keySet()));
        return listSettings();
    }

    @GetMapping("/email-templates")
    public List<OperationsDtos.EmailTemplateDto> listEmailTemplates() {
        return emailTemplateRepository.findAll(Sort.by("templateKey")).stream()
                .map(t -> new OperationsDtos.EmailTemplateDto(t.getId(), t.getTemplateKey(), t.getSubject(), t.getBodyHtml(), t.getDescription(), t.getUpdatedAt()))
                .toList();
    }

    @PutMapping("/email-templates/{id}")
    public OperationsDtos.EmailTemplateDto updateEmailTemplate(@PathVariable UUID id, @Valid @RequestBody OperationsDtos.UpdateEmailTemplateRequest req) {
        EmailTemplate t = emailTemplateRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Template not found."));
        t.setSubject(req.subject());
        t.setBodyHtml(req.bodyHtml());
        t = emailTemplateRepository.save(t);
        return new OperationsDtos.EmailTemplateDto(t.getId(), t.getTemplateKey(), t.getSubject(), t.getBodyHtml(), t.getDescription(), t.getUpdatedAt());
    }

    @GetMapping("/contact-messages")
    public List<ContactMessage> listContactMessages() {
        return contactMessageRepository.findAllByOrderByCreatedAtDesc();
    }

    @GetMapping("/activity-logs")
    public OperationsDtos.PageResponse<OperationsDtos.AdminActivityDto> listActivityLogs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size) {
        Page<AdminActivityLog> res = auditLogRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(page, size));
        return new OperationsDtos.PageResponse<>(
                res.getContent().stream().map(a -> new OperationsDtos.AdminActivityDto(
                        a.getId(), a.getAdminEmail(), a.getAction(), a.getEntityType(), a.getEntityId(), a.getDetails(), a.getCreatedAt()
                )).toList(),
                res.getNumber(), res.getSize(), res.getTotalElements(), res.getTotalPages()
        );
    }
}
