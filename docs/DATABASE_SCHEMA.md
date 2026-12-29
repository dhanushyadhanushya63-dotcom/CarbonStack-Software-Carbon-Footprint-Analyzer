# MySQL Database Schema Draft

Proposed relational schema for integrating the **Java Spring Boot** backend with **MySQL**.

```sql
CREATE DATABASE IF NOT EXISTS carbonstack_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE carbonstack_db;

CREATE TABLE users (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL, -- BCrypt hash only
  organization VARCHAR(160) NOT NULL,
  role ENUM('ADMIN', 'USER') NOT NULL DEFAULT 'USER',
  default_region VARCHAR(40) DEFAULT 'eu-central-1',
  default_pue DECIMAL(4,2) DEFAULT 1.28,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE grid_regions (
  id VARCHAR(40) PRIMARY KEY,
  label VARCHAR(120) NOT NULL,
  factor_gco2e_per_kwh DECIMAL(8,2) NOT NULL,
  renewable_pct TINYINT UNSIGNED NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE infrastructure_records (
  id VARCHAR(24) PRIMARY KEY,
  user_id BIGINT NOT NULL,
  service_name VARCHAR(120) NOT NULL,
  environment ENUM('Production', 'Staging', 'Development') NOT NULL,
  region_id VARCHAR(40) NOT NULL,
  cpu_usage_pct DECIMAL(5,2) NOT NULL,
  memory_gb DECIMAL(10,2) NOT NULL,
  storage_gb DECIMAL(12,2) NOT NULL,
  runtime_hours DECIMAL(10,2) NOT NULL,
  network_gb DECIMAL(12,2) NOT NULL,
  pue DECIMAL(4,2) NOT NULL DEFAULT 1.28,
  estimated_energy_kwh DECIMAL(12,2) NOT NULL,
  estimated_emissions_kg DECIMAL(12,2) NOT NULL,
  recorded_date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (region_id) REFERENCES grid_regions(id)
);

CREATE TABLE reports (
  id VARCHAR(24) PRIMARY KEY,
  user_id BIGINT NOT NULL,
  title VARCHAR(180) NOT NULL,
  format ENUM('PDF', 'CSV', 'JSON') NOT NULL,
  category VARCHAR(80) NOT NULL,
  range_days INT,
  status ENUM('READY', 'GENERATING', 'FAILED') NOT NULL DEFAULT 'READY',
  generated_at DATE NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

> **Note:** Always store hashed passwords using `BCryptPasswordEncoder` in Spring Boot and never commit database credentials to version control.
