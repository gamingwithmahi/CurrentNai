ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS delivery_zone VARCHAR(20) NOT NULL DEFAULT 'rest',
  ADD COLUMN IF NOT EXISTS coupon_id BIGINT,
  ADD COLUMN IF NOT EXISTS coupon_code VARCHAR(32),
  ADD COLUMN IF NOT EXISTS discount_bdt BIGINT NOT NULL DEFAULT 0 CHECK (discount_bdt >= 0);

CREATE TABLE IF NOT EXISTS delivery_settings (
  zone VARCHAR(20) PRIMARY KEY CHECK (zone IN ('dhaka','chattogram','rest')),
  label VARCHAR(80) NOT NULL,
  fee_bdt BIGINT NOT NULL CHECK (fee_bdt >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
INSERT INTO delivery_settings(zone,label,fee_bdt,sort_order,is_active) VALUES
 ('dhaka','Inside Dhaka',0,1,FALSE),('chattogram','Inside Chattogram',0,2,FALSE),('rest','Rest of Bangladesh',0,3,FALSE)
ON CONFLICT(zone) DO NOTHING;

CREATE TABLE IF NOT EXISTS coupons (
  id BIGSERIAL PRIMARY KEY,
  code VARCHAR(32) NOT NULL UNIQUE,
  discount_type VARCHAR(10) NOT NULL CHECK (discount_type IN ('percent','fixed')),
  discount_value BIGINT NOT NULL CHECK (discount_value > 0),
  min_order_bdt BIGINT NOT NULL DEFAULT 0 CHECK (min_order_bdt >= 0),
  max_discount_bdt BIGINT CHECK (max_discount_bdt IS NULL OR max_discount_bdt > 0),
  max_uses INTEGER CHECK (max_uses IS NULL OR max_uses > 0),
  max_uses_per_customer INTEGER NOT NULL DEFAULT 1 CHECK (max_uses_per_customer > 0),
  uses_count INTEGER NOT NULL DEFAULT 0 CHECK (uses_count >= 0),
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (discount_type <> 'percent' OR discount_value <= 100),
  CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at)
);
CREATE TABLE IF NOT EXISTS coupon_redemptions (
  id BIGSERIAL PRIMARY KEY,
  coupon_id BIGINT NOT NULL REFERENCES coupons(id) ON DELETE RESTRICT,
  order_id BIGINT NOT NULL UNIQUE REFERENCES orders(id) ON DELETE RESTRICT,
  customer_phone VARCHAR(20) NOT NULL,
  discount_bdt BIGINT NOT NULL CHECK (discount_bdt > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS coupon_redemptions_customer_idx ON coupon_redemptions(coupon_id,customer_phone);

CREATE TABLE IF NOT EXISTS promotions (
  id BIGSERIAL PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  body VARCHAR(500) NOT NULL,
  image_url TEXT NOT NULL DEFAULT '',
  cta_label VARCHAR(40) NOT NULL DEFAULT '',
  cta_url TEXT NOT NULL DEFAULT '',
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  priority INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at)
);
CREATE INDEX IF NOT EXISTS promotions_active_idx ON promotions(is_active,priority DESC);
