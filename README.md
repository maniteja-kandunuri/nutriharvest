# NutriHarvest — Premium Dehydrated Food E-Commerce Platform

> **Tagline:** Nature preserved. Goodness delivered.

A production-oriented, full-stack e-commerce platform for **NutriHarvest** built with **Next.js (App Router, TypeScript, Tailwind CSS, Framer Motion)**, **Java 21 Spring Boot (Spring Security, JWT, JPA, Flyway, OpenAPI)**, and **PostgreSQL 16**.

## Project Layout

```text
nutriharvest/
├── frontend/          # Next.js App Router storefront, customer portal & /admin panel
├── backend/           # Java 21 Spring Boot REST API + Razorpay/Email/Shipping/Media interfaces
├── database/          # docker-compose.yml (PostgreSQL 16) & reference SQL migrations
├── documentation/     # API, Admin Setup, Deployment & Testing guides
├── reference-assets/  # Asset notes & instructions for replacing AI studio images
└── .env.example       # Complete environment variable template (zero hardcoded secrets)
```

## Key Design & Business Integrity Guarantees

- **Zero fabricated business data:** All 28 proposed SKUs across Categories A–G are seeded strictly as `DRAFT` with unconfirmed (`NULL`) pricing and hidden technical specifications until approved by an administrator.
- **No unverified claims:** Certifications, nutritional facts, shelf life, and official business contact details are editable placeholders marked `"To be confirmed"`.
- **Server-side authority:** Cart totals, discounts, shipping, tax, and atomic inventory decrements are computed strictly on the Spring Boot backend.
- **Security:** BCrypt (strength 12), HMAC-SHA256 JWT access tokens, SHA-256 hashed rotating refresh tokens, strict RBAC (`ROLE_ADMIN` enforced on `/api/v1/admin/**`), customer data isolation, rate limiting, security headers, and CSV formula-injection escaping.

## Quick Start (Local Development)

### 1. Start PostgreSQL
```bash
docker compose -f database/docker-compose.yml up -d
```

### 2. Run Spring Boot Backend
Set environment variables (or export from `.env.example`):
```bash
cd backend
export ADMIN_BOOTSTRAP_EMAIL=admin@nutriharvest.example
export ADMIN_BOOTSTRAP_PASSWORD='ChooseAStrongPassword!'
mvn spring-boot:run
```
- API base URL: `http://localhost:8080/api/v1`
- Swagger UI: `http://localhost:8080/swagger-ui.html`
- Flyway automatically creates all tables (`V1__init_schema.sql`) and seeds Categories A–G + 28 draft SKUs (`V2__seed_initial_data.sql`).

### 3. Run Next.js Frontend
```bash
cd frontend
npm install
npm run dev
```
- Storefront: `http://localhost:3000`
- Admin Dashboard: `http://localhost:3000/admin`

## Running Tests
```bash
cd backend
mvn test -B
```
See [documentation/TESTING.md](documentation/TESTING.md), [documentation/ADMIN_SETUP.md](documentation/ADMIN_SETUP.md), [documentation/API.md](documentation/API.md), and [documentation/DEPLOYMENT.md](documentation/DEPLOYMENT.md) for full details.
