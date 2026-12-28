# API Reference Overview

Interactive OpenAPI / Swagger UI is served at:
`http://localhost:8080/swagger-ui.html`

Raw OpenAPI JSON spec:
`http://localhost:8080/api-docs`

## Route Groups

| Prefix | Access | Purpose |
| --- | --- | --- |
| `/api/v1/auth/**` | Public (Rate-limited) | Register, login, refresh rotation, logout, forgot/reset password, email verification |
| `/api/v1/public/**` | Public | Storefront settings, banners, categories, recent approved reviews |
| `/api/v1/products/**` | Public | Search, filter, sort, paginate catalog; slug detail; related products; reviews |
| `/api/v1/categories` | Public | Active category list with SKU counts |
| `/api/v1/cart/**` | Public / Auth | Session or user-linked cart with server-calculated totals & stock checks |
| `/api/v1/coupons/validate` | Public | Validate coupon eligibility and discount |
| `/api/v1/tracking/{orderNumber}` | Public | Sanitized order status & courier tracking lookup |
| `/api/v1/wholesale/enquiries` | Public (POST) | Submit B2B bulk quotation request |
| `/api/v1/contact` | Public (POST) | Contact form submission |
| `/api/v1/newsletter/subscribe` | Public (POST) | Newsletter subscription |
| `/api/v1/payments/razorpay/webhook` | Public (HMAC Verified) | Idempotent Razorpay webhook receiver |
| `/api/v1/checkout` | Authenticated | Create order with atomic stock deduction & optional Razorpay order creation |
| `/api/v1/payments/razorpay/verify` | Authenticated | Verify Razorpay HMAC-SHA256 payment signature |
| `/api/v1/customer/**` | Authenticated | Profile, password, addresses, orders, cancel, reorder, wishlist, submit review |
| `/api/v1/admin/**` | `ROLE_ADMIN` Only | Dashboard analytics, products, variants, images, inventory, orders, shipments, refunds, CSV export, customers, wholesale quotes, coupons, reviews, banners, settings, templates, admins, audit logs |
