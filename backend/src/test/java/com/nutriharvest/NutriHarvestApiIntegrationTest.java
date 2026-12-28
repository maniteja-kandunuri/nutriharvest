package com.nutriharvest;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nutriharvest.service.RazorpayPaymentService;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
@TestPropertySource(properties = {
        "app.admin-bootstrap.email=test-admin@nutriharvest.example",
        "app.admin-bootstrap.password=AdminPass123!",
        "app.admin-bootstrap.name=Test Admin",
        "app.razorpay.enabled=true",
        "app.razorpay.key-id=rzp_test_key",
        "app.razorpay.key-secret=rzp_test_secret_for_unit_verify",
        "app.razorpay.webhook-secret=whsec_test_secret",
        "app.rate-limit.auth-requests-per-minute=200",
        "app.rate-limit.enquiry-requests-per-minute=200"
})
class NutriHarvestApiIntegrationTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @Autowired RazorpayPaymentService razorpayService;

    private static String adminToken;
    private static String customerAToken;
    private static String customerARefresh;
    private static String customerBToken;
    private static String testProductId;
    private static String testProductSlug;
    private static String testVariantId;
    private static String testOrderId;
    private static String testOrderNumber;
    private static String testAddressId;

    @Test
    @Order(1)
    void shouldSeedDraftProductsNotPurchasablePublicly() throws Exception {
        // Public storefront returns 0 published products initially (all 28 proposed SKUs are DRAFT)
        mockMvc.perform(get("/api/v1/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));

        // Draft preview returns all 28 proposed SKUs without fabricated prices
        MvcResult res = mockMvc.perform(get("/api/v1/products?includeDraftPreview=true&size=50"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(28))
                .andReturn();
        JsonNode root = objectMapper.readTree(res.getResponse().getContentAsString());
        assertThat(root.path("content").get(0).path("purchasable").asBoolean()).isFalse();
        assertThat(root.path("content").get(0).path("minPrice").isNull()).isTrue();
    }

    @Test
    @Order(2)
    void shouldRegisterLoginAndEnforceRefreshRotation() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 6);
        String emailA = "cust-a-" + suffix + "@example.com";
        String emailB = "cust-b-" + suffix + "@example.com";

        MvcResult regA = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Asha Rao",
                                "email", emailA,
                                "mobileNumber", "9876500001",
                                "password", "SecurePass123!"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andReturn();
        JsonNode jsonA = objectMapper.readTree(regA.getResponse().getContentAsString());
        customerAToken = jsonA.path("accessToken").asText();
        customerARefresh = jsonA.path("refreshToken").asText();

        // Refresh rotation succeeds once and invalidates old refresh token
        MvcResult refreshed = mockMvc.perform(post("/api/v1/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("refreshToken", customerARefresh))))
                .andExpect(status().isOk())
                .andReturn();
        customerAToken = objectMapper.readTree(refreshed.getResponse().getContentAsString()).path("accessToken").asText();

        mockMvc.perform(post("/api/v1/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("refreshToken", customerARefresh))))
                .andExpect(status().isUnauthorized());

        MvcResult regB = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Ravi Mehta",
                                "email", emailB,
                                "password", "SecurePass456!"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        customerBToken = objectMapper.readTree(regB.getResponse().getContentAsString()).path("accessToken").asText();

        MvcResult adminLogin = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "test-admin@nutriharvest.example",
                                "password", "AdminPass123!"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        adminToken = objectMapper.readTree(adminLogin.getResponse().getContentAsString()).path("accessToken").asText();
    }

    @Test
    @Order(3)
    void shouldBlockCustomerFromAdminEndpoints() throws Exception {
        mockMvc.perform(get("/api/v1/admin/dashboard"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/v1/admin/dashboard")
                        .header("Authorization", "Bearer " + customerAToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/admin/orders")
                        .header("Authorization", "Bearer " + customerAToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @Order(4)
    void shouldAllowAdminToCreatePublishManageImagesAndVariants() throws Exception {
        String skuSuffix = UUID.randomUUID().toString().substring(0, 5).toUpperCase();
        MvcResult prodRes = mockMvc.perform(post("/api/v1/admin/products")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Integration Test Dried Okra " + skuSuffix,
                                "shortDescription", "Crisp dehydrated okra for integration test",
                                "status", "PUBLISHED",
                                "featured", true,
                                "technicalInfoApproved", false,
                                "ingredients", "Should remain hidden until technicalInfoApproved=true"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode p = objectMapper.readTree(prodRes.getResponse().getContentAsString());
        testProductId = p.path("id").asText();
        testProductSlug = p.path("slug").asText();

        // Public detail hides unapproved technical fields
        mockMvc.perform(get("/api/v1/products/" + testProductSlug))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ingredients").isEmpty());

        // Upload image via multipart
        MockMultipartFile file = new MockMultipartFile(
                "file", "okra-test.png", "image/png", new byte[]{(byte) 137, 80, 78, 71, 13, 10, 26, 10, 0});
        mockMvc.perform(multipart("/api/v1/admin/products/" + testProductId + "/images/upload")
                        .file(file)
                        .param("primary", "true")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.imageUrl").isNotEmpty());

        // Create variant with 5 units stock
        MvcResult varRes = mockMvc.perform(post("/api/v1/admin/products/" + testProductId + "/variants")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sku", "TEST-OKRA-" + skuSuffix,
                                "packSizeLabel", "100 g",
                                "weightGrams", 100,
                                "price", 200.00,
                                "active", true,
                                "displayOrder", 0,
                                "quantityAvailable", 5,
                                "lowStockThreshold", 2
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        testVariantId = objectMapper.readTree(varRes.getResponse().getContentAsString()).path("id").asText();
    }

    @Test
    @Order(5)
    void shouldValidateCartStockAndCompleteCheckoutWithServerTotals() throws Exception {
        // Attempting to add 10 when only 5 in stock must fail with 409
        mockMvc.perform(post("/api/v1/cart/items")
                        .header("Authorization", "Bearer " + customerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("variantId", testVariantId, "quantity", 10))))
                .andExpect(status().isConflict());

        // Add 2 units
        mockMvc.perform(post("/api/v1/cart/items")
                        .header("Authorization", "Bearer " + customerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("variantId", testVariantId, "quantity", 2))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.subtotal").value(400.00));

        // Save address for customer A
        MvcResult addrRes = mockMvc.perform(post("/api/v1/customer/addresses")
                        .header("Authorization", "Bearer " + customerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "label", "Home",
                                "recipientName", "Asha Rao",
                                "phone", "9876500001",
                                "line1", "42 Garden Lane",
                                "city", "Pune",
                                "state", "Maharashtra",
                                "postalCode", "411001",
                                "isDefault", true
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        testAddressId = objectMapper.readTree(addrRes.getResponse().getContentAsString()).path("id").asText();

        // Checkout with COD
        MvcResult orderRes = mockMvc.perform(post("/api/v1/checkout")
                        .header("Authorization", "Bearer " + customerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "addressId", testAddressId,
                                "customerName", "Asha Rao",
                                "customerEmail", "asha@example.com",
                                "customerPhone", "9876500001",
                                "shippingMethod", "STANDARD",
                                "paymentMethod", "COD"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.order.subtotalAmount").value(400.00))
                .andExpect(jsonPath("$.order.shippingAmount").value(60.00))
                .andExpect(jsonPath("$.order.taxAmount").value(20.00))
                .andExpect(jsonPath("$.order.totalAmount").value(480.00))
                .andReturn();

        JsonNode ord = objectMapper.readTree(orderRes.getResponse().getContentAsString()).path("order");
        testOrderId = ord.path("id").asText();
        testOrderNumber = ord.path("orderNumber").asText();

        // Verify stock decremented from 5 to 3
        mockMvc.perform(get("/api/v1/products/" + testProductSlug))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.variants[0].quantityAvailable").value(3));

        // Public tracking endpoint returns sanitized view
        mockMvc.perform(get("/api/v1/tracking/" + testOrderNumber))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderStatus").value("ORDER_PLACED"))
                .andExpect(jsonPath("$.shippingCity").value("Pune"));
    }

    @Test
    @Order(6)
    void shouldIsolateCustomerOrdersAndAddresses() throws Exception {
        // Customer B cannot read Customer A's order
        mockMvc.perform(get("/api/v1/customer/orders/" + testOrderId)
                        .header("Authorization", "Bearer " + customerBToken))
                .andExpect(status().isNotFound());

        // Customer B cannot delete Customer A's address
        mockMvc.perform(delete("/api/v1/customer/addresses/" + testAddressId)
                        .header("Authorization", "Bearer " + customerBToken))
                .andExpect(status().isNotFound());
    }

    @Test
    @Order(7)
    void shouldVerifyHmacSignatureLogic() {
        String orderId = "order_test_123";
        String paymentId = "pay_test_456";
        String validSig = razorpayService.hmacSha256Hex(orderId + "|" + paymentId, "rzp_test_secret_for_unit_verify");
        assertThat(razorpayService.verifyPaymentSignature(orderId, paymentId, validSig)).isTrue();
        assertThat(razorpayService.verifyPaymentSignature(orderId, paymentId, "tampered_sig")).isFalse();
    }

    @Test
    @Order(8)
    void shouldHandleWholesaleEnquiryQuoteAndConversion() throws Exception {
        MvcResult enqRes = mockMvc.perform(post("/api/v1/wholesale/enquiries")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "businessName", "Green Leaf Kitchens",
                                "contactPerson", "Vikram Shah",
                                "email", "vikram@greenleaf.example",
                                "mobileNumber", "9876543210",
                                "productInterest", "Beetroot Powder & Onion Flakes",
                                "requiredQuantity", "50 kg",
                                "preferredPackaging", "5 kg kraft bags",
                                "deliveryLocation", "Mumbai, Maharashtra"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        String enquiryId = objectMapper.readTree(enqRes.getResponse().getContentAsString()).path("id").asText();

        MvcResult qtRes = mockMvc.perform(post("/api/v1/admin/wholesale/enquiries/" + enquiryId + "/quotations")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "amount", 28500.00,
                                "notes", "Test wholesale quote",
                                "sendNow", true
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        String quoteId = objectMapper.readTree(qtRes.getResponse().getContentAsString()).path("id").asText();

        mockMvc.perform(post("/api/v1/admin/wholesale/quotations/" + quoteId + "/convert")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentMethod").value("WHOLESALE_INVOICE"))
                .andExpect(jsonPath("$.totalAmount").value(28500.00));
    }

    @Test
    @Order(9)
    void shouldCleanupTestProductAndRestoreState() throws Exception {
        // Admin deletes only the temporary integration test product (leaving seeded 28 DRAFT SKUs clean)
        if (testProductId != null) {
            mockMvc.perform(delete("/api/v1/admin/products/" + testProductId + "?hard=true")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isNoContent());
        }
    }
}
