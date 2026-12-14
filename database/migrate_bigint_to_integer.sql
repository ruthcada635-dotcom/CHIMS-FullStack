-- Barangay Lupi CHIMS: BIGINT -> INTEGER migration for an EXISTING PostgreSQL database.
-- BACK UP YOUR DATABASE FIRST. Confirm all IDs fit INTEGER before running.
-- Drop only the existing CHIMS foreign-key constraints, convert all BIGINT columns,
-- then recreate the same foreign keys with their original referential actions.
BEGIN;
ALTER TABLE resident DROP CONSTRAINT IF EXISTS fk_resident_user;
ALTER TABLE senior_citizen DROP CONSTRAINT IF EXISTS fk_senior_resident;
ALTER TABLE health_consultation DROP CONSTRAINT IF EXISTS fk_consultation_resident;
ALTER TABLE health_consultation DROP CONSTRAINT IF EXISTS fk_consultation_user;
ALTER TABLE health_program DROP CONSTRAINT IF EXISTS fk_program_user;
ALTER TABLE announcement DROP CONSTRAINT IF EXISTS fk_announcement_user;
ALTER TABLE health_center_info DROP CONSTRAINT IF EXISTS fk_center_user;
ALTER TABLE medicine_batch DROP CONSTRAINT IF EXISTS fk_batch_medicine;
ALTER TABLE medicine_distribution DROP CONSTRAINT IF EXISTS fk_distribution_resident;
ALTER TABLE medicine_distribution DROP CONSTRAINT IF EXISTS fk_distribution_batch;
ALTER TABLE medicine_distribution DROP CONSTRAINT IF EXISTS fk_distribution_user;
ALTER TABLE prescription_verification DROP CONSTRAINT IF EXISTS fk_verification_distribution;
ALTER TABLE prescription_verification DROP CONSTRAINT IF EXISTS fk_verification_user;
ALTER TABLE inventory_transaction DROP CONSTRAINT IF EXISTS fk_transaction_batch;
ALTER TABLE inventory_transaction DROP CONSTRAINT IF EXISTS fk_transaction_user;
ALTER TABLE inventory_transaction DROP CONSTRAINT IF EXISTS fk_transaction_distribution;
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN
    SELECT table_schema, table_name, column_name
    FROM information_schema.columns
    WHERE table_schema='public' AND data_type='bigint'
    ORDER BY table_name, ordinal_position
  LOOP
    EXECUTE format('ALTER TABLE %I.%I ALTER COLUMN %I TYPE INTEGER USING %I::INTEGER',
      r.table_schema,r.table_name,r.column_name,r.column_name);
  END LOOP;
END $$;
ALTER TABLE resident ADD CONSTRAINT fk_resident_user FOREIGN KEY (registered_by) REFERENCES app_user(user_id) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE senior_citizen ADD CONSTRAINT fk_senior_resident FOREIGN KEY (resident_id) REFERENCES resident(resident_id) ON UPDATE CASCADE ON DELETE CASCADE;
ALTER TABLE health_consultation ADD CONSTRAINT fk_consultation_resident FOREIGN KEY (resident_id) REFERENCES resident(resident_id) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE health_consultation ADD CONSTRAINT fk_consultation_user FOREIGN KEY (recorded_by) REFERENCES app_user(user_id) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE health_program ADD CONSTRAINT fk_program_user FOREIGN KEY (created_by) REFERENCES app_user(user_id) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE announcement ADD CONSTRAINT fk_announcement_user FOREIGN KEY (created_by) REFERENCES app_user(user_id) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE health_center_info ADD CONSTRAINT fk_center_user FOREIGN KEY (updated_by) REFERENCES app_user(user_id) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE medicine_batch ADD CONSTRAINT fk_batch_medicine FOREIGN KEY (medicine_id) REFERENCES medicine(medicine_id) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE medicine_distribution ADD CONSTRAINT fk_distribution_resident FOREIGN KEY (resident_id) REFERENCES resident(resident_id) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE medicine_distribution ADD CONSTRAINT fk_distribution_batch FOREIGN KEY (batch_id) REFERENCES medicine_batch(batch_id) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE medicine_distribution ADD CONSTRAINT fk_distribution_user FOREIGN KEY (recorded_by) REFERENCES app_user(user_id) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE prescription_verification ADD CONSTRAINT fk_verification_distribution FOREIGN KEY (distribution_id) REFERENCES medicine_distribution(distribution_id) ON UPDATE CASCADE ON DELETE CASCADE;
ALTER TABLE prescription_verification ADD CONSTRAINT fk_verification_user FOREIGN KEY (checked_by) REFERENCES app_user(user_id) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE inventory_transaction ADD CONSTRAINT fk_transaction_batch FOREIGN KEY (batch_id) REFERENCES medicine_batch(batch_id) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE inventory_transaction ADD CONSTRAINT fk_transaction_user FOREIGN KEY (recorded_by) REFERENCES app_user(user_id) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE inventory_transaction ADD CONSTRAINT fk_transaction_distribution FOREIGN KEY (distribution_id) REFERENCES medicine_distribution(distribution_id) ON UPDATE CASCADE ON DELETE RESTRICT;
COMMIT;
-- Verify: SELECT table_name,column_name FROM information_schema.columns
-- WHERE table_schema='public' AND data_type='bigint';
