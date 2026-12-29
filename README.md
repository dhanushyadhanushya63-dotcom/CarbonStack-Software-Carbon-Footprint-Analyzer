# CarbonStack – Software Carbon Footprint Analyzer

CarbonStack is a software sustainability web platform designed to help teams record software infrastructure usage, estimate energy consumption (`kWh`), calculate carbon emissions (`kg CO₂e`), compare environmental impact across services and cloud regions, and export sustainability reports.

> **Current Phase:** Complete Frontend (HTML5, CSS3, JavaScript ES6, Bootstrap 5, Lucide Icons, Chart.js) running in **Demo / Preview Mode** with sample estimated data. REST API integration endpoints are prepared in `frontend/js/api.js` for a Java Spring Boot + MySQL backend.

## Project Structure

```text
CarbonStack – Software Carbon Footprint Analyzer/
├── frontend/
│   ├── index.html              # Animated sustainability landing page
│   ├── login.html              # Login + Email confirmation + Success popup
│   ├── register.html           # Registration + Password strength + Email confirmation
│   ├── dashboard.html          # Main sustainability analytics dashboard
│   ├── infrastructure.html     # Infrastructure usage CRUD records
│   ├── analytics.html          # Energy consumption breakdown & trends
│   ├── carbon-footprint.html   # Interactive CO₂e estimator & factors table
│   ├── comparison.html         # Service comparison & green region simulator
│   ├── reports.html            # Real client-side PDF / CSV / JSON exports
│   ├── profile.html            # Profile, preferences & backend config viewer
│   ├── css/
│   │   ├── styles.css
│   │   ├── animations.css
│   │   ├── auth.css
│   │   └── dashboard.css
│   ├── js/
│   │   ├── api.js
│   │   ├── auth.js
│   │   ├── validation.js
│   │   ├── main.js
│   │   ├── charts.js
│   │   ├── dashboard.js
│   │   └── reports.js
│   └── assets/
│       ├── icons/favicon.svg
│       └── images/
├── .gitignore
└── README.md
```

## Key Features
- **Landing Page (`index.html`)**: Sustainability-themed UI, glassmorphism, rotating globe & energy-flow SVG illustration, animated counters, 6 core feature cards, 4-step workflow, architecture overview, and responsive layout.
- **Authentication Flow**: `login.html` (Email + Password) → Email Ownership Confirmation Modal (*"Is this your email address?"*) → Animated **Login Successful!** popup → `dashboard.html`.
- **Interactive Dashboard & Modules**: KPIs, Chart.js energy and emissions charts, date-range filters, infrastructure usage CRUD (`localStorage` demo store), carbon footprint calculator, region migration simulator, notification dropdown, logout confirmation modal, and toasts.
- **Real Report Downloads**: Pure-JS client-side generation of valid **PDF 1.4**, **CSV**, and **JSON** exports labeled as demo estimates.
- **Security Note**: No API keys, hardcoded credentials, or plain-text passwords are stored in the frontend.

## How to Run Locally
1. Open the project folder in **VS Code**.
2. Right-click `frontend/index.html` and choose **Open with Live Server**.

## Disclaimer
All energy (`kWh`) and carbon emission (`kg CO₂e`) figures shown in Preview Mode are **modeled estimates** using sample infrastructure data and illustrative regional grid factors — not direct meter readings or certified carbon-accounting certificates.
