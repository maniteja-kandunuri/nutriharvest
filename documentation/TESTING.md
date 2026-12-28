# Testing Guide & Verification Results

## Automated Backend Integration Tests

Run the full Spring Boot integration test suite against real PostgreSQL 16:

```bash
cd backend
mvn test -B
```

### Verified Scenarios (`NutriHarvestApiIntegrationTest`)
1. `shouldSeedDraftProductsNotPurchasablePublicly` — Confirms all 28 proposed SKUs are seeded as `DRAFT` with `NULL` pricing and non-purchasable public state.
2. `shouldRegisterLoginAndEnforceRefreshRotation` — Tests registration, BCrypt hashing, JWT login, refresh-token rotation, and reuse rejection (`401`).
3. `shouldBlockCustomerFromAdminEndpoints` — Verifies unauthenticated (`401`) and customer-role (`403`) requests are rejected on `/api/v1/admin/**`.
4. `shouldAllowAdminToCreatePublishManageImagesAndVariants` — Tests product publishing, hidden unapproved technical fields, multipart PNG image upload, and variant creation with inventory.
5. `shouldValidateCartStockAndCompleteCheckoutWithServerTotals` — Verifies oversell rejection (`409`), server-side subtotal/shipping/tax calculation, atomic stock decrement (`5 → 3`), and sanitized public order tracking.
6. `shouldIsolateCustomerOrdersAndAddresses` — Confirms Customer B receives `404` when attempting to read Customer A's order or delete Customer A's address.
7. `shouldVerifyHmacSignatureLogic` — Tests Razorpay HMAC-SHA256 valid signature acceptance and tampered signature rejection.
8. `shouldHandleWholesaleEnquiryQuoteAndConversion` — Tests public wholesale enquiry submission, admin quotation issuance, and quote-to-order conversion.
9. `shouldCleanupTestProductAndRestoreState` — Removes the temporary test product after verification.

## Result
- **Tests run:** 9, **Failures:** 0, **Errors:** 0, **Skipped:** 0.
