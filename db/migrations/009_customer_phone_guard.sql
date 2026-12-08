REVOKE INSERT,UPDATE ON customer_profiles FROM authenticated;
GRANT INSERT (user_id,email,full_name,phone), UPDATE (full_name,phone) ON customer_profiles TO authenticated;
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
INSERT INTO schema_migrations(version) VALUES ('009_customer_phone_guard');
