# Changelog — RouteNinja

## [1.0.0] — 2026-12-22
### Fixed & Rebuilt
- **Database**: Applied additive migration `20240105000000_add_route_metadata.js` across `workspace`, `geospatial`, `optimization`, and `intelligence` schemas; synced `workspace.knex_migrations`; fixed `backend/knexfile.js` to load `.env`.
- **Module 1 (Geospatial)**: Removed shadowing `app.py` stub so `app.main:app` loads cleanly; fixed `GeospatialError` handler registration; fixed Nominatim `403` User-Agent; fixed OSRM duration conversion (seconds → minutes); allowed asymmetric real-world road matrices.
- **Module 2 (Optimization)**: Rewrote `backend/services/optimization/app.py` to fix invalid `Optional` import, broken 2-Opt edge comparison & cost assignment, overwritten `idx_map`, unclosed NN route, and hardcoded timestamps; added strict validation, real UTC timestamps, `GET /runs/{run_id}`, `/health`, and PostgreSQL persistence.
- **Module 3 (Intelligence)**: Rebuilt `backend/services/intelligence/app.py` with grounded rule-based explanations, Optimization-backed alternatives, matrix-based human comparison, what-if simulation (re-calling M1 + M2), user-supplied vehicle INR cost analysis, and `GET /routes/{selected_route_id}`.
- **Module 4 (Gateway)**: Consolidated `backend/src/index.js` (ESM); fixed `password_hash` mismatch in `auth.js`; implemented full `/api/v1/workspace/*` (dashboard, vehicles, routes, selection callback, history, preferences) and `/api/v1/users/profile` backed by PostgreSQL; wired clean proxy routes with timeouts and error forwarding.
- **Frontend**: Added `index.html`, `vite.config.js`, cohesive logistics SaaS design system (`main.css`), `AuthContext`, `RouteContext`, reusable `RouteMap` (Leaflet + OpenStreetMap + OSRM GeoJSON polyline), `Layout` shell, and fully functional pages.
- **Scripts & Tests**: Added `scripts/stop-all.ps1`, updated `scripts/start-all.ps1`, added `backend/tests/test_python_services.py` (`7/7` passed), live 12-step integration verification (`12/12` passed), Playwright E2E capture (`0` console errors), and 10 genuine screenshots under `docs/screenshots/`.
- **Docs**: Updated `PROJECT_CONTEXT.md`, `PROJECT_PLAN.md`, `docs/TEST_RESULTS.md`, and `CHANGELOG.md`.

## [0.1.1] — 2026-12-21
### Added
- Initial monorepo skeletons for frontend, Express gateway, and three FastAPI services.

## [0.1.0] — 2026-12-21
### Added
- Project structure, continuity files, and documentation baseline.
