package com.nutriharvest.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nutriharvest.config.AppProperties;
import com.nutriharvest.entity.Order;
import com.nutriharvest.exception.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Map;

/**
 * Razorpay gateway integration using Java 21 HttpClient + strict HMAC-SHA256
 * payment & webhook signature verification. Never fakes live payment success.
 */
@Service
public class RazorpayPaymentService {
    private static final Logger log = LoggerFactory.getLogger(RazorpayPaymentService.class);

    public record RazorpayOrderResult(boolean configured, String keyId, String razorpayOrderId, long amountInPaise, String currency) {}

    private final AppProperties properties;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public RazorpayPaymentService(AppProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    }

    public boolean isConfigured() {
        var r = properties.getRazorpay();
        return r.isEnabled() && !r.getKeyId().isBlank() && !r.getKeySecret().isBlank();
    }

    public long toPaise(BigDecimal amountInr) {
        return amountInr.multiply(BigDecimal.valueOf(100)).setScale(0, RoundingMode.HALF_UP).longValueExact();
    }

    public RazorpayOrderResult createOrder(Order order) {
        long paise = toPaise(order.getTotalAmount());
        if (!isConfigured()) {
            log.info("Razorpay not configured (RAZORPAY_ENABLED=false or missing keys). Order {} awaits gateway configuration.", order.getOrderNumber());
            return new RazorpayOrderResult(false, "", null, paise, "INR");
        }
        try {
            String payload = objectMapper.writeValueAsString(Map.of(
                    "amount", paise,
                    "currency", "INR",
                    "receipt", order.getOrderNumber(),
                    "notes", Map.of("orderNumber", order.getOrderNumber())
            ));
            String basicAuth = Base64.getEncoder().encodeToString(
                    (properties.getRazorpay().getKeyId() + ":" + properties.getRazorpay().getKeySecret())
                            .getBytes(StandardCharsets.UTF_8));
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.razorpay.com/v1/orders"))
                    .timeout(Duration.ofSeconds(15))
                    .header("Authorization", "Basic " + basicAuth)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.error("Razorpay order creation failed: {} {}", response.statusCode(), response.body());
                throw new ApiException(HttpStatus.BAD_GATEWAY, "RAZORPAY_ERROR", "Unable to initiate Razorpay payment order.");
            }
            JsonNode root = objectMapper.readTree(response.body());
            return new RazorpayOrderResult(true, properties.getRazorpay().getKeyId(), root.get("id").asText(), paise, "INR");
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("Razorpay HTTP error", ex);
            throw new ApiException(HttpStatus.BAD_GATEWAY, "RAZORPAY_ERROR", "Payment gateway communication error.");
        }
    }

    public boolean verifyPaymentSignature(String razorpayOrderId, String razorpayPaymentId, String signature) {
        if (!isConfigured() || razorpayOrderId == null || razorpayPaymentId == null || signature == null) {
            return false;
        }
        String expected = hmacSha256Hex(razorpayOrderId + "|" + razorpayPaymentId, properties.getRazorpay().getKeySecret());
        return constantTimeEquals(expected, signature);
    }

    public boolean verifyWebhookSignature(String rawPayload, String signatureHeader) {
        String secret = properties.getRazorpay().getWebhookSecret();
        if (secret == null || secret.isBlank() || signatureHeader == null || signatureHeader.isBlank()) {
            return false;
        }
        String expected = hmacSha256Hex(rawPayload, secret);
        return constantTimeEquals(expected, signatureHeader);
    }

    public String hmacSha256Hex(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] hash = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (Exception ex) {
            throw new IllegalStateException("HMAC-SHA256 computation failed", ex);
        }
    }

    private boolean constantTimeEquals(String a, String b) {
        return MessageDigest.isEqual(
                a.toLowerCase().getBytes(StandardCharsets.UTF_8),
                b.toLowerCase().getBytes(StandardCharsets.UTF_8)
        );
    }
}
