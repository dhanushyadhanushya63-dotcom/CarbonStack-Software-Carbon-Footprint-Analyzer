-- ============================================================================
-- CarbonStack – Migration V2: Performance Indexes & Data Integrity Constraints
-- Target: MySQL 8.0+
-- ============================================================================

USE carbonstack_db;

-- 1. Composite indexes for frequent dashboard & report queries
CREATE INDEX idx_infra_user_date
  ON infrastructure_records(user_id, recorded_date);

CREATE INDEX idx_infra_env_date
  ON infrastructure_records(environment, recorded_date);

CREATE INDEX idx_infra_region_date
  ON infrastructure_records(region_id, recorded_date);

CREATE INDEX idx_reports_user_generated
  ON reports(user_id, generated_at);

CREATE INDEX idx_reports_status_type
  ON reports(status, type);

-- 2. Data integrity CHECK constraints on infrastructure_records
ALTER TABLE infrastructure_records
  ADD CONSTRAINT chk_memory_non_neg CHECK (memory_gb >= 0),
  ADD CONSTRAINT chk_storage_non_neg CHECK (storage_gb >= 0),
  ADD CONSTRAINT chk_runtime_non_neg CHECK (runtime_hours >= 0),
  ADD CONSTRAINT chk_network_non_neg CHECK (network_gb >= 0),
  ADD CONSTRAINT chk_pue_min CHECK (pue >= 1.00),
  ADD CONSTRAINT chk_energy_non_neg CHECK (estimated_energy_kwh >= 0),
  ADD CONSTRAINT chk_emissions_non_neg CHECK (estimated_emissions_kg >= 0);

-- 3. Data integrity CHECK constraints on users & grid_regions
ALTER TABLE users
  ADD CONSTRAINT chk_user_default_pue CHECK (default_pue >= 1.00),
  ADD CONSTRAINT chk_user_role CHECK (role IN ('USER', 'ADMIN'));

ALTER TABLE grid_regions
  ADD CONSTRAINT chk_grid_factor_non_neg CHECK (factor_gco2e_per_kwh >= 0),
  ADD CONSTRAINT chk_renewable_pct_range CHECK (renewable_pct <= 100);
