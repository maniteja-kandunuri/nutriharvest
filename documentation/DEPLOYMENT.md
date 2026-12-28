# Deployment & External Services Guide

## Environment Configuration Checklist

Copy `.env.example` and configure real values via your secret manager or hosting platform (never commit `.env` to Git):

1. **PostgreSQL 16** — `DATABASE_URL`, `POSTGRES_USER`, `POSTGRES_PASSWORD`.
2. **JWT Security** — `JWT_SECRET` (cryptographically random, >= 64 chars).
3. **CORS & URLs** — `CORS_ALLOWED_ORIGINS`, `FRONTEND_URL`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL`.
4. **Razorpay** — Set `RAZORPAY_ENABLED=true`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and `NEXT_PUBLIC_RAZORPAY_KEY_ID`. Register webhook URL `https://<api-domain>/api/v1/payments/razorpay/webhook` for `payment.captured` and `payment.failed`.
5. **Media Storage** — Default is `MEDIA_STORAGE_PROVIDER=LOCAL` (suitable for single-node persistent volume). For multi-instance production, configure `S3` (`AWS_S3_BUCKET`, `AWS_S3_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`) or `CLOUDINARY` (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`) and attach the corresponding SDK client bean inside `MediaStorageService`.
6. **Email (SMTP)** — Set `MAIL_ENABLED=true`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM`.
7. **WhatsApp** — Set `whatsapp_number` in `/admin` → **Settings** (or `NEXT_PUBLIC_WHATSAPP_NUMBER`) in international digits without `+` (e.g., `919876543210`).
8. **Shipping** — Default is `MANUAL` tracking updates from `/admin`. When ready for courier automation, set `SHIPPING_PROVIDER=SHIPROCKET` with credentials and wire the Shiprocket REST client in `ShippingProviderService`.
