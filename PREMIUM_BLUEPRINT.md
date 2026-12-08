# CurrentNai Premium Luxury E-commerce Blueprint

This repository is being developed against the supplied two-section visual blueprint.

## Essential structure
- Header and navigation: brand, live product search, mega-category navigation, cart count, account entry and support entry points.
- Hero and home merchandising: cinematic campaign area, flash-sale timer, category merchandising and four-column product cards.
- Product details: gallery, variants, technical specifications, warranty/delivery details and review area.
- Checkout and logistics: cart drawer, guest COD form, order confirmation, order tracking and courier status.

## Premium upgrades
- Dark/light luxury theme with restrained champagne-gold accents.
- Side-by-side product comparison.
- 360-degree product viewer and AR preview (requires verified 3D/GLB assets and an AR-compatible mobile experience).
- Unboxing video/reels (requires owned/licensed video URLs).
- VIP Club/rewards (requires customer accounts and persistent points ledger).
- Gift wrap and greeting message.
- WhatsApp concierge (requires the store's official WhatsApp number and staffed support workflow).
- Courier tracking (requires courier account/API credentials).
- Authenticity and warranty protection (requires supplier/manufacturer verification and actual warranty terms).

## Production integrations that need owner credentials
- Durable order/catalog/customer storage: managed PostgreSQL or another production database.
- Payment gateway: merchant onboarding and provider credentials; COD can be offered separately.
- Cloudflare: DNS access and zone configuration.
- Google Analytics 4 and Meta Pixel: property/pixel IDs and consent/privacy configuration.
- Courier API and WhatsApp Business: approved business accounts and credentials.
- Domain: DNS access for currentnai.com and Render custom-domain verification.

## Important implementation boundary
The storefront can demonstrate shopping flows without claiming that a real order, payment, courier booking, customer account, loyalty reward or analytics event has been processed. Production actions must only be enabled after their secure backend and owner credentials are configured.
