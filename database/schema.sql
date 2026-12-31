-- ============================================================================
-- CarbonStack – Software Carbon Footprint Analyzer
-- MySQL 8 Database Schema
-- ============================================================================

CREATE DATABASE IF NOT EXISTS carbonstack_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE carbonstack_db;

-- 1. Users table (stores BCrypt password hash only; never plain-text)
CREATE TABLE IF NOT EXISTS users (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  organization VARCHAR(160) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'USER',
  default_region VARCHAR(40) NOT NULL DEFAULT 'eu-central-1',
  default_pue DECIMAL(4,2) NOT NULL DEFAULT 1.28,
  notify_high_emission BOOLEAN NOT NULL DEFAULT TRUE,
  notify_weekly_summary BOOLEAN NOT NULL DEFAULT TRUE,
  notify_report_ready BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Cloud / grid regional carbon intensity factors (gCO2e per kWh)
CREATE TABLE IF NOT EXISTS grid_regions (
  id VARCHAR(40) PRIMARY KEY,
  label VARCHAR(120) NOT NULL,
  factor_gco2e_per_kwh DECIMAL(8,2) NOT NULL,
  renewable_pct TINYINT UNSIGNED NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 3. Infrastructure usage & calculated sustainability records
CREATE TABLE IF NOT EXISTS infrastructure_records (
  id VARCHAR(24) PRIMARY KEY,
  user_id BIGINT NULL,
  service_name VARCHAR(120) NOT NULL,
  environment VARCHAR(30) NOT NULL,
  region_id VARCHAR(40) NOT NULL,
  cpu_usage_pct DECIMAL(5,2) NOT NULL,
  memory_gb DECIMAL(10,2) NOT NULL,
  storage_gb DECIMAL(12,2) NOT NULL,
  runtime_hours DECIMAL(10,2) NOT NULL,
  network_gb DECIMAL(12,2) NOT NULL,
  pue DECIMAL(4,2) NOT NULL DEFAULT 1.28,
  grid_factor DECIMAL(8,2) NOT NULL,
  estimated_energy_kwh DECIMAL(12,2) NOT NULL,
  estimated_emissions_kg DECIMAL(12,2) NOT NULL,
  recorded_date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_infra_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_infra_region FOREIGN KEY (region_id) REFERENCES grid_regions(id),
  CONSTRAINT chk_cpu_range CHECK (cpu_usage_pct >= 0 AND cpu_usage_pct <= 100),
  CONSTRAINT chk_env_values CHECK (environment IN ('Production', 'Staging', 'Development'))
);

CREATE INDEX idx_infra_recorded_date ON infrastructure_records(recorded_date);
CREATE INDEX idx_infra_environment ON infrastructure_records(environment);
CREATE INDEX idx_infra_region ON infrastructure_records(region_id);

-- 4. Generated sustainability reports metadata
CREATE TABLE IF NOT EXISTS reports (
  id VARCHAR(24) PRIMARY KEY,
  user_id BIGINT NULL,
  title VARCHAR(180) NOT NULL,
  type VARCHAR(12) NOT NULL,
  category VARCHAR(80) NOT NULL,
  range_days INT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'Ready',
  size_label VARCHAR(80) DEFAULT 'Server-generated',
  generated_at DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_report_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT chk_report_type CHECK (type IN ('PDF', 'CSV', 'JSON'))
);
