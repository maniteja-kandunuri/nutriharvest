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
import com.nutriharvest.service.AuthService;
import com.nutriharvest.service.CartService;
import com.nutriharvest.service.CatalogService;
import com.nutriharvest.service.OrderService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/customer")
@Tag(name = "Customer Account")
public class CustomerController {
    private final AuthService authService;
    private final OrderService orderService;
    private final CatalogService catalogService;
    private final CartService cartService;
    private final CustomerAddressRepository addressRepository;
    private final WishlistRepository wishlistRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final DtoMapper mapper;

    public CustomerController(AuthService authService,
                              OrderService orderService,
                              CatalogService catalogService,
                              CartService cartService,
                              CustomerAddressRepository addressRepository,
                              WishlistRepository wishlistRepository,
                              ProductRepository productRepository,
                              UserRepository userRepository,
                              DtoMapper mapper) {
        this.authService = authService;
        this.orderService = orderService;
        this.catalogService = catalogService;
        this.cartService = cartService;
        this.addressRepository = addressRepository;
        this.wishlistRepository = wishlistRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.mapper = mapper;
    }

    @GetMapping("/profile")
    public AuthDtos.UserDto getProfile() {
        return authService.getUserDto(SecurityUtils.requireCurrentUserId());
    }

    @PutMapping("/profile")
    public AuthDtos.UserDto updateProfile(@Valid @RequestBody AuthDtos.UpdateProfileRequest req) {
        return authService.updateProfile(SecurityUtils.requireCurrentUserId(), req);
    }

    @PostMapping("/change-password")
    public ResponseEntity<Map<String, String>> changePassword(@Valid @RequestBody AuthDtos.ChangePasswordRequest req) {
        authService.changePassword(SecurityUtils.requireCurrentUserId(), req);
        return ResponseEntity.ok(Map.of("message", "Password updated successfully. Please sign in again on other devices."));
    }

    @GetMapping("/addresses")
    public List<CommerceDtos.AddressDto> listAddresses() {
        return addressRepository.findByUserIdOrderByIsDefaultDescCreatedAtDesc(SecurityUtils.requireCurrentUserId())
                .stream().map(mapper::toAddressDto).toList();
    }

    @PostMapping("/addresses")
    @Transactional
    public ResponseEntity<CommerceDtos.AddressDto> createAddress(@Valid @RequestBody CommerceDtos.AddressRequest req) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        if (req.isDefault()) {
            addressRepository.findByUserIdOrderByIsDefaultDescCreatedAtDesc(userId).forEach(a -> {
                a.setDefault(false);
                addressRepository.save(a);
            });
        }
        CustomerAddress a = new CustomerAddress();
        a.setUser(userRepository.getReferenceById(userId));
        applyAddressFields(a, req);
        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toAddressDto(addressRepository.save(a)));
    }

    @PutMapping("/addresses/{id}")
    @Transactional
    public CommerceDtos.AddressDto updateAddress(@PathVariable UUID id, @Valid @RequestBody CommerceDtos.AddressRequest req) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        CustomerAddress a = addressRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Address not found."));
        if (req.isDefault()) {
            addressRepository.findByUserIdOrderByIsDefaultDescCreatedAtDesc(userId).forEach(other -> {
                if (!other.getId().equals(id)) {
                    other.setDefault(false);
                    addressRepository.save(other);
                }
            });
        }
        applyAddressFields(a, req);
        return mapper.toAddressDto(addressRepository.save(a));
    }

    @DeleteMapping("/addresses/{id}")
    @Transactional
    public ResponseEntity<Void> deleteAddress(@PathVariable UUID id) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        CustomerAddress a = addressRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Address not found."));
        addressRepository.delete(a);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/orders")
    public OperationsDtos.PageResponse<CommerceDtos.OrderDto> myOrders(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return orderService.getCustomerOrders(SecurityUtils.requireCurrentUserId(), page, size);
    }

    @GetMapping("/orders/{orderId}")
    public CommerceDtos.OrderDto myOrder(@PathVariable UUID orderId) {
        return orderService.getCustomerOrder(SecurityUtils.requireCurrentUserId(), orderId);
    }

    @PostMapping("/orders/{orderId}/cancel")
    public CommerceDtos.OrderDto cancelOrder(
            @PathVariable UUID orderId,
            @RequestBody(required = false) Map<String, String> body) {
        String reason = body != null ? body.get("reason") : "Cancelled by customer";
        return orderService.cancelOrderAsCustomer(SecurityUtils.requireCurrentUserId(), orderId, reason);
    }

    @PostMapping("/orders/{orderId}/reorder")
    public CommerceDtos.CartDto reorder(@PathVariable UUID orderId) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        CommerceDtos.OrderDto order = orderService.getCustomerOrder(userId, orderId);
        CommerceDtos.CartDto cart = null;
        for (var item : order.items()) {
            if (item.variantId() != null) {
                try {
                    cart = cartService.addItem(userId, null, new CommerceDtos.CartItemRequest(item.variantId(), item.quantity()));
                } catch (ApiException ignored) {}
            }
        }
        return cart != null ? cart : cartService.getCart(userId, null, null);
    }

    @GetMapping("/wishlist")
    @Transactional(readOnly = true)
    public List<CatalogDtos.ProductSummaryDto> getWishlist() {
        UUID userId = SecurityUtils.requireCurrentUserId();
        return wishlistRepository.findByUserId(userId)
                .map(w -> w.getItems().stream()
                        .map(WishlistItem::getProduct)
                        .filter(p -> p.getStatus() != Product.Status.ARCHIVED)
                        .map(mapper::toProductSummary)
                        .toList())
                .orElse(List.of());
    }

    @PostMapping("/wishlist/{productId}")
    @Transactional
    public ResponseEntity<Map<String, String>> addToWishlist(@PathVariable UUID productId) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        Product p = productRepository.findById(productId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Product not found."));
        Wishlist w = wishlistRepository.findByUserId(userId).orElseGet(() -> {
            Wishlist nw = new Wishlist();
            nw.setUser(userRepository.getReferenceById(userId));
            return wishlistRepository.save(nw);
        });
        boolean exists = w.getItems().stream().anyMatch(i -> i.getProduct().getId().equals(productId));
        if (!exists) {
            WishlistItem item = new WishlistItem();
            item.setWishlist(w);
            item.setProduct(p);
            w.getItems().add(item);
            wishlistRepository.save(w);
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("message", "Added to wishlist."));
    }

    @DeleteMapping("/wishlist/{productId}")
    @Transactional
    public ResponseEntity<Void> removeFromWishlist(@PathVariable UUID productId) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        wishlistRepository.findByUserId(userId).ifPresent(w -> {
            w.getItems().removeIf(i -> i.getProduct().getId().equals(productId));
            wishlistRepository.save(w);
        });
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/products/{productId}/reviews")
    public ResponseEntity<CatalogDtos.ReviewDto> submitReview(
            @PathVariable UUID productId,
            @Valid @RequestBody CatalogDtos.CreateReviewRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(catalogService.submitReview(productId, SecurityUtils.requireCurrentUserId(), req));
    }

    private void applyAddressFields(CustomerAddress a, CommerceDtos.AddressRequest req) {
        a.setLabel(req.label().trim());
        a.setRecipientName(req.recipientName().trim());
        a.setPhone(req.phone().trim());
        a.setLine1(req.line1().trim());
        a.setLine2(req.line2());
        a.setLandmark(req.landmark());
        a.setCity(req.city().trim());
        a.setState(req.state().trim());
        a.setPostalCode(req.postalCode().trim());
        a.setCountry(req.country() != null && !req.country().isBlank() ? req.country().trim() : "India");
        a.setDefault(req.isDefault());
    }
}
