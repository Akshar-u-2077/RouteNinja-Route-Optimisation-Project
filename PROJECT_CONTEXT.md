# RouteNinja — PROJECT CONTEXT

## Project Purpose & Initial-Release Scope
RouteNinja — Smart and Explainable Route Optimization System (B.Tech CSE Minor Project, Bangalore Institute of Technology).

**Implemented initial-release scope:**
- Single vehicle, closed TSP route with 1 fixed depot (start & end), 2–50 total locations
- Real Nominatim geocoding and OSRM road-network distance/duration matrices + GeoJSON road geometry
- Nearest Neighbor (NN) and NN + 2-Opt local search (safe for asymmetric real-world road matrices)
- Interactive Leaflet + OpenStreetMap map with numbered stop markers, depot marker, and road polyline
- Rule-based explanations, algorithm alternatives, human-vs-algorithm comparison
- User-triggered what-if simulation (re-fetches fresh matrix & re-solves while preserving baseline)
- User-supplied vehicle efficiency & INR operating-cost analysis
- JWT authentication, bcrypt hashing, profile, preferences, vehicle CRUD, saved routes, route history, and strict per-user isolation

**Explicitly out of scope:** multi-vehicle VRP, OR-Tools, time windows, vehicle capacity, route risk, CO₂ emissions, live traffic, real-time tracking.

## Stack & Services (No Docker Required)
| Service | Port | Tech | Owner |
|---|---|---|---|
| Frontend | `5173` | React 18, Vite, React Router, Axios, Leaflet | All modules |
| API Gateway (M4) | `3000` | Node.js 24, Express, JWT, bcrypt, Knex/pg | Akshara U |
| Geospatial (M1) | `8001` | Python 3.14, FastAPI, httpx, Nominatim, OSRM | Adithya Amaresha |
| Optimization (M2) | `8002` | Python 3.14, FastAPI, NN + 2-Opt | Balaji M |
| Intelligence (M3) | `8003` | Python 3.14, FastAPI, httpx | Bhaskar S |
| Database | `5432` | Local PostgreSQL 18 (`routeninja` DB, 4 schemas) | Shared |

## Run Commands (Windows PowerShell)
- Start all services: `.\scripts\start-all.ps1`
- Stop all services: `.\scripts\stop-all.ps1`
- Run Python unit tests: `python -m pytest backend/tests/test_python_services.py -v`
- Build frontend: `cd frontend; npm run build`
- Run Playwright E2E + screenshots: `cd frontend; node tests/e2e_capture.mjs`

## Current Status
- **Implemented & Verified:** All 4 backend modules, Express gateway, PostgreSQL migrations, React + Leaflet frontend, scripts, pytest suite (`7/7`), live API integration suite (`12/12`), Playwright E2E (`0` console errors), and 10 genuine screenshots in `docs/screenshots/`.
- **Known Limitations:** Real Nominatim/OSRM require internet access and polite User-Agent (`NOMINATIM_USER_AGENT`). Static OSRM distances do not model live traffic.
- **Exact Next Action:** Review documentation/screenshots for final project presentation and commit current working tree to Git if desired.

*Last updated: 2026-12-22*
