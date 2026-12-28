package com.nutriharvest.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nutriharvest.dto.CommerceDtos;
import com.nutriharvest.dto.OperationsDtos;
import com.nutriharvest.entity.*;
import com.nutriharvest.exception.ApiException;
import com.nutriharvest.mapper.DtoMapper;
import com.nutriharvest.repository.*;
import com.nutriharvest.security.UserPrincipal;
import com.nutriharvest.validation.SlugUtils;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class OrderService {
    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentWebhookEventRepository webhookEventRepository;
    private final CustomerAddressRepository addressRepository;
    private final InventoryRepository inventoryRepository;
    private final CouponRepository couponRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final CartService cartService;
    private final RazorpayPaymentService razorpayService;
    private final ShippingProviderService shippingProviderService;
    private final EmailNotificationService emailService;
    private final SettingsService settingsService;
    private final AuditLogService auditLogService;
    private final DtoMapper mapper;
    private final ObjectMapper objectMapper;

    public OrderService(OrderRepository orderRepository,
                        PaymentRepository paymentRepository,
                        PaymentWebhookEventRepository webhookEventRepository,
                        CustomerAddressRepository addressRepository,
                        InventoryRepository inventoryRepository,
                        CouponRepository couponRepository,
                        UserRepository userRepository,
                        ProductRepository productRepository,
                        CartService cartService,
                        RazorpayPaymentService razorpayService,
                        ShippingProviderService shippingProviderService,
                        EmailNotificationService emailService,
                        SettingsService settingsService,
                        AuditLogService auditLogService,
                        DtoMapper mapper,
                        ObjectMapper objectMapper) {
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
        this.webhookEventRepository = webhookEventRepository;
        this.addressRepository = addressRepository;
        this.inventoryRepository = inventoryRepository;
        this.couponRepository = couponRepository;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.cartService = cartService;
        this.razorpayService = razorpayService;
        this.shippingProviderService = shippingProviderService;
        this.emailService = emailService;
        this.settingsService = settingsService;
        this.auditLogService = auditLogService;
        this.mapper = mapper;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public CommerceDtos.CheckoutResponse checkout(UUID userId, String cartSession, CommerceDtos.CheckoutRequest req) {
        Cart cart = cartService.getOrCreateCart(userId, cartSession);
        if (cart.getItems().isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "EMPTY_CART", "Your cart is empty.");
        }

        Order.PaymentMethod paymentMethod = parsePaymentMethod(req.paymentMethod());
        if (paymentMethod == Order.PaymentMethod.COD && !settingsService.getBoolean("cod_enabled", true)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "COD_DISABLED", "Cash on Delivery is currently disabled.");
        }
        if (paymentMethod == Order.PaymentMethod.WHOLESALE_INVOICE) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PAYMENT_METHOD", "Please use the Wholesale Enquiry page for invoice orders.");
        }

        String addressJson = resolveShippingAddressJson(userId, req);
        BigDecimal defaultTaxRate = settingsService.getDecimal("default_tax_rate", new BigDecimal("5.00"));

        Order order = new Order();
        order.setOrderNumber(generateOrderNumber());
        order.setUser(userRepository.getReferenceById(userId));
        order.setCustomerName(req.customerName().trim());
        order.setCustomerEmail(req.customerEmail().trim().toLowerCase());
        order.setCustomerPhone(req.customerPhone().trim());
        order.setShippingAddressSnapshot(addressJson);
        order.setOrderStatus(Order.OrderStatus.ORDER_PLACED);
        order.setPaymentMethod(paymentMethod);
        order.setPaymentStatus(Order.PaymentStatus.PENDING);
        order.setShippingMethod(req.shippingMethod().toUpperCase());
        order.setNotes(req.notes());

        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal taxTotal = BigDecimal.ZERO;

        List<CartItem> itemsSnapshot = new ArrayList<>(cart.getItems());
        for (CartItem ci : itemsSnapshot) {
            ProductVariant v = ci.getVariant();
            Product p = v.getProduct();
            if (!v.isActive() || p.getStatus() != Product.Status.PUBLISHED || v.getPrice() == null) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "ITEM_UNAVAILABLE",
                        p.getName() + " (" + v.getPackSizeLabel() + ") is no longer available.");
            }
            UUID productId = p.getId();
            UUID variantId = v.getId();
            String productName = p.getName();
            String productSlug = p.getSlug();
            String variantLabel = v.getPackSizeLabel();
            String sku = v.getSku();
            BigDecimal unitPrice = v.effectivePrice();
            BigDecimal taxRate = p.getTaxRate() != null ? p.getTaxRate() : defaultTaxRate;
            String primaryImg = p.getImages().stream().filter(ProductImage::isPrimary).map(ProductImage::getImageUrl)
                    .findFirst().orElse(p.getImages().isEmpty() ? null : p.getImages().get(0).getImageUrl());

            // Concurrency-safe atomic stock check & reservation/deduction
            int updated = inventoryRepository.decrementStockIfAvailable(variantId, ci.getQuantity());
            if (updated == 0) {
                throw new ApiException(HttpStatus.CONFLICT, "INSUFFICIENT_STOCK",
                        "Insufficient stock for " + productName + " (" + variantLabel + "). Please update your cart.");
            }

            BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(ci.getQuantity())).setScale(2, RoundingMode.HALF_UP);
            BigDecimal lineTax = lineTotal.multiply(taxRate).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);

            subtotal = subtotal.add(lineTotal);
            taxTotal = taxTotal.add(lineTax);

            OrderItem oi = new OrderItem();
            oi.setOrder(order);
            oi.setProductId(productId);
            oi.setVariantId(variantId);
            oi.setProductName(productName);
            oi.setProductSlug(productSlug);
            oi.setVariantLabel(variantLabel);
            oi.setSku(sku);
            oi.setImageUrl(primaryImg);
            oi.setUnitPrice(unitPrice);
            oi.setQuantity(ci.getQuantity());
            oi.setTaxRate(taxRate);
            oi.setLineTotal(lineTotal);
            order.getItems().add(oi);
        }
        order.setStockDeducted(true);

        BigDecimal discount = BigDecimal.ZERO;
        if (req.couponCode() != null && !req.couponCode().isBlank()) {
            var res = cartService.validateCoupon(req.couponCode(), subtotal);
            if (!res.valid()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_COUPON", res.message());
            }
            discount = res.discountAmount();
            order.setCouponCode(res.code());
            couponRepository.findByCodeIgnoreCase(res.code()).ifPresent(c -> {
                c.setUsedCount(c.getUsedCount() + 1);
                couponRepository.save(c);
            });
        }

        BigDecimal afterDiscount = subtotal.subtract(discount).max(BigDecimal.ZERO);
        BigDecimal shipping = cartService.calculateShipping(afterDiscount, req.shippingMethod());
        BigDecimal total = afterDiscount.add(taxTotal).add(shipping).setScale(2, RoundingMode.HALF_UP);

        order.setSubtotalAmount(subtotal.setScale(2, RoundingMode.HALF_UP));
        order.setDiscountAmount(discount.setScale(2, RoundingMode.HALF_UP));
        order.setShippingAmount(shipping.setScale(2, RoundingMode.HALF_UP));
        order.setTaxAmount(taxTotal.setScale(2, RoundingMode.HALF_UP));
        order.setTotalAmount(total);

        recordHistory(order, null, Order.OrderStatus.ORDER_PLACED, "Order placed via checkout", userId, order.getCustomerName());
        order = orderRepository.save(order);

        boolean razorpayRequired = paymentMethod == Order.PaymentMethod.RAZORPAY;
        boolean razorpayConfigured = false;
        String keyId = "";
        String rzpOrderId = null;
        long paise = razorpayService.toPaise(total);

        if (razorpayRequired) {
            var rzp = razorpayService.createOrder(order);
            razorpayConfigured = rzp.configured();
            keyId = rzp.keyId();
            rzpOrderId = rzp.razorpayOrderId();

            Payment payment = new Payment();
            payment.setOrder(order);
            payment.setProvider("RAZORPAY");
            payment.setProviderOrderId(rzpOrderId);
            payment.setAmount(total);
            payment.setCurrency("INR");
            payment.setStatus(Payment.Status.CREATED);
            paymentRepository.save(payment);
            order.getPayments().add(payment);
        }

        Cart managedCart = cartService.getOrCreateCart(userId, cartSession);
        cartService.clearCart(managedCart);

        emailService.sendTemplatedEmail("ORDER_CONFIRMATION", order.getCustomerEmail(), Map.of(
                "orderNumber", order.getOrderNumber(),
                "customerName", order.getCustomerName(),
                "totalAmount", total.toPlainString()
        ));

        return new CommerceDtos.CheckoutResponse(
                mapper.toOrderDto(order, settingsService.getCancellableStatuses()),
                razorpayRequired, razorpayConfigured, keyId, rzpOrderId, paise, "INR"
        );
    }

    @Transactional
    public CommerceDtos.OrderDto verifyRazorpayPayment(UUID userId, CommerceDtos.RazorpayVerifyRequest req) {
        Order order = orderRepository.findByIdAndUserId(req.orderId(), userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ORDER_NOT_FOUND", "Order not found."));

        // Duplicate payment guard
        if (order.getPaymentStatus() == Order.PaymentStatus.PAID) {
            return mapper.toOrderDto(order, settingsService.getCancellableStatuses());
        }
        if (paymentRepository.findByProviderPaymentId(req.razorpayPaymentId()).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_PAYMENT", "This payment ID has already been processed.");
        }
        if (!razorpayService.verifyPaymentSignature(req.razorpayOrderId(), req.razorpayPaymentId(), req.razorpaySignature())) {
            markPaymentFailed(order, "Signature verification failed");
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_SIGNATURE", "Payment signature verification failed.");
        }

        final Order targetOrder = order;
        Payment payment = paymentRepository.findByProviderOrderId(req.razorpayOrderId())
                .orElseGet(() -> {
                    Payment p = new Payment();
                    p.setOrder(targetOrder);
                    p.setProvider("RAZORPAY");
                    p.setProviderOrderId(req.razorpayOrderId());
                    p.setAmount(targetOrder.getTotalAmount());
                    return p;
                });
        payment.setProviderPaymentId(req.razorpayPaymentId());
        payment.setProviderSignature(req.razorpaySignature());
        payment.setStatus(Payment.Status.CAPTURED);
        paymentRepository.save(payment);

        Order.OrderStatus prev = order.getOrderStatus();
        order.setPaymentStatus(Order.PaymentStatus.PAID);
        order.setOrderStatus(Order.OrderStatus.PAYMENT_CONFIRMED);
        recordHistory(order, prev, Order.OrderStatus.PAYMENT_CONFIRMED, "Razorpay payment verified: " + req.razorpayPaymentId(), userId, order.getCustomerName());
        order = orderRepository.save(order);

        emailService.sendTemplatedEmail("PAYMENT_CONFIRMED", order.getCustomerEmail(), Map.of(
                "orderNumber", order.getOrderNumber(),
                "customerName", order.getCustomerName()
        ));
        return mapper.toOrderDto(order, settingsService.getCancellableStatuses());
    }

    @Transactional
    public void recordPaymentFailure(UUID userId, CommerceDtos.RazorpayFailureRequest req) {
        Order order = orderRepository.findByIdAndUserId(req.orderId(), userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ORDER_NOT_FOUND", "Order not found."));
        if (order.getPaymentStatus() == Order.PaymentStatus.PAID) return;
        markPaymentFailed(order, req.reason() != null ? req.reason() : "Payment cancelled or failed");
    }

    @Transactional
    public void handleRazorpayWebhook(String rawPayload, String signature, String eventIdHeader) {
        if (!razorpayService.verifyWebhookSignature(rawPayload, signature)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_WEBHOOK_SIGNATURE", "Invalid Razorpay webhook signature.");
        }
        try {
            JsonNode root = objectMapper.readTree(rawPayload);
            String eventType = root.path("event").asText("unknown");
            String eventId = (eventIdHeader != null && !eventIdHeader.isBlank())
                    ? eventIdHeader
                    : razorpayService.hmacSha256Hex(rawPayload, "event-id");

            if (webhookEventRepository.existsByEventId(eventId)) {
                return; // Idempotent skip
            }
            PaymentWebhookEvent ev = new PaymentWebhookEvent();
            ev.setProvider("RAZORPAY");
            ev.setEventId(eventId);
            ev.setEventType(eventType);
            ev.setPayload(rawPayload);
            webhookEventRepository.save(ev);

            JsonNode entity = root.path("payload").path("payment").path("entity");
            String rzpOrderId = entity.path("order_id").asText("");
            String rzpPaymentId = entity.path("id").asText("");

            if ("payment.captured".equals(eventType) && !rzpOrderId.isBlank()) {
                paymentRepository.findByProviderOrderId(rzpOrderId).ifPresent(p -> {
                    if (p.getStatus() != Payment.Status.CAPTURED) {
                        p.setProviderPaymentId(rzpPaymentId);
                        p.setStatus(Payment.Status.CAPTURED);
                        paymentRepository.save(p);
                        Order o = p.getOrder();
                        if (o.getPaymentStatus() != Order.PaymentStatus.PAID) {
                            Order.OrderStatus prev = o.getOrderStatus();
                            o.setPaymentStatus(Order.PaymentStatus.PAID);
                            o.setOrderStatus(Order.OrderStatus.PAYMENT_CONFIRMED);
                            recordHistory(o, prev, Order.OrderStatus.PAYMENT_CONFIRMED, "Confirmed via Razorpay webhook", null, "Razorpay Webhook");
                            orderRepository.save(o);
                        }
                    }
                });
            } else if ("payment.failed".equals(eventType) && !rzpOrderId.isBlank()) {
                paymentRepository.findByProviderOrderId(rzpOrderId).ifPresent(p -> {
                    if (p.getOrder().getPaymentStatus() != Order.PaymentStatus.PAID) {
                        markPaymentFailed(p.getOrder(), entity.path("error_description").asText("Payment failed"));
                    }
                });
            }
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_WEBHOOK_PAYLOAD", "Could not parse webhook payload.");
        }
    }

    @Transactional(readOnly = true)
    public OperationsDtos.PageResponse<CommerceDtos.OrderDto> getCustomerOrders(UUID userId, int page, int size) {
        Page<Order> res = orderRepository.findByUserIdOrderByCreatedAtDesc(userId, PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 50)));
        var cancellable = settingsService.getCancellableStatuses();
        return new OperationsDtos.PageResponse<>(
                res.getContent().stream().map(o -> mapper.toOrderDto(o, cancellable)).toList(),
                res.getNumber(), res.getSize(), res.getTotalElements(), res.getTotalPages()
        );
    }

    @Transactional(readOnly = true)
    public CommerceDtos.OrderDto getCustomerOrder(UUID userId, UUID orderId) {
        Order o = orderRepository.findByIdAndUserId(orderId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ORDER_NOT_FOUND", "Order not found."));
        return mapper.toOrderDto(o, settingsService.getCancellableStatuses());
    }

    @Transactional
    public CommerceDtos.OrderDto cancelOrderAsCustomer(UUID userId, UUID orderId, String reason) {
        Order o = orderRepository.findByIdAndUserId(orderId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ORDER_NOT_FOUND", "Order not found."));
        var cancellable = settingsService.getCancellableStatuses();
        if (!cancellable.contains(o.getOrderStatus().name())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "CANNOT_CANCEL",
                    "This order can no longer be cancelled from its current status (" + o.getOrderStatus() + ").");
        }
        return cancelOrderInternal(o, reason, userId, o.getCustomerName());
    }

    @Transactional(readOnly = true)
    public CommerceDtos.OrderTrackingDto trackOrder(String orderNumber) {
        Order o = orderRepository.findByOrderNumber(orderNumber.trim().toUpperCase())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ORDER_NOT_FOUND", "No order found with that order number."));
        String city = "";
        String state = "";
        try {
            JsonNode addr = objectMapper.readTree(o.getShippingAddressSnapshot());
            city = addr.path("city").asText("");
            state = addr.path("state").asText("");
        } catch (Exception ignored) {}
        CommerceDtos.OrderDto dto = mapper.toOrderDto(o, Set.of());
        return new CommerceDtos.OrderTrackingDto(
                dto.orderNumber(), dto.createdAt(), dto.orderStatus(), dto.paymentStatus(),
                city, state, dto.shipment(), dto.items(), dto.statusHistory()
        );
    }

    @Transactional(readOnly = true)
    public OperationsDtos.PageResponse<CommerceDtos.OrderDto> listOrdersAdmin(
            String q, String orderStatus, String paymentStatus, LocalDate fromDate, LocalDate toDate, int page, int size) {
        Specification<Order> spec = (root, query, cb) -> {
            List<Predicate> preds = new ArrayList<>();
            if (q != null && !q.isBlank()) {
                String pattern = "%" + q.trim().toLowerCase() + "%";
                preds.add(cb.or(
                        cb.like(cb.lower(root.get("orderNumber")), pattern),
                        cb.like(cb.lower(root.get("customerName")), pattern),
                        cb.like(cb.lower(root.get("customerPhone")), pattern),
                        cb.like(cb.lower(root.get("customerEmail")), pattern)
                ));
            }
            if (orderStatus != null && !orderStatus.isBlank() && !"ALL".equalsIgnoreCase(orderStatus)) {
                preds.add(cb.equal(root.get("orderStatus"), Order.OrderStatus.valueOf(orderStatus.toUpperCase())));
            }
            if (paymentStatus != null && !paymentStatus.isBlank() && !"ALL".equalsIgnoreCase(paymentStatus)) {
                preds.add(cb.equal(root.get("paymentStatus"), Order.PaymentStatus.valueOf(paymentStatus.toUpperCase())));
            }
            if (fromDate != null) {
                preds.add(cb.greaterThanOrEqualTo(root.get("createdAt"), fromDate.atStartOfDay(ZoneOffset.UTC).toInstant()));
            }
            if (toDate != null) {
                preds.add(cb.lessThan(root.get("createdAt"), toDate.plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant()));
            }
            return cb.and(preds.toArray(new Predicate[0]));
        };
        Page<Order> res = orderRepository.findAll(spec, PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100), Sort.by(Sort.Direction.DESC, "createdAt")));
        var cancellable = settingsService.getCancellableStatuses();
        return new OperationsDtos.PageResponse<>(
                res.getContent().stream().map(o -> mapper.toOrderDto(o, cancellable)).toList(),
                res.getNumber(), res.getSize(), res.getTotalElements(), res.getTotalPages()
        );
    }

    @Transactional(readOnly = true)
    public CommerceDtos.OrderDto getOrderAdmin(UUID orderId) {
        Order o = orderRepository.findById(orderId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ORDER_NOT_FOUND", "Order not found."));
        return mapper.toOrderDto(o, settingsService.getCancellableStatuses());
    }

    @Transactional
    public CommerceDtos.OrderDto updateOrderStatusAdmin(UUID orderId, CommerceDtos.UpdateOrderStatusRequest req, UserPrincipal admin) {
        Order o = orderRepository.findById(orderId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ORDER_NOT_FOUND", "Order not found."));
        Order.OrderStatus next = Order.OrderStatus.valueOf(req.status().toUpperCase());
        if (next == Order.OrderStatus.CANCELLED) {
            return cancelOrderInternal(o, req.note(), admin.getId(), admin.getFullName());
        }
        Order.OrderStatus prev = o.getOrderStatus();
        o.setOrderStatus(next);
        if (next == Order.OrderStatus.DELIVERED && o.getPaymentMethod() == Order.PaymentMethod.COD && o.getPaymentStatus() == Order.PaymentStatus.PENDING) {
            o.setPaymentStatus(Order.PaymentStatus.PAID);
        }
        if (next == Order.OrderStatus.DELIVERED && o.getShipment() != null && o.getShipment().getDeliveredAt() == null) {
            o.getShipment().setDeliveredAt(Instant.now());
        }
        recordHistory(o, prev, next, req.note(), admin.getId(), admin.getFullName());
        o = orderRepository.save(o);
        auditLogService.log("ORDER_STATUS_UPDATED", "ORDER", o.getId().toString(),
                Map.of("orderNumber", o.getOrderNumber(), "from", prev.name(), "to", next.name()));

        if (next == Order.OrderStatus.DELIVERED) {
            emailService.sendTemplatedEmail("ORDER_DELIVERED", o.getCustomerEmail(), Map.of("orderNumber", o.getOrderNumber()));
        }
        return mapper.toOrderDto(o, settingsService.getCancellableStatuses());
    }

    @Transactional
    public CommerceDtos.OrderDto updateShipmentAdmin(UUID orderId, CommerceDtos.UpdateShipmentRequest req, UserPrincipal admin) {
        Order o = orderRepository.findById(orderId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ORDER_NOT_FOUND", "Order not found."));
        Shipment s = o.getShipment() != null ? o.getShipment() : new Shipment();
        s.setOrder(o);
        s.setShippingProvider(req.shippingProvider());
        s.setTrackingNumber(req.trackingNumber());
        s.setTrackingUrl(req.trackingUrl());
        s.setEstimatedDeliveryDate(req.estimatedDeliveryDate());
        s.setNotes(req.notes());
        if (req.markShipped() && s.getShippedAt() == null) {
            s.setShippedAt(Instant.now());
            var ext = shippingProviderService.registerShipmentIfIntegrated(o);
            if (ext.externalShipmentId() != null) s.setExternalShipmentId(ext.externalShipmentId());
            if (o.getOrderStatus() != Order.OrderStatus.SHIPPED && o.getOrderStatus() != Order.OrderStatus.DELIVERED) {
                Order.OrderStatus prev = o.getOrderStatus();
                o.setOrderStatus(Order.OrderStatus.SHIPPED);
                recordHistory(o, prev, Order.OrderStatus.SHIPPED,
                        "Shipped via " + (req.shippingProvider() != null ? req.shippingProvider() : "Courier"),
                        admin.getId(), admin.getFullName());
            }
        }
        o.setShipment(s);
        o = orderRepository.save(o);
        auditLogService.log("SHIPMENT_UPDATED", "ORDER", o.getId().toString(),
                Map.of("orderNumber", o.getOrderNumber(), "trackingNumber", req.trackingNumber() != null ? req.trackingNumber() : ""));

        emailService.sendTemplatedEmail("SHIPMENT_UPDATE", o.getCustomerEmail(), Map.of(
                "orderNumber", o.getOrderNumber(),
                "shippingProvider", req.shippingProvider() != null ? req.shippingProvider() : "Courier",
                "trackingNumber", req.trackingNumber() != null ? req.trackingNumber() : "To be updated"
        ));
        return mapper.toOrderDto(o, settingsService.getCancellableStatuses());
    }

    @Transactional
    public CommerceDtos.OrderDto processRefundAdmin(UUID orderId, CommerceDtos.RefundRequest req, UserPrincipal admin) {
        Order o = orderRepository.findById(orderId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ORDER_NOT_FOUND", "Order not found."));
        BigDecimal refundAmount = req.amount() != null ? req.amount() : o.getTotalAmount();
        if (refundAmount.compareTo(o.getTotalAmount()) > 0 || refundAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REFUND_AMOUNT", "Refund amount must be between 0 and the order total.");
        }
        final Order targetOrder = o;
        Payment p = paymentRepository.findTopByOrderIdOrderByCreatedAtDesc(orderId).orElseGet(() -> {
            Payment np = new Payment();
            np.setOrder(targetOrder);
            np.setProvider(targetOrder.getPaymentMethod().name());
            np.setAmount(targetOrder.getTotalAmount());
            return np;
        });
        p.setRefundAmount(refundAmount);
        p.setRefundId(req.externalRefundId() != null && !req.externalRefundId().isBlank() ? req.externalRefundId() : "MANUAL-REF-" + o.getOrderNumber());
        p.setStatus(Payment.Status.REFUNDED);
        paymentRepository.save(p);

        Order.OrderStatus prev = o.getOrderStatus();
        o.setPaymentStatus(Order.PaymentStatus.REFUNDED);
        o.setOrderStatus(Order.OrderStatus.REFUNDED);
        recordHistory(o, prev, Order.OrderStatus.REFUNDED,
                "Refund recorded: INR " + refundAmount + (req.reason() != null ? " — " + req.reason() : ""),
                admin.getId(), admin.getFullName());
        o = orderRepository.save(o);
        auditLogService.log("ORDER_REFUNDED", "ORDER", o.getId().toString(), Map.of("amount", refundAmount.toPlainString()));
        return mapper.toOrderDto(o, settingsService.getCancellableStatuses());
    }

    @Transactional(readOnly = true)
    public String exportOrdersCsv() {
        List<Order> orders = orderRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt"));
        StringBuilder sb = new StringBuilder();
        sb.append("OrderNumber,Date,CustomerName,Email,Phone,Status,PaymentMethod,PaymentStatus,Subtotal,Discount,Shipping,Tax,Total\n");
        for (Order o : orders) {
            sb.append(SlugUtils.escapeCsv(o.getOrderNumber())).append(',')
                    .append(SlugUtils.escapeCsv(o.getCreatedAt())).append(',')
                    .append(SlugUtils.escapeCsv(o.getCustomerName())).append(',')
                    .append(SlugUtils.escapeCsv(o.getCustomerEmail())).append(',')
                    .append(SlugUtils.escapeCsv(o.getCustomerPhone())).append(',')
                    .append(SlugUtils.escapeCsv(o.getOrderStatus())).append(',')
                    .append(SlugUtils.escapeCsv(o.getPaymentMethod())).append(',')
                    .append(SlugUtils.escapeCsv(o.getPaymentStatus())).append(',')
                    .append(o.getSubtotalAmount()).append(',')
                    .append(o.getDiscountAmount()).append(',')
                    .append(o.getShippingAmount()).append(',')
                    .append(o.getTaxAmount()).append(',')
                    .append(o.getTotalAmount()).append('\n');
        }
        return sb.toString();
    }

    @Transactional(readOnly = true)
    public OperationsDtos.DashboardStatsDto getAdminDashboardStats() {
        long totalOrders = orderRepository.count();
        BigDecimal totalRevenue = orderRepository.sumTotalRevenue();
        long pending = orderRepository.countByOrderStatus(Order.OrderStatus.ORDER_PLACED);
        long processing = orderRepository.countByOrderStatusIn(List.of(
                Order.OrderStatus.PAYMENT_CONFIRMED, Order.OrderStatus.PROCESSING,
                Order.OrderStatus.PACKED, Order.OrderStatus.SHIPPED, Order.OrderStatus.OUT_FOR_DELIVERY));
        long delivered = orderRepository.countByOrderStatus(Order.OrderStatus.DELIVERED);
        long totalCustomers = userRepository.countByRoleName("ROLE_CUSTOMER");
        long totalProducts = productRepository.count();
        long published = productRepository.countByStatus(Product.Status.PUBLISHED);
        long draft = productRepository.countByStatus(Product.Status.DRAFT);
        long lowStock = inventoryRepository.countLowStock();

        Instant since = Instant.now().minus(Duration.ofDays(14));
        List<Order> recentValid = orderRepository.findRecentValidOrders(since);
        Map<LocalDate, List<Order>> byDay = new LinkedHashMap<>();
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd MMM");
        for (int i = 13; i >= 0; i--) {
            byDay.put(LocalDate.now(ZoneOffset.UTC).minusDays(i), new ArrayList<>());
        }
        for (Order o : recentValid) {
            LocalDate d = o.getCreatedAt().atZone(ZoneOffset.UTC).toLocalDate();
            byDay.computeIfPresent(d, (k, list) -> { list.add(o); return list; });
        }
        List<OperationsDtos.RevenuePointDto> series = byDay.entrySet().stream().map(e -> {
            BigDecimal sum = e.getValue().stream()
                    .filter(o -> o.getPaymentStatus() == Order.PaymentStatus.PAID)
                    .map(Order::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
            return new OperationsDtos.RevenuePointDto(e.getKey().format(fmt), sum, e.getValue().size());
        }).toList();

        var cancellable = settingsService.getCancellableStatuses();
        List<CommerceDtos.OrderDto> recentOrders = orderRepository.findTop10ByOrderByCreatedAtDesc().stream()
                .map(o -> mapper.toOrderDto(o, cancellable)).toList();

        return new OperationsDtos.DashboardStatsDto(
                totalOrders, totalRevenue, pending, processing, delivered,
                totalCustomers, totalProducts, published, draft, lowStock, 0,
                series, recentOrders
        );
    }

    private CommerceDtos.OrderDto cancelOrderInternal(Order o, String reason, UUID actorId, String actorName) {
        if (o.getOrderStatus() == Order.OrderStatus.CANCELLED) {
            return mapper.toOrderDto(o, settingsService.getCancellableStatuses());
        }
        Order.OrderStatus prev = o.getOrderStatus();
        o.setOrderStatus(Order.OrderStatus.CANCELLED);
        o.setCancelledReason(reason);
        if (o.isStockDeducted()) {
            for (OrderItem oi : o.getItems()) {
                if (oi.getVariantId() != null) {
                    inventoryRepository.incrementStock(oi.getVariantId(), oi.getQuantity());
                }
            }
            o.setStockDeducted(false);
        }
        recordHistory(o, prev, Order.OrderStatus.CANCELLED, reason != null ? reason : "Order cancelled", actorId, actorName);
        o = orderRepository.save(o);
        return mapper.toOrderDto(o, settingsService.getCancellableStatuses());
    }

    private void markPaymentFailed(Order order, String reason) {
        order.setPaymentStatus(Order.PaymentStatus.FAILED);
        paymentRepository.findTopByOrderIdOrderByCreatedAtDesc(order.getId()).ifPresent(p -> {
            p.setStatus(Payment.Status.FAILED);
            p.setFailureReason(reason);
            paymentRepository.save(p);
        });
        orderRepository.save(order);
    }

    private void recordHistory(Order order, Order.OrderStatus prev, Order.OrderStatus next, String note, UUID actorId, String actorName) {
        OrderStatusHistory h = new OrderStatusHistory();
        h.setOrder(order);
        h.setPreviousStatus(prev != null ? prev.name() : null);
        h.setNewStatus(next.name());
        h.setNote(note);
        h.setChangedByUserId(actorId);
        h.setChangedByName(actorName);
        order.getStatusHistory().add(h);
    }

    private String resolveShippingAddressJson(UUID userId, CommerceDtos.CheckoutRequest req) {
        try {
            if (req.addressId() != null) {
                CustomerAddress addr = addressRepository.findByIdAndUserId(req.addressId(), userId)
                        .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "INVALID_ADDRESS", "Selected address not found."));
                return objectMapper.writeValueAsString(mapper.toAddressDto(addr));
            }
            if (req.shippingAddress() != null) {
                return objectMapper.writeValueAsString(req.shippingAddress());
            }
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_ADDRESS", "Could not process shipping address.");
        }
        throw new ApiException(HttpStatus.BAD_REQUEST, "ADDRESS_REQUIRED", "Please select or enter a delivery address.");
    }

    private Order.PaymentMethod parsePaymentMethod(String raw) {
        try {
            return Order.PaymentMethod.valueOf(raw.trim().toUpperCase());
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PAYMENT_METHOD", "Unsupported payment method.");
        }
    }

    private String generateOrderNumber() {
        String date = LocalDate.now(ZoneOffset.UTC).format(DateTimeFormatter.BASIC_ISO_DATE);
        String rand = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        return "NH-" + date + "-" + rand;
    }
}
