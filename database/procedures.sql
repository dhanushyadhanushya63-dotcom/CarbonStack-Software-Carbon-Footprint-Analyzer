-- ============================================================================
-- CarbonStack – Stored Procedures
-- Target: MySQL 8.0+
-- ============================================================================

USE carbonstack_db;

DELIMITER $$

-- 1. Get a user's carbon footprint summary over the last N days
DROP PROCEDURE IF EXISTS sp_get_user_carbon_summary$$
CREATE PROCEDURE sp_get_user_carbon_summary(
  IN p_user_id BIGINT,
  IN p_days INT
)
BEGIN
  SELECT
    COUNT(*) AS total_records,
    ROUND(COALESCE(SUM(estimated_energy_kwh), 0), 2) AS total_energy_kwh,
    ROUND(COALESCE(SUM(estimated_emissions_kg), 0), 2) AS total_emissions_kg,
    ROUND(COALESCE(AVG(cpu_usage_pct), 0), 2) AS avg_cpu_pct
  FROM infrastructure_records
  WHERE (p_user_id IS NULL OR user_id = p_user_id)
    AND recorded_date >= CURDATE() - INTERVAL p_days DAY;
END$$

-- 2. Log a new infrastructure record with automatic grid factor lookup
DROP PROCEDURE IF EXISTS sp_log_infrastructure_record$$
CREATE PROCEDURE sp_log_infrastructure_record(
  IN p_id VARCHAR(24),
  IN p_user_id BIGINT,
  IN p_service_name VARCHAR(120),
  IN p_environment VARCHAR(30),
  IN p_region_id VARCHAR(40),
  IN p_cpu_usage_pct DECIMAL(5,2),
  IN p_memory_gb DECIMAL(10,2),
  IN p_storage_gb DECIMAL(12,2),
  IN p_runtime_hours DECIMAL(10,2),
  IN p_network_gb DECIMAL(12,2),
  IN p_pue DECIMAL(4,2),
  IN p_recorded_date DATE
)
BEGIN
  DECLARE v_grid_factor DECIMAL(8,2);
  DECLARE v_energy_kwh DECIMAL(12,2);
  DECLARE v_emissions_kg DECIMAL(12,2);

  SELECT factor_gco2e_per_kwh
    INTO v_grid_factor
    FROM grid_regions
   WHERE id = p_region_id
   LIMIT 1;

  IF v_grid_factor IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Invalid region_id: region not found in grid_regions';
  END IF;

  -- Simplified energy estimation (kWh) aligned with CarbonStack model
  SET v_energy_kwh = ROUND(
    ((p_cpu_usage_pct / 100.0) * 0.12 + p_memory_gb * 0.00038 + p_storage_gb * 0.00002)
    * p_runtime_hours * p_pue + (p_network_gb * 0.001),
    2
  );
  SET v_emissions_kg = ROUND((v_energy_kwh * v_grid_factor) / 1000.0, 2);

  INSERT INTO infrastructure_records (
    id, user_id, service_name, environment, region_id,
    cpu_usage_pct, memory_gb, storage_gb, runtime_hours, network_gb,
    pue, grid_factor, estimated_energy_kwh, estimated_emissions_kg, recorded_date
  ) VALUES (
    p_id, p_user_id, p_service_name, p_environment, p_region_id,
    p_cpu_usage_pct, p_memory_gb, p_storage_gb, p_runtime_hours, p_network_gb,
    p_pue, v_grid_factor, v_energy_kwh, v_emissions_kg, p_recorded_date
  );
END$$

DELIMITER ;
