# CurrentNai

Premium gadget and electronics commerce platform.

## Deployment

- Runtime: Node.js 20+
- Host: Render Web Service
- Start command: `npm start`
- Health check: `/api/health`
- Branch: `main`

## Current architecture

The public storefront is served from `public/`. The API is implemented with Express and PostgreSQL. Product prices and stock are always read from the database when an order is submitted; the browser is never trusted for totals.

## Required environment variables

| Variable | Required | Purpose |
|---|---:|---|
| `NODE_ENV` | Recommended | Set to `production` on Render |
| `DATABASE_URL` | For database features | CurrentNai's dedicated PostgreSQL connection string |
| `PGSSL` | If provider requires TLS | Set `true` only when the database provider requires TLS |
| `APP_ORIGIN` | Recommended | Canonical site origin, e.g. `https://currentnai.com` |
| `ADMIN_API_KEY` | Required for admin | Private random secret of at least 32 characters for `/admin.html` and order-management APIs |
| `CHECKOUT_ENABLED` | No; default disabled | Must be explicitly set to `true` only after catalog, shipping and operational checks pass |
| `DELIVERY_FEE_BDT` | Optional | Server-side flat delivery fee in BDT; do not enable checkout until the correct policy is configured |

Never commit credentials, tokens, customer data, or production environment files.

## Database setup

1. Provision a dedicated PostgreSQL database for CurrentNai. Do not reuse another project's database.
2. Add the least-privilege application connection string as the Render secret environment variable `DATABASE_URL`.
3. Keep the database-owner connection string separate as `MIGRATION_DATABASE_URL` only for a controlled migration run; never use the owner role as the public app connection.
3. Set `PGSSL=true` only if the provider requires TLS for the selected connection.
4. Run `npm run migrate` to apply all versioned migrations, including the order status audit trail.
5. Add verified products through the future admin workflow. Products are unpublished by default.
6. Set a private `ADMIN_API_KEY` in Render before using `/admin.html`.
7. Keep `CHECKOUT_ENABLED=false` until verified product stock, delivery pricing, order notification, privacy/retention policy and admin review are verified.

The migration is versioned and safe to rerun. It does not seed invented products, fake reviews, or fake stock.

## Safety controls

- Helmet security headers and a restrictive Content Security Policy.
- Request body size limits and API/order rate limits.
- No customer PII in request logs.
- Server-side phone, item, quantity and product availability validation.
- Server-calculated prices and totals.
- PostgreSQL transaction around order creation.
- Idempotency key to prevent duplicate submissions.
- COD orders start as `pending_review` and `unpaid`.
- Admin order transitions are validated and recorded in an order status audit trail.
- Customer tracking requires both order number and the phone number used at checkout.
- Checkout is disabled unless explicitly enabled by an operator.
- No payment credentials or payment claims are implemented in this phase.

## Development checks

```bash
npm install
npm run check
```

Database migration (requires `DATABASE_URL`):

```bash
npm run migrate
```

## Important hosting note

Render Free web services can sleep when idle. Render Free Postgres expires after 30 days and has no backups, so it must not store real customer/order data for a live business. Use a durable paid database or another provider with suitable backups and retention before accepting real orders.
