ALTER TABLE warranty_registry
  ADD COLUMN IF NOT EXISTS customer_phone VARCHAR(20) NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS warranty_registry_phone_idx ON warranty_registry(customer_phone);
