# CarbonStack Database Module

MySQL 8.0+ database schema, migrations, analytical views, stored procedures, triggers, and seed data for **CarbonStack – Software Carbon Footprint Analyzer**.

## Execution Order

Run the SQL scripts in the following order on a fresh MySQL 8.0+ instance:

1. `schema.sql` — Creates `carbonstack_db`, core tables (`users`, `grid_regions`, `infrastructure_records`, `reports`), foreign keys, and base indexes.
2. `migrations/V2__indexes_and_constraints.sql` — Adds composite query indexes and `CHECK` constraints for data integrity.
3. `migrations/V3__audit_triggers.sql` — Creates `audit_logs` and triggers for `infrastructure_records` and `grid_regions`.
4. `views.sql` — Creates analytical views (`vw_daily_emissions_summary`, `vw_service_carbon_leaderboard`, `vw_region_renewable_impact`).
5. `procedures.sql` — Creates stored procedures (`sp_get_user_carbon_summary`, `sp_log_infrastructure_record`).
6. `seed.sql` — Populates illustrative regional grid factors, sample infrastructure records, and report metadata.

## Core Tables & Relationships

- **`users`**: Stores user profiles, organization, default region/PUE preferences, and notification flags. Passwords are stored as BCrypt hashes only.
- **`grid_regions`**: Reference table of cloud/grid carbon intensity factors (`gCO2e/kWh`) and renewable energy percentages.
- **`infrastructure_records`**: Stores service-level resource usage (`cpu_usage_pct`, `memory_gb`, `storage_gb`, `runtime_hours`, `network_gb`), `pue`, `grid_factor`, `estimated_energy_kwh`, and `estimated_emissions_kg`.
  - `user_id` → `users(id)` (`ON DELETE SET NULL`)
  - `region_id` → `grid_regions(id)`
- **`reports`**: Metadata for generated sustainability reports (`PDF`, `CSV`, `JSON`).
  - `user_id` → `users(id)` (`ON DELETE SET NULL`)
- **`audit_logs`**: Tracks `INSERT`, `UPDATE`, and `DELETE` events on `infrastructure_records` and `grid_regions`.

## Useful Queries

```sql
-- Top-emitting services
SELECT * FROM vw_service_carbon_leaderboard LIMIT 10;

-- Regional renewable impact
SELECT * FROM vw_region_renewable_impact ORDER BY total_emissions_kg DESC;

-- 30-day summary across all records
CALL sp_get_user_carbon_summary(NULL, 30);
```
