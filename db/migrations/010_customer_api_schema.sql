CREATE SCHEMA IF NOT EXISTS customer_api;
GRANT USAGE ON SCHEMA customer_api TO authenticated;

CREATE OR REPLACE VIEW customer_api.customer_profiles WITH (security_invoker=true) AS
SELECT user_id,email,full_name,phone,phone_verified_at,created_at,updated_at
FROM public.customer_profiles;

CREATE OR REPLACE VIEW customer_api.customer_addresses WITH (security_invoker=true) AS
SELECT id,user_id,label,recipient_name,phone,address,district,postal_code,is_default,created_at
FROM public.customer_addresses;

CREATE OR REPLACE VIEW customer_api.loyalty_accounts WITH (security_invoker=true) AS
SELECT user_id,points_balance,updated_at FROM public.loyalty_accounts;

CREATE OR REPLACE VIEW customer_api.loyalty_ledger WITH (security_invoker=true) AS
SELECT id,user_id,points_delta,reason,order_id,created_at FROM public.loyalty_ledger;

CREATE OR REPLACE VIEW customer_api.customer_order_history WITH (security_invoker=true) AS
SELECT user_id,order_number,status,payment_status,subtotal_bdt,discount_bdt,
       delivery_fee_bdt,total_bdt,created_at,updated_at,courier_name,
       courier_tracking_code,courier_tracking_url
FROM public.customer_order_history;

GRANT SELECT,INSERT,UPDATE,DELETE ON customer_api.customer_profiles,customer_api.customer_addresses TO authenticated;
GRANT SELECT ON customer_api.loyalty_accounts,customer_api.loyalty_ledger,customer_api.customer_order_history TO authenticated;
GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

INSERT INTO schema_migrations(version) VALUES ('010_customer_api_schema');
