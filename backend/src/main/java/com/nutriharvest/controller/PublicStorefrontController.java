package com.nutriharvest.controller;

import com.nutriharvest.dto.CatalogDtos;
import com.nutriharvest.dto.CommerceDtos;
import com.nutriharvest.dto.OperationsDtos;
import com.nutriharvest.entity.ContactMessage;
import com.nutriharvest.entity.NewsletterSubscriber;
import com.nutriharvest.entity.User;
import com.nutriharvest.repository.*;
import com.nutriharvest.security.SecurityUtils;
import com.nutriharvest.service.*;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.nio.file.Files;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Public Storefront")
public class PublicStorefrontController {
    private final CatalogService catalogService;
    private final OrderService orderService;
    private final CartService cartService;
    private final WholesaleService wholesaleService;
    private final SettingsService settingsService;
    private final MediaStorageService mediaStorageService;
    private final HomepageBannerRepository bannerRepository;
    private final ContactMessageRepository contactRepository;
    private final NewsletterSubscriberRepository newsletterRepository;
    private final UserRepository userRepository;

    public PublicStorefrontController(CatalogService catalogService,
                                      OrderService orderService,
                                      CartService cartService,
                                      WholesaleService wholesaleService,
                                      SettingsService settingsService,
                                      MediaStorageService mediaStorageService,
                                      HomepageBannerRepository bannerRepository,
                                      ContactMessageRepository contactRepository,
                                      NewsletterSubscriberRepository newsletterRepository,
                                      UserRepository userRepository) {
        this.catalogService = catalogService;
        this.orderService = orderService;
        this.cartService = cartService;
        this.wholesaleService = wholesaleService;
        this.settingsService = settingsService;
        this.mediaStorageService = mediaStorageService;
        this.bannerRepository = bannerRepository;
        this.contactRepository = contactRepository;
        this.newsletterRepository = newsletterRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/public/storefront-config")
    public Map<String, Object> getStorefrontConfig() {
        List<OperationsDtos.BannerDto> banners = bannerRepository.findByActiveTrueOrderByDisplayOrderAsc().stream()
                .map(b -> new OperationsDtos.BannerDto(
                        b.getId(), b.getTitle(), b.getSubtitle(), b.getSupportingText(),
                        b.getImageUrl(), b.getPrimaryCtaLabel(), b.getPrimaryCtaHref(),
                        b.getSecondaryCtaLabel(), b.getSecondaryCtaHref(), b.getDisplayOrder(), b.isActive()
                )).toList();
        return Map.of(
                "settings", settingsService.getPublicSettings(),
                "banners", banners,
                "categories", catalogService.getPublicCategories(),
                "recentReviews", catalogService.getRecentApprovedReviews()
        );
    }

    @GetMapping("/categories")
    public List<CatalogDtos.CategoryDto> getCategories() {
        return catalogService.getPublicCategories();
    }

    @GetMapping("/products")
    public OperationsDtos.PageResponse<CatalogDtos.ProductSummaryDto> searchProducts(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Boolean inStock,
            @RequestParam(required = false) Boolean featured,
            @RequestParam(required = false) Boolean bestseller,
            @RequestParam(required = false, defaultValue = "false") Boolean includeDraftPreview,
            @RequestParam(required = false, defaultValue = "popular") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        return catalogService.searchPublicProducts(q, category, minPrice, maxPrice, inStock, featured, bestseller, includeDraftPreview, sort, page, size);
    }

    @GetMapping("/products/{slug}")
    public CatalogDtos.ProductDetailDto getProductBySlug(
            @PathVariable String slug,
            @RequestParam(required = false, defaultValue = "false") boolean preview) {
        return catalogService.getPublicProductBySlug(slug, preview);
    }

    @GetMapping("/products/{id}/related")
    public List<CatalogDtos.ProductSummaryDto> getRelated(@PathVariable UUID id) {
        return catalogService.getRelatedProducts(id);
    }

    @GetMapping("/products/{id}/reviews")
    public List<CatalogDtos.ReviewDto> getReviews(@PathVariable UUID id) {
        return catalogService.getApprovedReviews(id);
    }

    @GetMapping("/tracking/{orderNumber}")
    public CommerceDtos.OrderTrackingDto trackOrder(@PathVariable String orderNumber) {
        return orderService.trackOrder(orderNumber);
    }

    @PostMapping("/coupons/validate")
    public CommerceDtos.CouponValidateResponse validateCoupon(@Valid @RequestBody CommerceDtos.CouponValidateRequest req) {
        return cartService.validateCoupon(req.code(), req.subtotal());
    }

    @PostMapping("/wholesale/enquiries")
    public ResponseEntity<OperationsDtos.WholesaleEnquiryDto> submitWholesaleEnquiry(
            @Valid @RequestBody OperationsDtos.WholesaleEnquiryRequest req) {
        User user = SecurityUtils.currentPrincipal()
                .flatMap(p -> userRepository.findById(p.getId()))
                .orElse(null);
        return ResponseEntity.status(HttpStatus.CREATED).body(wholesaleService.submitEnquiry(user, req));
    }

    @PostMapping("/contact")
    public ResponseEntity<Map<String, String>> submitContact(@Valid @RequestBody OperationsDtos.ContactRequest req) {
        ContactMessage msg = new ContactMessage();
        msg.setName(req.name().trim());
        msg.setEmail(req.email().trim().toLowerCase());
        msg.setPhone(req.phone());
        msg.setSubject(req.subject().trim());
        msg.setMessage(req.message().trim());
        contactRepository.save(msg);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("message", "Thank you for reaching out. Our team will respond shortly."));
    }

    @PostMapping("/newsletter/subscribe")
    public ResponseEntity<Map<String, String>> subscribeNewsletter(@Valid @RequestBody OperationsDtos.NewsletterRequest req) {
        String email = req.email().trim().toLowerCase();
        newsletterRepository.findByEmailIgnoreCase(email).ifPresentOrElse(
                sub -> { sub.setActive(true); newsletterRepository.save(sub); },
                () -> {
                    NewsletterSubscriber sub = new NewsletterSubscriber();
                    sub.setEmail(email);
                    sub.setActive(true);
                    newsletterRepository.save(sub);
                }
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("message", "You are subscribed to NutriHarvest updates."));
    }

    @PostMapping("/payments/razorpay/webhook")
    public ResponseEntity<Map<String, String>> razorpayWebhook(
            @RequestBody String rawPayload,
            @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature,
            @RequestHeader(value = "X-Razorpay-Event-Id", required = false) String eventId) {
        orderService.handleRazorpayWebhook(rawPayload, signature, eventId);
        return ResponseEntity.ok(Map.of("status", "ok"));
    }

    @GetMapping("/media/files/{filename}")
    public ResponseEntity<Resource> serveUploadedMedia(@PathVariable String filename) {
        Resource resource = mediaStorageService.loadLocalFile(filename);
        String contentType = "application/octet-stream";
        try {
            String probed = Files.probeContentType(resource.getFile().toPath());
            if (probed != null) contentType = probed;
        } catch (Exception ignored) {}
        return ResponseEntity.ok()
                .header(HttpHeaders.CACHE_CONTROL, "public, max-age=86400")
                .contentType(MediaType.parseMediaType(contentType))
                .body(resource);
    }
}
