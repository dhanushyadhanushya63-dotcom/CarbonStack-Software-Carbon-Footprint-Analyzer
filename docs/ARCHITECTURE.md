# CarbonStack Architecture Guide

## Overview
CarbonStack uses a clean, framework-free frontend (`frontend/`) built with HTML5, CSS3, ES6 JavaScript, Bootstrap 5, Lucide Icons, and Chart.js. It is designed to plug directly into a Java Spring Boot REST API and MySQL database.

## Frontend Module Layers
- **Pages (`frontend/*.html`)**: Landing (`index.html`), Authentication (`login.html`, `register.html`), and 7 workspace views (`dashboard.html`, `infrastructure.html`, `analytics.html`, `carbon-footprint.html`, `comparison.html`, `reports.html`, `profile.html`).
- **Design System (`frontend/css/`)**:
  - `styles.css` — Color tokens, typography, glassmorphism, landing page & shared components.
  - `animations.css` — Rotating globe rings, energy-flow dashes, scroll reveal, checkmark draw.
  - `auth.css` — Split-screen login & registration layouts, password strength meter.
  - `dashboard.css` — Sidebar shell, topbar, KPI cards, chart wrappers, responsive tables.
- **Scripts (`frontend/js/`)**:
  - `api.js` — Data layer, calculation engine, local Demo Mode store & REST hooks.
  - `validation.js` — Email, password strength, and form validation helpers.
  - `main.js` — Shared app shell (sidebar, topbar, notifications, profile menu, logout modal), toasts, counters, and scroll reveal.
  - `auth.js` — Login, email confirmation modal, registration, and success popup flow.
  - `charts.js` — Reusable Chart.js builders (Area Line, Bar, Doughnut).
  - `dashboard.js` — Workspace page controllers.
  - `reports.js` — Client-side Blob generators for valid PDF 1.4, CSV, and JSON exports.

## Energy & Carbon Estimation Model
Implemented in `CarbonStackAPI.calculateImpact()`:
1. `cpuWatts = 120 * (0.18 + 0.82 * (cpuPct / 100))`
2. `memWatts = memoryGb * 0.375`
3. `storageWatts = (storageGb / 1000) * 1.2`
4. `compute/memory/storage kWh = ((watts * runtimeHours) / 1000) * pue`
5. `networkKwh = networkGb * 0.015`
6. `totalEmissionsKg = (totalEnergyKwh * gridFactor_gCO2e_per_kWh) / 1000`

> **Disclaimer:** Values are transparent software estimates, not direct smart-meter readings or certified carbon-accounting certificates.

## Data Flow (Future Full-Stack)
```mermaid
flowchart LR
  UI["Frontend (HTML/JS/Bootstrap)"] --> REST["Spring Boot REST API (/api/v1)"]
  REST --> SVC["Estimation & Validation Services"]
  SVC --> DB[("MySQL Database")]
```
