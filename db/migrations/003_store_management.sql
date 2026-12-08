CREATE TABLE IF NOT EXISTS store_delivery_rates (
  id BIGSERIAL PRIMARY KEY,
  zone_key VARCHAR(40) NOT NULL UNIQUE,
  zone_name VARCHAR(100) NOT NULL,
  fee_bdt BIGINT NOT NULL CHECK (fee_bdt >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
INSERT INTO store_delivery_rates (zone_key, zone_name, fee_bdt)
VALUES ('chattogram_city','Chattogram city',0),
       ('dhaka_city','Dhaka city',0),
       ('outside_metro','Outside Dhaka & Chattogram',0)
ON CONFLICT (zone_key) DO NOTHING;

CREATE TABLE IF NOT EXISTS store_coupons (
  id BIGSERIAL PRIMARY KEY,
  code VARCHAR(40) NOT NULL UNIQUE,
  discount_type VARCHAR(12) NOT NULL CHECK (discount_type IN ('percent','fixed')),
  discount_value BIGINT NOT NULL CHECK (discount_value > 0),
  minimum_order_bdt BIGINT NOT NULL DEFAULT 0 CHECK (minimum_order_bdt >= 0),
  max_uses INTEGER CHECK (max_uses IS NULL OR max_uses > 0),
  used_count INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  starts_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (discount_type <> 'percent' OR discount_value <= 100)
);

CREATE TABLE IF NOT EXISTS store_promotions (
  id BIGSERIAL PRIMARY KEY,
  title VARCHAR(140) NOT NULL,
  message VARCHAR(500) NOT NULL,
  image_url TEXT NOT NULL DEFAULT '',
  button_label VARCHAR(40) NOT NULL DEFAULT 'Shop now',
  button_url VARCHAR(500) NOT NULL DEFAULT '/#products',
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS store_promotions_active_idx ON store_promotions (is_active, starts_at, ends_at);
