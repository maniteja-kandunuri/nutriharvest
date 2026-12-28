package com.nutriharvest.controller;

import com.nutriharvest.dto.CommerceDtos;
import com.nutriharvest.security.SecurityUtils;
import com.nutriharvest.security.UserPrincipal;
import com.nutriharvest.service.CartService;
import com.nutriharvest.service.OrderService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Cart & Checkout")
public class CartCheckoutController {
    private final CartService cartService;
    private final OrderService orderService;

    public CartCheckoutController(CartService cartService, OrderService orderService) {
        this.cartService = cartService;
        this.orderService = orderService;
    }

    private UUID currentUserIdOrNull() {
        return SecurityUtils.currentPrincipal().map(UserPrincipal::getId).orElse(null);
    }

    @GetMapping("/cart")
    public CommerceDtos.CartDto getCart(
            @RequestHeader(value = "X-Cart-Session", required = false) String sessionKey,
            @RequestParam(required = false) String couponCode) {
        return cartService.getCart(currentUserIdOrNull(), sessionKey, couponCode);
    }

    @PostMapping("/cart/items")
    public CommerceDtos.CartDto addItem(
            @RequestHeader(value = "X-Cart-Session", required = false) String sessionKey,
            @Valid @RequestBody CommerceDtos.CartItemRequest req) {
        return cartService.addItem(currentUserIdOrNull(), sessionKey, req);
    }

    @PutMapping("/cart/items/{itemId}")
    public CommerceDtos.CartDto updateItem(
            @RequestHeader(value = "X-Cart-Session", required = false) String sessionKey,
            @PathVariable UUID itemId,
            @Valid @RequestBody CommerceDtos.UpdateCartItemRequest req) {
        return cartService.updateItem(currentUserIdOrNull(), sessionKey, itemId, req.quantity());
    }

    @DeleteMapping("/cart/items/{itemId}")
    public CommerceDtos.CartDto removeItem(
            @RequestHeader(value = "X-Cart-Session", required = false) String sessionKey,
            @PathVariable UUID itemId) {
        return cartService.removeItem(currentUserIdOrNull(), sessionKey, itemId);
    }

    @PostMapping("/checkout")
    public CommerceDtos.CheckoutResponse checkout(
            @RequestHeader(value = "X-Cart-Session", required = false) String sessionKey,
            @Valid @RequestBody CommerceDtos.CheckoutRequest req) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        return orderService.checkout(userId, sessionKey, req);
    }

    @PostMapping("/payments/razorpay/verify")
    public CommerceDtos.OrderDto verifyPayment(@Valid @RequestBody CommerceDtos.RazorpayVerifyRequest req) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        return orderService.verifyRazorpayPayment(userId, req);
    }

    @PostMapping("/payments/razorpay/failure")
    public ResponseEntity<Map<String, String>> recordFailure(@Valid @RequestBody CommerceDtos.RazorpayFailureRequest req) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        orderService.recordPaymentFailure(userId, req);
        return ResponseEntity.ok(Map.of("status", "recorded"));
    }
}
