# CurrentNai store management

## Admin access

The admin workspace is available at `/admin`. It uses a username/password login and an eight-hour HttpOnly, Secure, SameSite=Strict session cookie. Passwords are stored as scrypt hashes in Render environment variables; do not commit secrets.

Required Render variables:
- `ADMIN_USERNAME`
- `ADMIN_PASSWORD_HASH` (`scrypt$<salt-hex>$<hash-hex>`)
- `ADMIN_SESSION_SECRET` (at least 32 characters)

The legacy `ADMIN_API_KEY` header remains an optional fallback. Rotate the admin password by generating a new scrypt hash and updating `ADMIN_PASSWORD_HASH` in Render, then deploy.

## Product image uploads

The admin image picker accepts JPG, PNG and WebP files up to 5 MB. The server issues short-lived presigned PUT URLs and stores images in the Neon Object Storage bucket `currentnai-product-images`.

Render variables:
- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`
- `AWS_ENDPOINT_URL_S3`
- `AWS_REGION`
- `PRODUCT_IMAGE_BUCKET`

The credential should be scoped to `storage:read` and `storage:write` on the production branch only. Never expose it to browser code.

## Delivery, coupons and promotions

Migration `003_store_management.sql` adds delivery settings, coupons/redemptions and promotion campaigns. Delivery zones start inactive with zero fees; saving a fee in the admin workspace activates that zone. Configure actual charges before enabling checkout.

Coupons are validated and redeemed inside the order transaction. Percentage and fixed BDT discounts support minimum order, maximum discount, global usage and per-customer usage limits.

Promotion popups are shown only for active campaigns within their schedule and are frequency-capped per campaign to once per browser per day.

## Launch gate

Keep `CHECKOUT_ENABLED=false` until the production database is connected, migration 003 is applied, all delivery charges and real product records are verified, and a test order is completed. COD only; no payment gateway is enabled.
