-- ============================================================================
-- CarbonStack – Analytical SQL Views
-- Target: MySQL 8.0+
-- ============================================================================

USE carbonstack_db;

-- 1. Daily aggregated energy and carbon emissions by environment & region
CREATE OR REPLACE VIEW vw_daily_emissions_summary AS
SELECT
  ir.recorded_date,
  ir.environment,
  ir.region_id,
  gr.label AS region_label,
  COUNT(*) AS record_count,
  ROUND(SUM(ir.estimated_energy_kwh), 2) AS total_energy_kwh,
  ROUND(SUM(ir.estimated_emissions_kg), 2) AS total_emissions_kg,
  ROUND(AVG(ir.cpu_usage_pct), 2) AS avg_cpu_pct
FROM infrastructure_records ir
JOIN grid_regions gr ON gr.id = ir.region_id
GROUP BY ir.recorded_date, ir.environment, ir.region_id, gr.label;

-- 2. Service-level carbon footprint leaderboard
CREATE OR REPLACE VIEW vw_service_carbon_leaderboard AS
SELECT
  ir.service_name,
  ir.environment,
  COUNT(*) AS measurement_count,
  ROUND(SUM(ir.estimated_energy_kwh), 2) AS total_energy_kwh,
  ROUND(SUM(ir.estimated_emissions_kg), 2) AS total_emissions_kg,
  ROUND(AVG(ir.cpu_usage_pct), 2) AS avg_cpu_pct,
  MAX(ir.recorded_date) AS last_recorded_date
FROM infrastructure_records ir
GROUP BY ir.service_name, ir.environment
ORDER BY total_emissions_kg DESC;

-- 3. Regional renewable energy vs. actual emissions impact
CREATE OR REPLACE VIEW vw_region_renewable_impact AS
SELECT
  gr.id AS region_id,
  gr.label AS region_label,
  gr.factor_gco2e_per_kwh,
  gr.renewable_pct,
  COUNT(ir.id) AS total_records,
  ROUND(COALESCE(SUM(ir.estimated_energy_kwh), 0), 2) AS total_energy_kwh,
  ROUND(COALESCE(SUM(ir.estimated_emissions_kg), 0), 2) AS total_emissions_kg
FROM grid_regions gr
LEFT JOIN infrastructure_records ir ON ir.region_id = gr.id
GROUP BY gr.id, gr.label, gr.factor_gco2e_per_kwh, gr.renewable_pct;
