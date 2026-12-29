# Changelog

All notable changes to **CarbonStack – Software Carbon Footprint Analyzer** are documented here.

## [1.0.0] – 2026-12-29
### Added
- Complete responsive frontend in `frontend/` using HTML5, CSS3, ES6 JavaScript, Bootstrap 5, Lucide Icons, and Chart.js.
- Landing page (`index.html`) with rotating globe & energy-flow SVG illustration, animated counters, feature cards, 4-step workflow, architecture overview, and footer.
- Authentication pages (`login.html`, `register.html`) with Email Ownership Confirmation modal, live password strength indicator, and animated **Login Successful!** popup.
- Workspace pages: `dashboard.html`, `infrastructure.html` (CRUD), `analytics.html`, `carbon-footprint.html` (estimator), `comparison.html` (region simulator), `reports.html`, and `profile.html`.
- Pure-JS client-side **PDF 1.4**, **CSV**, and **JSON** report generation.
- Backend integration layer (`frontend/js/api.js`) prepared for Java Spring Boot + MySQL.

### Changed
- Removed stationary hero chip floating motion and fixed SVG node transform positioning to prevent visual overlap.
- Simplified login flow by removing the simulated OTP step (`login.html` → Email Confirmation → Success Popup → `dashboard.html`).
