# Security Policy

## Supported Version
| Version | Status |
|---|---|
| `frontend` v1.0 (Demo Preview) | Active |

## Frontend Security Design
- **No hardcoded secrets:** API keys, SMTP passwords, and DB credentials must never be placed in `frontend/js/`.
- **No plain-text password storage:** `localStorage` and `sessionStorage` store only non-sensitive display metadata and demo infrastructure records.
- **XSS prevention:** Dynamic text rendered into tables, cards, and notifications is escaped via `CarbonStackUI.escapeHtml()`.
- **Backend readiness:** Real authentication, `BCrypt` password hashing, JWT/session validation, and CORS protection belong in the Java Spring Boot backend.

## Reporting a Vulnerability
Please report security issues privately through repository maintainers rather than posting sensitive details publicly.
