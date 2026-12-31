-- ============================================================================
-- CarbonStack – Seed Data (Illustrative Sample / Demo Records Only)
-- NOTE: Results are modeled estimates, not certified carbon accounting.
-- Run AFTER schema.sql
-- ============================================================================

USE carbonstack_db;

-- 1. Seed 8 illustrative regional grid carbon intensity factors
INSERT INTO grid_regions (id, label, factor_gco2e_per_kwh, renewable_pct) VALUES
  ('eu-north-1',     'EU North (Stockholm — Low Carbon)',       42.00,  91),
  ('eu-west-3',      'EU West (Paris — Nuclear/Low Carbon)',    58.00,  86),
  ('us-west-2',      'US West (Oregon — Hydro Mix)',           112.00,  74),
  ('eu-central-1',   'EU Central (Frankfurt)',                 338.00,  48),
  ('us-east-1',      'US East (Virginia)',                     386.00,  36),
  ('ap-southeast-1', 'AP Southeast (Singapore)',               408.00,  18),
  ('ap-south-1',     'AP South (Mumbai)',                      632.00,  24),
  ('global-avg',     'Global Cloud Average',                   436.00,  32)
ON DUPLICATE KEY UPDATE
  label = VALUES(label),
  factor_gco2e_per_kwh = VALUES(factor_gco2e_per_kwh),
  renewable_pct = VALUES(renewable_pct);

-- 2. Seed 12 sample infrastructure records (matches frontend demo dataset)
INSERT INTO infrastructure_records (
  id, user_id, service_name, environment, region_id,
  cpu_usage_pct, memory_gb, storage_gb, runtime_hours, network_gb,
  pue, grid_factor, estimated_energy_kwh, estimated_emissions_kg, recorded_date
) VALUES
  ('INF-1001', NULL, 'auth-api-service',    'Production',  'eu-central-1',   64.00, 32.00,  520.00, 720.00,  410.00, 1.28, 338.00,  95.73,  32.36, CURDATE() - INTERVAL 2 DAY),
  ('INF-1002', NULL, 'billing-worker',      'Production',  'us-east-1',      52.00, 24.00,  380.00, 720.00,  290.00, 1.28, 386.00,  80.13,  30.93, CURDATE() - INTERVAL 4 DAY),
  ('INF-1003', NULL, 'analytics-etl-job',   'Production',  'ap-south-1',     84.00, 64.00, 2400.00, 480.00, 1620.00, 1.28, 632.00, 104.87,  66.28, CURDATE() - INTERVAL 5 DAY),
  ('INF-1004', NULL, 'web-storefront',      'Production',  'eu-north-1',     46.00, 16.00,  220.00, 720.00,  980.00, 1.28,  42.00,  82.09,   3.45, CURDATE() - INTERVAL 6 DAY),
  ('INF-1005', NULL, 'notification-mailer', 'Staging',     'us-west-2',      28.00,  8.00,  140.00, 520.00,  115.00, 1.28, 112.00,  36.55,   4.09, CURDATE() - INTERVAL 9 DAY),
  ('INF-1006', NULL, 'search-indexer',      'Production',  'ap-southeast-1', 72.00, 48.00, 1800.00, 660.00,  740.00, 1.28, 408.00, 106.23,  43.34, CURDATE() - INTERVAL 12 DAY),
  ('INF-1007', NULL, 'ml-feature-pipeline', 'Staging',     'us-east-1',      79.00, 96.00, 3100.00, 240.00,  860.00, 1.28, 386.00,  55.62,  21.47, CURDATE() - INTERVAL 18 DAY),
  ('INF-1008', NULL, 'ci-build-runner',     'Development', 'eu-west-3',      55.00, 32.00,  640.00, 310.00,  320.00, 1.28,  58.00,  39.91,   2.31, CURDATE() - INTERVAL 24 DAY),
  ('INF-1009', NULL, 'report-export-svc',   'Production',  'eu-central-1',   38.00, 16.00,  420.00, 640.00,  195.00, 1.28, 338.00,  56.58,  19.12, CURDATE() - INTERVAL 42 DAY),
  ('INF-1010', NULL, 'dev-sandbox-cluster', 'Development', 'ap-south-1',     22.00, 24.00,  500.00, 210.00,   85.00, 1.28, 632.00,  15.48,   9.78, CURDATE() - INTERVAL 68 DAY),
  ('INF-1011', NULL, 'cdn-edge-origin',     'Production',  'us-west-2',      49.00, 32.00,  950.00, 720.00, 2140.00, 1.28, 112.00, 108.55,  12.16, CURDATE() - INTERVAL 110 DAY),
  ('INF-1012', NULL, 'archive-backup-node', 'Production',  'eu-north-1',     14.00,  8.00, 4800.00, 720.00,  460.00, 1.28,  42.00,  47.58,   2.00, CURDATE() - INTERVAL 190 DAY)
ON DUPLICATE KEY UPDATE
  service_name = VALUES(service_name),
  estimated_energy_kwh = VALUES(estimated_energy_kwh),
  estimated_emissions_kg = VALUES(estimated_emissions_kg);

-- 3. Seed 4 sample report records
INSERT INTO reports (id, user_id, title, type, category, range_days, status, size_label, generated_at) VALUES
  ('RPT-2026-01', NULL, 'Monthly Sustainability Executive Summary', 'PDF',  'Summary',          30,  'Ready', 'Server export', CURDATE() - INTERVAL 1 DAY),
  ('RPT-2026-02', NULL, 'Infrastructure Energy & Emissions Export', 'CSV',  'Infrastructure',   30,  'Ready', 'Server CSV',    CURDATE() - INTERVAL 3 DAY),
  ('RPT-2026-03', NULL, 'Quarterly Carbon Impact Assessment',       'PDF',  'Carbon Footprint', 90,  'Ready', 'Server export', CURDATE() - INTERVAL 7 DAY),
  ('RPT-2026-04', NULL, 'Annual Software Sustainability Snapshot',  'JSON', 'Analytics',        365, 'Ready', 'Server JSON',   CURDATE() - INTERVAL 14 DAY)
ON DUPLICATE KEY UPDATE
  title = VALUES(title),
  status = VALUES(status);
