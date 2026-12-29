# CarbonStack REST API Specification (Spring Boot Ready)

Base URL: `http://localhost:8080/api/v1`

This document defines the REST API contract prepared for the Java Spring Boot + MySQL backend matching `frontend/js/api.js`.

## Authentication
- **`POST /auth/login`** — Authenticate user credentials (`{ email, password, rememberMe }`). Returns `{ user, token }` (server-side BCrypt verification).
- **`POST /auth/register`** — Register a new user (`{ fullName, email, password, organization, role }`).
- **`POST /auth/logout`** — Invalidate current session / refresh token.
- **`POST /auth/forgot-password`** — Request password reset link via backend email service.

## Dashboard & Analytics
- **`GET /dashboard/summary?range=30`** — Returns KPI totals (`totalRecords`, `energyKwh`, `emissionsKg`, `avgCpu`) and trend series.
- **`GET /analytics/energy?range=30`** — Breakdown by resource (`cpuKwh`, `memoryKwh`, `storageKwh`, `networkKwh`) and top services.
- **`GET /analytics/emissions?range=30`** — Emissions aggregated by date range and cloud region.

## Infrastructure Records (CRUD)
- **`GET /infrastructure`** — List recorded services with optional `environment`, `region`, and `q` filters.
- **`POST /infrastructure`** — Create a new infrastructure record and persist calculated estimates.
- **`PUT /infrastructure/{id}`** — Update an existing record and recalculate energy & CO₂e estimates.
- **`DELETE /infrastructure/{id}`** — Delete a record by ID.

## Estimator, Comparison, Reports & Profile
- **`POST /calculator/estimate`** — Compute transparent kWh & kg CO₂e estimates with regional grid factor & PUE.
- **`GET /comparison?serviceA={id}&serviceB={id}`** — Side-by-side comparison payload using consistent units.
- **`GET /reports`** — List generated sustainability reports.
- **`GET /reports/{id}/download`** — Stream generated PDF, CSV, or JSON report artifact.
- **`GET /profile`** / **`PUT /profile`** — Retrieve or update user profile, default region, PUE, and notification preferences.

> **Security Note:** Never store secrets, SMTP passwords, or API keys in frontend JavaScript. Use Spring Boot environment variables or `application-local.properties` (git-ignored).
