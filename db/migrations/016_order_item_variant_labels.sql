ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS variant_label VARCHAR(300) NOT NULL DEFAULT '';

CREATE OR REPLACE VIEW public.customer_order_history WITH (security_invoker=true) AS
SELECT p.user_id,o.order_number,o.status,o.payment_status,o.subtotal_bdt,o.discount_bdt,
       o.delivery_fee_bdt,o.total_bdt,o.created_at,o.updated_at,o.courier_name,
       o.courier_tracking_code,o.courier_tracking_url,
       COALESCE((SELECT json_agg(json_build_object('product_name',oi.product_name,'quantity',oi.quantity,'unit_price_bdt',oi.unit_price_bdt,'variant_label',oi.variant_label) ORDER BY oi.id)
                 FROM order_items oi WHERE oi.order_id=o.id),'[]'::json) AS items
FROM public.customer_profiles p
JOIN public.orders o ON o.phone=p.phone
WHERE p.phone_verified_at IS NOT NULL;

CREATE OR REPLACE VIEW customer_api.customer_order_history WITH (security_invoker=true) AS
SELECT user_id,order_number,status,payment_status,subtotal_bdt,discount_bdt,
       delivery_fee_bdt,total_bdt,created_at,updated_at,courier_name,
       courier_tracking_code,courier_tracking_url,items
FROM public.customer_order_history;

INSERT INTO schema_migrations(version) VALUES ('016_order_item_variant_labels');
