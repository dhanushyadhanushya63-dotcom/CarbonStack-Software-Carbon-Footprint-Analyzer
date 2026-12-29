# CarbonStack User Guide

## Getting Started
1. Open `frontend/index.html` using VS Code Live Server (or visit the deployed GitHub Pages URL).
2. Click **Get Started** to open `register.html` or **Login** to open `login.html`.

## Authentication Flow
- **Login (`login.html`)**: Enter email and password, verify your email address in the **"Is this your email address?"** confirmation modal, view the animated **Login Successful!** popup, and click **Continue to Dashboard**.
- **Register (`register.html`)**: Complete the form with live password strength feedback and confirm your email address before submitting.

## Workspace Pages
- **Dashboard (`dashboard.html`)**: Overview KPIs, date filters (`7D`, `30D`, `90D`, `All`), Energy Usage Trend & Carbon Emission Trend charts, summary table, and recent activity.
- **Infrastructure Monitoring (`infrastructure.html`)**: Add, edit, delete, search, and filter service records with live kWh & CO₂e preview inside the modal.
- **Energy Analytics (`analytics.html`)**: Inspect CPU/Memory/Storage/Network energy breakdown, top-consuming services, and efficiency trend.
- **Carbon Footprint Estimator (`carbon-footprint.html`)**: Tune CPU%, RAM, storage, runtime, network, PUE, and cloud region to compute emissions and relatable equivalents.
- **Impact Comparison (`comparison.html`)**: Compare any two services side-by-side and simulate moving a workload to a greener cloud region.
- **Reports (`reports.html`)**: Filter and download real client-side **PDF**, **CSV**, and **JSON** exports labeled as demo estimates.
- **Profile (`profile.html`)**: Manage user preferences, defaults, notifications, or reset local demo records.
