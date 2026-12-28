# Admin Setup & Publishing Workflow

## Bootstrapping the First Admin Account

NutriHarvest never hardcodes admin passwords. On startup, `AdminBootstrapRunner` creates an initial `ROLE_ADMIN` user only if both variables are supplied and that email does not yet exist:

```bash
export ADMIN_BOOTSTRAP_EMAIL=admin@yourdomain.com
export ADMIN_BOOTSTRAP_PASSWORD='YourVeryStrongUniquePassword!'
export ADMIN_BOOTSTRAP_NAME='NutriHarvest Administrator'
```

After verifying login at `/admin`, remove `ADMIN_BOOTSTRAP_PASSWORD` from your runtime environment and manage additional admin accounts via `/admin` → API `/api/v1/admin/admins`.

## Publishing Draft Products

All 28 proposed SKUs across Categories A–G start in `DRAFT` status so unpriced or unconfirmed items can never be purchased accidentally:

1. Sign in at `/admin` and open **Products**.
2. Click **Edit** on any draft SKU.
3. Add real description, confirmed technical specifications (toggle **Approve technical info for public display** only when verified).
4. Scroll to **Pack Sizes, Pricing & Stock** and add variants (`50 g`, `100 g`, `250 g`, `500 g`, `1 kg`, or custom) with real prices and stock quantities.
5. Upload official photography via **Upload from Computer** (stored via `MEDIA_STORAGE_PROVIDER=LOCAL`, `S3`, or `CLOUDINARY`), set the primary image, and reorder as needed.
6. Change **Status** to `PUBLISHED` and click **Save Product**.
