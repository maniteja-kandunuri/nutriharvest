package com.nutriharvest.service;

import com.nutriharvest.dto.CommerceDtos;
import com.nutriharvest.entity.*;
import com.nutriharvest.exception.ApiException;
import com.nutriharvest.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.*;

@Service
public class CartService {
    private final CartRepository cartRepository;
    private final ProductVariantRepository variantRepository;
    private final UserRepository userRepository;
    private final CouponRepository couponRepository;
    private final SettingsService settingsService;

    public CartService(CartRepository cartRepository,
                       ProductVariantRepository variantRepository,
                       UserRepository userRepository,
                       CouponRepository couponRepository,
                       SettingsService settingsService) {
        this.cartRepository = cartRepository;
        this.variantRepository = variantRepository;
        this.userRepository = userRepository;
        this.couponRepository = couponRepository;
        this.settingsService = settingsService;
    }

    @Transactional
    public Cart getOrCreateCart(UUID userId, String sessionKey) {
        if (userId != null) {
            Optional<Cart> userCart = cartRepository.findByUserId(userId);
            if (userCart.isPresent()) {
                return userCart.get();
            }
            if (sessionKey != null && !sessionKey.isBlank()) {
                Optional<Cart> guestCart = cartRepository.findBySessionKey(sessionKey);
                if (guestCart.isPresent()) {
                    Cart c = guestCart.get();
                    c.setUser(userRepository.getReferenceById(userId));
                    c.setSessionKey(null);
                    return cartRepository.save(c);
                }
            }
            Cart created = new Cart();
            created.setUser(userRepository.getReferenceById(userId));
            return cartRepository.save(created);
        }
        String key = (sessionKey == null || sessionKey.isBlank()) ? UUID.randomUUID().toString() : sessionKey.trim();
        return cartRepository.findBySessionKey(key).orElseGet(() -> {
            Cart c = new Cart();
            c.setSessionKey(key);
            return cartRepository.save(c);
        });
    }

    @Transactional
    public CommerceDtos.CartDto getCart(UUID userId, String sessionKey, String couponCode) {
        Cart cart = getOrCreateCart(userId, sessionKey);
        return buildCartDto(cart, couponCode);
    }

    @Transactional
    public CommerceDtos.CartDto addItem(UUID userId, String sessionKey, CommerceDtos.CartItemRequest req) {
        Cart cart = getOrCreateCart(userId, sessionKey);
        ProductVariant variant = variantRepository.findById(req.variantId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "VARIANT_NOT_FOUND", "Selected pack size was not found."));
        validateVariantPurchasable(variant, req.quantity());

        Optional<CartItem> existing = cart.getItems().stream()
                .filter(i -> i.getVariant().getId().equals(variant.getId()))
                .findFirst();
        if (existing.isPresent()) {
            int nextQty = existing.get().getQuantity() + req.quantity();
            validateVariantPurchasable(variant, nextQty);
            existing.get().setQuantity(nextQty);
        } else {
            CartItem item = new CartItem();
            item.setCart(cart);
            item.setVariant(variant);
            item.setQuantity(req.quantity());
            cart.getItems().add(item);
        }
        cart = cartRepository.save(cart);
        return buildCartDto(cart, null);
    }

    @Transactional
    public CommerceDtos.CartDto updateItem(UUID userId, String sessionKey, UUID itemId, int quantity) {
        Cart cart = getOrCreateCart(userId, sessionKey);
        CartItem item = cart.getItems().stream()
                .filter(i -> i.getId().equals(itemId))
                .findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ITEM_NOT_FOUND", "Cart item not found."));
        validateVariantPurchasable(item.getVariant(), quantity);
        item.setQuantity(quantity);
        cart = cartRepository.save(cart);
        return buildCartDto(cart, null);
    }

    @Transactional
    public CommerceDtos.CartDto removeItem(UUID userId, String sessionKey, UUID itemId) {
        Cart cart = getOrCreateCart(userId, sessionKey);
        cart.getItems().removeIf(i -> i.getId().equals(itemId));
        cart = cartRepository.save(cart);
        return buildCartDto(cart, null);
    }

    @Transactional
    public void clearCart(Cart cart) {
        cart.getItems().clear();
        cartRepository.save(cart);
    }

    public CommerceDtos.CouponValidateResponse validateCoupon(String code, BigDecimal subtotal) {
        if (code == null || code.isBlank()) {
            return new CommerceDtos.CouponValidateResponse(false, "", "Please enter a coupon code.", BigDecimal.ZERO);
        }
        Optional<Coupon> opt = couponRepository.findByCodeIgnoreCase(code.trim());
        if (opt.isEmpty()) {
            return new CommerceDtos.CouponValidateResponse(false, code.trim().toUpperCase(), "Coupon code not found.", BigDecimal.ZERO);
        }
        Coupon c = opt.get();
        Instant now = Instant.now();
        if (!c.isActive() || (c.getStartsAt() != null && now.isBefore(c.getStartsAt())) ||
                (c.getExpiresAt() != null && now.isAfter(c.getExpiresAt()))) {
            return new CommerceDtos.CouponValidateResponse(false, c.getCode(), "This coupon is expired or inactive.", BigDecimal.ZERO);
        }
        if (c.getUsageLimit() != null && c.getUsedCount() >= c.getUsageLimit()) {
            return new CommerceDtos.CouponValidateResponse(false, c.getCode(), "This coupon has reached its usage limit.", BigDecimal.ZERO);
        }
        if (subtotal.compareTo(c.getMinOrderAmount()) < 0) {
            return new CommerceDtos.CouponValidateResponse(false, c.getCode(),
                    "Minimum order amount of INR " + c.getMinOrderAmount() + " required.", BigDecimal.ZERO);
        }
        BigDecimal discount;
        if (c.getDiscountType() == Coupon.DiscountType.PERCENTAGE) {
            discount = subtotal.multiply(c.getDiscountValue()).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            if (c.getMaxDiscountAmount() != null && discount.compareTo(c.getMaxDiscountAmount()) > 0) {
                discount = c.getMaxDiscountAmount();
            }
        } else {
            discount = c.getDiscountValue();
        }
        if (discount.compareTo(subtotal) > 0) discount = subtotal;
        return new CommerceDtos.CouponValidateResponse(true, c.getCode(), "Coupon applied!", discount.setScale(2, RoundingMode.HALF_UP));
    }

    public BigDecimal calculateShipping(BigDecimal taxableSubtotal, String shippingMethod) {
        if (taxableSubtotal.compareTo(BigDecimal.ZERO) <= 0) return BigDecimal.ZERO;
        if ("EXPRESS".equalsIgnoreCase(shippingMethod)) {
            return settingsService.getDecimal("express_shipping_fee", new BigDecimal("140.00"));
        }
        BigDecimal threshold = settingsService.getDecimal("free_shipping_threshold", new BigDecimal("999.00"));
        if (taxableSubtotal.compareTo(threshold) >= 0) return BigDecimal.ZERO;
        return settingsService.getDecimal("flat_shipping_fee", new BigDecimal("60.00"));
    }

    public CommerceDtos.CartDto buildCartDto(Cart cart, String couponCode) {
        BigDecimal defaultTaxRate = settingsService.getDecimal("default_tax_rate", new BigDecimal("5.00"));
        List<CommerceDtos.CartItemDto> items = new ArrayList<>();
        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal taxTotal = BigDecimal.ZERO;
        int totalItems = 0;

        for (CartItem ci : cart.getItems()) {
            ProductVariant v = ci.getVariant();
            Product p = v.getProduct();
            BigDecimal unit = v.effectivePrice() != null ? v.effectivePrice() : BigDecimal.ZERO;
            BigDecimal line = unit.multiply(BigDecimal.valueOf(ci.getQuantity())).setScale(2, RoundingMode.HALF_UP);
            BigDecimal rate = p.getTaxRate() != null ? p.getTaxRate() : defaultTaxRate;
            subtotal = subtotal.add(line);
            taxTotal = taxTotal.add(line.multiply(rate).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP));
            totalItems += ci.getQuantity();

            String img = p.getImages().stream().filter(ProductImage::isPrimary).map(ProductImage::getImageUrl)
                    .findFirst().orElse(p.getImages().isEmpty() ? null : p.getImages().get(0).getImageUrl());
            int stock = v.getInventory() != null ? v.getInventory().getQuantityAvailable() : 0;

            items.add(new CommerceDtos.CartItemDto(
                    ci.getId(), p.getId(), p.getName(), p.getSlug(), img,
                    v.getId(), v.getPackSizeLabel(), v.getSku(), unit, v.getPrice(),
                    ci.getQuantity(), stock, rate, line
            ));
        }

        BigDecimal discount = BigDecimal.ZERO;
        String appliedCoupon = null;
        if (couponCode != null && !couponCode.isBlank()) {
            var res = validateCoupon(couponCode, subtotal);
            if (res.valid()) {
                discount = res.discountAmount();
                appliedCoupon = res.code();
            }
        }
        BigDecimal afterDiscount = subtotal.subtract(discount).max(BigDecimal.ZERO);
        BigDecimal shipping = calculateShipping(afterDiscount, "STANDARD");
        BigDecimal total = afterDiscount.add(taxTotal).add(shipping).setScale(2, RoundingMode.HALF_UP);

        return new CommerceDtos.CartDto(
                cart.getId(), cart.getSessionKey(), items, totalItems,
                subtotal.setScale(2, RoundingMode.HALF_UP),
                discount.setScale(2, RoundingMode.HALF_UP),
                shipping.setScale(2, RoundingMode.HALF_UP),
                taxTotal.setScale(2, RoundingMode.HALF_UP),
                total, appliedCoupon
        );
    }

    private void validateVariantPurchasable(ProductVariant v, int requestedQty) {
        if (!v.isActive() || v.getProduct().getStatus() != Product.Status.PUBLISHED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "NOT_PURCHASABLE", "This product is not currently available for purchase.");
        }
        if (v.getPrice() == null || v.getPrice().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "PRICE_UNCONFIRMED", "Pricing for this variant has not been finalised yet.");
        }
        int stock = v.getInventory() != null ? v.getInventory().getQuantityAvailable() : 0;
        if (stock < requestedQty) {
            throw new ApiException(HttpStatus.CONFLICT, "INSUFFICIENT_STOCK",
                    "Only " + stock + " unit(s) available for " + v.getProduct().getName() + " (" + v.getPackSizeLabel() + ").");
        }
    }
}
