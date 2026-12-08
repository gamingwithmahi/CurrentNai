ALTER TABLE products
  ADD COLUMN IF NOT EXISTS specifications JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS variants JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS model_3d_url TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS video_url TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS warranty_months INTEGER NOT NULL DEFAULT 0 CHECK (warranty_months BETWEEN 0 AND 120);

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS courier_name VARCHAR(100) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS courier_tracking_url TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS courier_tracking_code VARCHAR(120) NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS price_drop_alerts (
  id BIGSERIAL PRIMARY KEY,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(254) NOT NULL DEFAULT '',
  target_price_bdt BIGINT CHECK (target_price_bdt IS NULL OR target_price_bdt > 0),
  consent_sms BOOLEAN NOT NULL DEFAULT FALSE,
  consent_email BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active','notified','cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notified_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS price_drop_alerts_product_idx ON price_drop_alerts(product_id,status);

CREATE TABLE IF NOT EXISTS trade_in_requests (
  id BIGSERIAL PRIMARY KEY,
  customer_name VARCHAR(100) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(254) NOT NULL DEFAULT '',
  brand VARCHAR(100) NOT NULL,
  model VARCHAR(160) NOT NULL,
  condition_grade VARCHAR(20) NOT NULL CHECK (condition_grade IN ('excellent','good','fair','poor')),
  accessories TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'new' CHECK (status IN ('new','reviewing','quote_sent','accepted','rejected','completed')),
  estimated_value_bdt BIGINT CHECK (estimated_value_bdt IS NULL OR estimated_value_bdt >= 0),
  admin_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS trade_in_requests_created_idx ON trade_in_requests(created_at DESC);

CREATE TABLE IF NOT EXISTS product_bundles (
  id BIGSERIAL PRIMARY KEY,
  slug VARCHAR(160) NOT NULL UNIQUE,
  title VARCHAR(180) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  discount_bdt BIGINT NOT NULL DEFAULT 0 CHECK (discount_bdt >= 0),
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS product_bundle_items (
  bundle_id BIGINT NOT NULL REFERENCES product_bundles(id) ON DELETE CASCADE,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity BETWEEN 1 AND 10),
  PRIMARY KEY(bundle_id,product_id)
);
CREATE INDEX IF NOT EXISTS product_bundles_public_idx ON product_bundles(is_published,created_at DESC);

CREATE TABLE IF NOT EXISTS warranty_registry (
  id BIGSERIAL PRIMARY KEY,
  product_id BIGINT REFERENCES products(id) ON DELETE SET NULL,
  serial_number VARCHAR(100) NOT NULL UNIQUE,
  warranty_start DATE NOT NULL,
  warranty_end DATE NOT NULL,
  service_center VARCHAR(180) NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (warranty_end >= warranty_start)
);
