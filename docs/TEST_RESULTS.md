# RouteNinja — Test Results

**Date:** 2026-12-22
**Environment:** Windows 11, PowerShell 5.1, Node.js v24.20.0, Python 3.14.10, PostgreSQL 18.6 (local, no Docker)
**External Services:** Live Nominatim (`https://nominatim.openstreetmap.org`) and Live OSRM (`http://router.project-osrm.org`) — **no mocks used in integration or E2E runs**.

## 1. Python Microservice Unit Tests (`pytest`)

- **Command:** `python -m pytest backend/tests/test_python_services.py -v`
- **Result:** **7 passed, 0 failed** (2.60s)
- **Covered:**
  - Optimization `/health`
  - Nearest Neighbor closed-tour invariants (starts/ends at depot, visits all stops once)
  - 2-Opt monotonic non-increasing distance vs NN
  - Maximum supported size (50 locations)
  - Rejection of invalid inputs (too few locations, duplicate IDs, missing depot, matrix dimension mismatch)
  - Intelligence rule-based explanations & human comparison
  - Vehicle fuel/INR cost analysis & zero-efficiency rejection

## 2. Live Geospatial Smoke Test (Real Nominatim + OSRM)

- Geocoded 3 Bengaluru stops (`MG Road`, `Indiranagar`, `Koramangala`) → HTTP `200`
- Resolved real asymmetric road matrix (`distance_unit: km`, `duration_unit: minutes`) → HTTP `200`
  - Fixed two real defects found during testing:
    1. Updated `NOMINATIM_USER_AGENT` contact address (`example.edu` was blocked with 403 by Nominatim)
    2. Fixed OSRM duration conversion (seconds → minutes) and allowed asymmetric real-world driving matrices
- Fetched real GeoJSON road geometry → HTTP `200` (`729` polyline coordinates)

## 3. Live End-to-End API Integration Test (All 5 Services + PostgreSQL)

- **Result:** **12/12 checks passed**
  1. `GET /health` → `ok`, PostgreSQL `connected`, `geospatial: ok`, `optimization: ok`, `intelligence: ok`
  2. Registration, duplicate email rejection (`409`), unauthenticated rejection (`401`)
  3. Vehicle CRUD + cross-user isolation (`404`)
  4. Real Nominatim geocoding (4 Bengaluru stops)
  5. Real OSRM 4×4 distance & duration matrix
  6. Optimization NN (`27.973 km`) & NN + 2-Opt (`27.973 km`)
  7. Real OSRM GeoJSON route geometry (`894` points)
  8. Rule-based explanation grounded in actual metrics
  9. Alternatives generation + Module 3 → Module 4 route selection callback + cross-user isolation (`404`)
  10. Human vs algorithm comparison (algorithm saved `10.64 km / 27.56%` and `11.8 min`)
  11. Vehicle fuel/INR cost analysis (`1.998 litres | ₹183.82`)
  12. Dashboard counts (`1 route, 1 vehicle`) + cleanup of test users

## 4. Production Frontend Build

- **Command:** `npm run build` (in `frontend/`)
- **Result:** Passed (`vite build` in 2.35s, 0 errors)

## 5. Browser E2E & Genuine Screenshots (Playwright + Chromium)

- **Command:** `node tests/e2e_capture.mjs` (in `frontend/`)
- **Result:** **PASS** (`E2E_FLOW_COMPLETE`, `CONSOLE_ERRORS: 0`)
- **Screenshots saved under `docs/screenshots/`:**
  - `01-login.png` — Split hero login/registration screen
  - `02-dashboard.png` — Authenticated workspace dashboard
  - `03-planner-before.png` — Route Planner before geocoding
  - `04-planner-optimized-map.png` — Optimized Bengaluru route on real Leaflet/OSM map with 894-pt OSRM road polyline
  - `05-metrics.png` — Optimization metrics and NN vs NN+2-Opt comparison table
  - `06-explanations.png` — Rule-based route explanation and scope limitations
  - `07-alternatives.png` — Algorithm alternatives with select & save action
  - `08-comparison.png` — Human vs algorithm comparison
  - `09-vehicles-cost.png` — Vehicle management and INR fuel cost breakdown
  - `10-saved-routes-history.png` — Persisted saved routes and route history
