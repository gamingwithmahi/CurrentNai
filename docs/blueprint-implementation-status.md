# CurrentNai blueprint implementation status

This file tracks the three supplied blueprint images. A feature is only called complete when its backend, user interface, configuration and operational dependencies are all verified.

## Foundational store

- Premium dark/navy and restrained gold storefront theme.
- Responsive header/navigation, search, categories, product cards, cart drawer, product details modal and compare UI.
- Product catalogue and stock management in the admin workspace.
- Phone-based COD order intake, order idempotency, stock reservation, status audit trail and order lookup.
- Delivery zones, coupons and promotion popups.
- Secure admin username/password session and phone image upload proxied through the authenticated server to Neon Object Storage; scoped storage credentials and bucket are configured, but a real upload still needs an end-to-end test.
- Product fields now support descriptions, specification JSON, variants, warranty months, video URL and 3D model URL; product detail pages can embed MP4 previews and interactive GLB/GLTF 3D/AR models, and a shoppable product-video gallery lists supplied clips.
- Curated product bundles with admin creation and server-side bundle discount calculation when all required items are in the order.
- Product-specific price alert requests with explicit SMS/email channel consent and an admin queue; automatic delivery is not active.
- Gift-wrap requests, selected style (Classic Gold / Midnight Navy / no preference) and personal messages are captured with COD orders and shown to staff; gift-wrap availability and any extra fee must be confirmed manually.

## Customer care and business ecosystem

- Customer account portal for return, refund, exchange, warranty, repair and general support requests, plus staff-side review and status workflow.
- Support request review and status updates in admin.
- FAQ and article/Buying Guide publishing and storefront feeds.
- Customer review submissions are moderated; the public client cannot set verified-purchase status.
- B2B, affiliate/reseller and career application intake with admin review.
- Trade-in request intake and manual quote/status workflow.
- Warranty registry lookup requires both serial number and the registered phone number.
- Customer order tracking displays internal status history and, when supplied by staff, a courier name, tracking code and external courier tracking URL.

## Smart shopping and planning

- Budget/category gadget finder over published live catalogue.
- Gemini shopping concierge text and photo-search endpoints are integrated with server-side key protection and rate limits; they remain dormant until `GEMINI_API_KEY` is configured. The browser voice search is separate and uses the browser's Speech Recognition support.
- Browser speech-recognition search where the browser supports it and the customer grants microphone permission.
- EMI calculator is an estimate only; it is not a bank offer, approval or a representation that 0% financing is available.
- Product specifications, variants and linked media appear in the product detail view when admins populate those fields.
- Product bundle discounts are calculated on the server when all required bundle items are present in the order.
- Price alert requests are captured with SMS/email consent, but automatic notifications are not active until a provider is configured.

## Not yet operational / external dependencies

- Neon Managed Better Auth email/password sign-in, email OTP verification and OTP password reset are integrated into the customer account hub. Saved addresses, profile, order history, after-sales requests and loyalty wallet use a dedicated Neon Data API schema with row-level security.
- Customer order history remains hidden until staff manually verifies the account phone against a real order. The current Neon shared email sender is for initial testing; branded production SMTP still needs owner configuration.
- Loyalty earning defaults to disabled (0 points per ৳100) until the store owner sets a reward rate. Points accrue only on delivered orders for verified phone matches; points redemption is not yet implemented.
- VIP tiers, points redemption, birthday benefits and member-only offers. The basic points wallet and delivery-based earning ledger are implemented, but earning rate must be configured and redemption remains disabled.
- Refund execution, courier pickup booking and automatic return/refund processing.
- Live courier GPS map, courier status webhooks and live tracking integrations.
- Automated SMS, WhatsApp and email price-drop notifications.
- Interactive 3D product viewer and supported-device AR preview are deployed using model-viewer; no store-owned GLB/GLTF product asset has yet been supplied for a live product test.
- Shoppable product video gallery is implemented for store-supplied MP4/external video URLs; social reels, customer-uploaded media and a moderated UGC gallery still need content assets and moderation workflows.
- AI concierge and image-based product discovery code is present, but it is not operational until a Gemini API key is configured and an end-to-end live catalogue test passes. The separate rule-based finder is deterministic filtering, not AI.
- EMI/0% instalment partnerships require confirmed banks, terms, fees and eligibility rules.
- IMEI authenticity checks require an authoritative manufacturer/distributor registry; the current warranty lookup only checks records manually entered by the store.
- Production Cloudflare/DNS, analytics IDs and SEO verification need owner domain/provider settings.
- Customer account email OTP is integrated. Order history, after-sales requests and reward earning require staff verification of the account phone against a real order; privacy and data-retention policy still needs owner approval.

## Production launch gate

- Keep `CHECKOUT_ENABLED=false` until the Render service authenticates to Neon, actual delivery charges are entered, real product catalogue/stock is verified and a complete COD test order passes.
- The production Neon schema currently contains migrations 001 through 015; migration 015 for gift-wrap style was applied and verified. Store-management, gift-wrap, customer identity, RLS, loyalty, customer API and after-sales migrations were applied and tested on a separate Neon branch.
- The latest observed Render database connection error was PostgreSQL `28P01` (invalid password). Do not claim production database-backed forms, admin lists or checkout are live until the connection succeeds and health reports `database: connected`.
- Do not claim payment gateway, automated refunds, courier GPS, SMS/WhatsApp automation or AI features are active until their providers and credentials are configured and end-to-end tested.
