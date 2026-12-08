CREATE OR REPLACE FUNCTION validate_customer_support_request()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $supportguard$
DECLARE profile customer_profiles%ROWTYPE;
BEGIN
  IF NEW.user_id IS NULL THEN
    RETURN NEW;
  END IF;
  IF NEW.request_type NOT IN ('return','refund','exchange','warranty','repair','service') THEN
    RAISE EXCEPTION 'This request type is not available in the customer after-sales portal';
  END IF;
  SELECT * INTO profile FROM customer_profiles WHERE user_id=NEW.user_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Customer profile not found'; END IF;
  NEW.customer_name:=profile.full_name;
  NEW.phone:=profile.phone;
  NEW.email:=profile.email;
  IF profile.phone_verified_at IS NULL OR profile.phone='' THEN
    RAISE EXCEPTION 'Phone verification is required for after-sales requests';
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
INSERT INTO schema_migrations(version) VALUES ('014_customer_support_request_guard');
