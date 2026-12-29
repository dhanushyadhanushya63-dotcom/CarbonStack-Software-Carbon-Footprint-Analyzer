# Contributing to CarbonStack

Thank you for contributing to **CarbonStack – Software Carbon Footprint Analyzer**!

## Branching & Pull Request Workflow
1. Create a descriptive branch from `main`:
   - `feat/<short-name>` for new features
   - `fix/<short-name>` for bug fixes
   - `docs/<short-name>` for documentation updates
   - `ci/<short-name>` for workflow/automation updates
   - `test/<short-name>` for tests
2. Keep changes focused, clean, and framework-free (HTML5, CSS3, ES6 JS, Bootstrap 5, Lucide, Chart.js).
3. Verify local changes before opening a PR:
   - Check JavaScript syntax: `node --check frontend/js/<file>.js`
   - Test affected pages in VS Code Live Server on desktop & mobile widths.
   - Ensure no secrets, API keys, or plain-text passwords are committed.
4. Open a Pull Request targeting `main` and fill out the PR template.

## Coding Conventions
- Use 2-space indentation and UTF-8 encoding.
- Reuse shared CSS tokens (`--cs-navy`, `--cs-emerald`, `--cs-cyan`, etc.) from `frontend/css/styles.css`.
- Reuse `CarbonStackUI` and `CarbonStackCharts` helpers instead of duplicating UI logic.
