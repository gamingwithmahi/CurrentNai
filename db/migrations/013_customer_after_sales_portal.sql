ALTER TABLE support_requests
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES customer_profiles(user_id) ON DELETE CASCADE;
ALTER TABLE support_requests DROP CONSTRAINT IF EXISTS support_requests_request_type_check;
ALTER TABLE support_requests ADD CONSTRAINT support_requests_request_type_check
  CHECK (request_type IN ('return','refund','exchange','warranty','repair','service','b2b','affiliate','career','contact'));

ALTER TABLE support_requests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS support_requests_customer_self ON support_requests;
CREATE POLICY support_requests_customer_select ON support_requests
  FOR SELECT TO authenticated USING (user_id=auth.uid());
DROP POLICY IF EXISTS support_requests_customer_insert ON support_requests;
CREATE POLICY support_requests_customer_insert ON support_requests
  FOR INSERT TO authenticated WITH CHECK (user_id=auth.uid());
DROP POLICY IF EXISTS support_requests_app_access ON support_requests;
CREATE POLICY support_requests_app_access ON support_requests
  FOR ALL TO currentnai_render_app USING (TRUE) WITH CHECK (TRUE);

CREATE OR REPLACE FUNCTION validate_customer_support_request()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $supportguard$
DECLARE profile customer_profiles%ROWTYPE;
BEGIN
  IF NEW.user_id IS NULL THEN
    RETURN NEW;
  END IF;
  SELECT * INTO profile FROM customer_profiles WHERE user_id=NEW.user_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Customer profile not found'; END IF;
  NEW.customer_name:=profile.full_name;
  NEW.phone:=profile.phone;
  NEW.email:=profile.email;
  IF NEW.request_type IN ('return','refund','exchange','warranty','repair','service') THEN
    IF profile.phone_verified_at IS NULL OR profile.phone='' THEN
      RAISE EXCEPTION 'Phone verification is required for after-sales requests';
    END IF;
  END IF;
  IF NEW.request_type IN ('return','refund','exchange') THEN
    IF NEW.order_number='' OR NOT EXISTS (
      SELECT 1 FROM orders WHERE order_number=NEW.order_number AND phone=profile.phone
    ) THEN
      RAISE EXCEPTION 'Order number does not match the verified customer phone';
    END IF;
  END IF;
  RETURN NEW;
END
$supportguard$;
DROP TRIGGER IF EXISTS support_requests_customer_guard ON support_requests;
CREATE TRIGGER support_requests_customer_guard BEFORE INSERT ON support_requests
FOR EACH ROW EXECUTE FUNCTION validate_customer_support_request();

CREATE OR REPLACE VIEW customer_api.support_requests WITH (security_invoker=true) AS
SELECT id,user_id,request_type,order_number,product_name,serial_number,subject,message,status,created_at,updated_at
FROM public.support_requests;
GRANT SELECT,INSERT ON customer_api.support_requests TO authenticated;
INSERT INTO schema_migrations(version) VALUES ('013_customer_after_sales_portal');
