-- ============================================================================
-- CarbonStack – Migration V3: Audit Log Table & Triggers
-- Target: MySQL 8.0+
-- ============================================================================

USE carbonstack_db;

-- 1. Audit log table for tracking critical infrastructure & grid factor changes
CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  table_name VARCHAR(64) NOT NULL,
  record_id VARCHAR(64) NOT NULL,
  action_type VARCHAR(16) NOT NULL,
  summary VARCHAR(255) NOT NULL,
  changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_audit_action CHECK (action_type IN ('INSERT', 'UPDATE', 'DELETE'))
);

CREATE INDEX idx_audit_table_record ON audit_logs(table_name, record_id);
CREATE INDEX idx_audit_changed_at ON audit_logs(changed_at);

DELIMITER $$

-- 2. Trigger: Log new infrastructure record insertions
DROP TRIGGER IF EXISTS trg_infra_after_insert$$
CREATE TRIGGER trg_infra_after_insert
AFTER INSERT ON infrastructure_records
FOR EACH ROW
BEGIN
  INSERT INTO audit_logs (table_name, record_id, action_type, summary)
  VALUES (
    'infrastructure_records',
    NEW.id,
    'INSERT',
    CONCAT('Logged ', NEW.service_name, ' (', NEW.environment, ') in ', NEW.region_id, ': ', NEW.estimated_emissions_kg, ' kg CO2e')
  );
END$$

-- 3. Trigger: Log infrastructure record deletions
DROP TRIGGER IF EXISTS trg_infra_after_delete$$
CREATE TRIGGER trg_infra_after_delete
AFTER DELETE ON infrastructure_records
FOR EACH ROW
BEGIN
  INSERT INTO audit_logs (table_name, record_id, action_type, summary)
  VALUES (
    'infrastructure_records',
    OLD.id,
    'DELETE',
    CONCAT('Deleted ', OLD.service_name, ' (', OLD.environment, ') recorded on ', OLD.recorded_date)
  );
END$$

-- 4. Trigger: Log grid carbon intensity factor updates
DROP TRIGGER IF EXISTS trg_grid_region_after_update$$
CREATE TRIGGER trg_grid_region_after_update
AFTER UPDATE ON grid_regions
FOR EACH ROW
BEGIN
  IF OLD.factor_gco2e_per_kwh <> NEW.factor_gco2e_per_kwh THEN
    INSERT INTO audit_logs (table_name, record_id, action_type, summary)
    VALUES (
      'grid_regions',
      NEW.id,
      'UPDATE',
      CONCAT('Grid factor updated from ', OLD.factor_gco2e_per_kwh, ' to ', NEW.factor_gco2e_per_kwh, ' gCO2e/kWh')
    );
  END IF;
END$$

DELIMITER ;
