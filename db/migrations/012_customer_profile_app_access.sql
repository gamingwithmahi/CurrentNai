DROP POLICY IF EXISTS customer_profiles_app_access ON customer_profiles;
CREATE POLICY customer_profiles_app_access ON customer_profiles
  FOR ALL TO currentnai_render_app USING (TRUE) WITH CHECK (TRUE);
INSERT INTO schema_migrations(version) VALUES ('012_customer_profile_app_access');
