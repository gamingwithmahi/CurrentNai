CREATE TABLE IF NOT EXISTS customer_profiles (
  user_id UUID PRIMARY KEY,
  email VARCHAR(254) NOT NULL,
  full_name VARCHAR(100) NOT NULL DEFAULT '',
  phone VARCHAR(20) NOT NULL DEFAULT '',
  phone_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS customer_profiles_verified_phone_unique ON customer_profiles(phone) WHERE phone<>'' AND phone_verified_at IS NOT NULL;
CREATE TABLE IF NOT EXISTS customer_addresses (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES customer_profiles(user_id) ON DELETE CASCADE,
  label VARCHAR(60) NOT NULL DEFAULT 'Home',
  recipient_name VARCHAR(100) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  address TEXT NOT NULL,
  district VARCHAR(100) NOT NULL,
  postal_code VARCHAR(20) NOT NULL DEFAULT '',
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS customer_addresses_user_idx ON customer_addresses(user_id,created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS customer_addresses_one_default_idx ON customer_addresses(user_id) WHERE is_default=TRUE;

CREATE TABLE IF NOT EXISTS loyalty_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK(id=1),
  points_per_100_bdt INTEGER NOT NULL DEFAULT 0 CHECK(points_per_100_bdt BETWEEN 0 AND 100),
  minimum_redemption_points INTEGER NOT NULL DEFAULT 0 CHECK(minimum_redemption_points>=0),
  redemption_value_bdt INTEGER NOT NULL DEFAULT 0 CHECK(redemption_value_bdt>=0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
INSERT INTO loyalty_settings(id,points_per_100_bdt,minimum_redemption_points,redemption_value_bdt)
VALUES(1,0,0,0) ON CONFLICT(id) DO NOTHING;

CREATE TABLE IF NOT EXISTS loyalty_accounts (
  user_id UUID PRIMARY KEY REFERENCES customer_profiles(user_id) ON DELETE CASCADE,
  points_balance BIGINT NOT NULL DEFAULT 0 CHECK(points_balance>=0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS loyalty_ledger (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES customer_profiles(user_id) ON DELETE CASCADE,
  points_delta INTEGER NOT NULL,
  reason VARCHAR(160) NOT NULL,
  order_id BIGINT REFERENCES orders(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS loyalty_ledger_user_idx ON loyalty_ledger(user_id,created_at DESC);

ALTER TABLE customer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE loyalty_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE loyalty_ledger ENABLE ROW LEVEL SECURITY;

REVOKE INSERT,UPDATE ON customer_profiles FROM authenticated;
GRANT INSERT (user_id,email,full_name,phone), UPDATE (full_name,phone) ON customer_profiles TO authenticated;
REVOKE ALL ON loyalty_settings FROM authenticated;
REVOKE INSERT,UPDATE,DELETE ON loyalty_accounts,loyalty_ledger FROM authenticated;
GRANT SELECT ON loyalty_accounts,loyalty_ledger TO authenticated;
DROP POLICY IF EXISTS customer_profiles_self ON customer_profiles;
CREATE POLICY customer_profiles_self ON customer_profiles
  FOR ALL TO authenticated USING (user_id=auth.uid()) WITH CHECK (user_id=auth.uid());
DROP POLICY IF EXISTS customer_addresses_self ON customer_addresses;
CREATE POLICY customer_addresses_self ON customer_addresses
  FOR ALL TO authenticated USING (user_id=auth.uid()) WITH CHECK (user_id=auth.uid());
DROP POLICY IF EXISTS loyalty_accounts_self ON loyalty_accounts;
CREATE POLICY loyalty_accounts_self ON loyalty_accounts
  FOR SELECT TO authenticated USING (user_id=auth.uid());
DROP POLICY IF EXISTS loyalty_ledger_self ON loyalty_ledger;
CREATE POLICY loyalty_ledger_self ON loyalty_ledger
  FOR SELECT TO authenticated USING (user_id=auth.uid());

CREATE OR REPLACE FUNCTION prevent_verified_customer_phone_change()
RETURNS TRIGGER LANGUAGE plpgsql AS $phoneguard$
BEGIN
  IF OLD.phone_verified_at IS NOT NULL AND NEW.phone IS DISTINCT FROM OLD.phone THEN
    RAISE EXCEPTION 'Verified phone numbers can only be changed by store support';
  END IF;
  RETURN NEW;
END
$phoneguard$;
DROP TRIGGER IF EXISTS customer_profiles_phone_guard ON customer_profiles;
CREATE TRIGGER customer_profiles_phone_guard BEFORE UPDATE OF phone ON customer_profiles
FOR EACH ROW EXECUTE FUNCTION prevent_verified_customer_phone_change();

CREATE OR REPLACE FUNCTION award_customer_loyalty_points()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $body$
DECLARE rate INTEGER; awarded INTEGER;
BEGIN
  IF NEW.status='delivered' AND OLD.status IS DISTINCT FROM 'delivered' THEN
    SELECT points_per_100_bdt INTO rate FROM loyalty_settings WHERE id=1;
    IF COALESCE(rate,0)>0 THEN
      SELECT FLOOR(NEW.total_bdt/100.0)*rate INTO awarded;
      IF awarded>0 THEN
        INSERT INTO loyalty_accounts(user_id,points_balance)
        SELECT user_id,awarded FROM customer_profiles
        WHERE phone=NEW.phone AND phone_verified_at IS NOT NULL
        ON CONFLICT(user_id) DO UPDATE SET points_balance=loyalty_accounts.points_balance+EXCLUDED.points_balance,updated_at=NOW();
        INSERT INTO loyalty_ledger(user_id,points_delta,reason,order_id)
        SELECT user_id,awarded,'Points for delivered order',NEW.id FROM customer_profiles
        WHERE phone=NEW.phone AND phone_verified_at IS NOT NULL;
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END $body$;
DROP TRIGGER IF EXISTS orders_award_loyalty_points ON orders;
CREATE TRIGGER orders_award_loyalty_points AFTER UPDATE OF status ON orders
FOR EACH ROW EXECUTE FUNCTION award_customer_loyalty_points();

CREATE OR REPLACE VIEW customer_order_history WITH (security_invoker=true) AS
SELECT p.user_id,o.order_number,o.status,o.payment_status,o.subtotal_bdt,o.discount_bdt,
       o.delivery_fee_bdt,o.total_bdt,o.created_at,o.updated_at,o.courier_name,
       o.courier_tracking_code,o.courier_tracking_url
FROM customer_profiles p
JOIN orders o ON o.phone=p.phone
WHERE p.phone_verified_at IS NOT NULL;
GRANT SELECT ON customer_order_history TO authenticated;

INSERT INTO schema_migrations(version) VALUES ('008_customer_account_loyalty');
