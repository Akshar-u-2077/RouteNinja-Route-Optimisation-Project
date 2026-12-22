# RouteNinja — Smart and Explainable Route Optimization System

**B.Tech CSE Minor Project | Bangalore Institute of Technology**

## Project Overview

RouteNinja is a full-stack route optimization application that combines geocoding, road-network distance optimization, and interactive map visualization. The system supports:

- **Single vehicle**, closed TSP route with **one fixed depot** (start and end)
- **2–50 total locations** including depot
- **Nearest Neighbor (NN)** and **Nearest Neighbor + 2-Opt (NN + 2-Opt)** algorithms
- **Nominatim geocoding** and **OSRM road-distance matrices**
- **Interactive Leaflet map** with road geometry
- **Route explanations**, alternatives, human-versus-algorithm comparison
- **What-if simulations** (add/remove/depot changes)
- **Vehicle fuel/INR cost analysis**
- **User authentication**, profile, vehicle management, saved routes, and route history

## Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | React.js, HTML5, CSS3, React Router, Axios, Leaflet.js |
| **Gateway** | Node.js, Express.js, JWT auth, bcrypt, Zod validation |
| **Services** | Python, FastAPI, NumPy, Pandas, httpx |
| **Database** | PostgreSQL 18, four schemas (workspace, geospatial, optimization, intelligence) |
| **External** | Nominatim geocoding, OSRM routing |

## Architecture

```text
Browser
  |
  v
React Frontend (Vite, React Router, Axios, Leaflet)
  |
  v
Node.js / Express API Gateway (JWT, workspace orchestration)
  |                  |                    v
  v                  v                    v
Geospatial API     Optimization API   Intelligence API
FastAPI              FastAPI              FastAPI
Nominatim + OSRM     NN + 2-Opt           Explanations, alternatives,
                                             comparison, simulation,
                                                       vehicle cost analysis
  \__________________|____________________/
                     |
              Shared PostgreSQL
       workspace | geospatial | optimization | intelligence
```

## Module Ownership

| Member | Module | Ownership |
|---|---|---|
| Adithya Amaresha | Module 1 | Geospatial service |
| Balaji M | Module 2 | Optimization service |
| Bhaskar S | Module 3 | Intelligence service |
| Akshara U | Module 4 | Workspace, authentication and gateway |

## Prerequisites

- Windows PowerShell or Git Bash
- Node.js v20+ (installed: v24.20.0)
- Python 3.10+ (installed: Python 3.14.10)
- PostgreSQL 18 (running locally, PID available)
- npm v10+ (installed with Node.js)

## Quick Start

### 1. Environment Setup

```powershell
# 1. Install Python dependencies
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt

# 2. Configure environment
cp .env.example .env
# Edit .env with your settings (JWT secret, service URLs, etc.)

# 3. Start PostgreSQL (if not running)
pg_ctl start -D "C:/Program Files/PostgreSQL/18/data"

# 4. Run database migrations
cd backend
npx knex migrate:latest --knexfile knexfile.js

# 5. Start the gateway
npm run dev

# 6. Start FastAPI services (in separate terminals)
cd backend/services/geospatial
uvicorn app:app --host 0.0.0.0 --port 8001

cd backend/services/optimization
uvicorn app:app --host 0.0.0.0 --port 8002

cd backend/services/intelligence
uvicorn app:app --host 0.0.0.0 --port 8003

# 7. Start the frontend
cd frontend
npm run dev
```

### 2. Service URLs (configure in `.env`)

- **Gateway**: `http://localhost:3000`
- **Geospatial service**: `http://localhost:8001`
- **Optimization service**: `http://localhost:8002`
- **Intelligence service**: `http://localhost:8003`

### 3. Frontend

Open `http://localhost:5173` in your browser.

## Available Scripts

| Script | Location | Description |
|---|---|---|
| `start-all.ps1` | Root | Start all services |
| `stop-all.ps1` | Root | Stop all services |
| `check-environment.ps1` | Root | Check prerequisites |
| `dev` | `backend/` | Start Express gateway in development mode |
| `start` | `backend/` | Start Express gateway |
| `test` | `backend/` | Run backend tests |
| `dev` | `frontend/` | Start Vite dev server |
| `build` | `frontend/` | Build frontend for production |
| `test` | `frontend/` | Run frontend tests |

## Development Phases

- **Phase 0** — Discovery and design (complete)
- **Phase 1** — Foundation (monorepo, Git, React, gateway skeletons, PostgreSQL, env config) — **In progress**
- **Phase 2** — Authentication and workspace (registration, login, JWT, protected routes, profile, vehicle CRUD)
- **Phase 3** — Geospatial vertical slice (geocoding, location sets, OSRM matrices, road geometry)
- **Phase 4** — Optimization vertical slice (NN, 2-Opt, depot-fixed closed tours, metrics)
- **Phase 5** — Intelligence (explanations, alternatives, comparisons, simulations, vehicle analysis)
- **Phase 6** — Full integration and UX (gateway orchestration, route selection, saved routes, dashboard)
- **Phase 7** — End-to-end QA and release (all tests, clean install, release documentation)

## Screenshots

Visit `docs/screenshots/` for genuine application screenshots with captions.

## Implemented vs Planned Feature Table

| Feature | Status |
|---|---|
| User registration & login | TODO |
| Protected routes & JWT | TODO |
| Profile management | TODO |
| Vehicle CRUD | TODO |
| Address entry & Nominatim geocoding | TODO |
| OSRM distance/duration matrices | TODO |
| Nearest Neighbor optimization | TODO |
| NN + 2-Opt optimization | TODO |
| Leaflet map with route geometry | TODO |
| Route explanations | TODO |
| Route alternatives | TODO |
| What-if simulations | TODO |
| Vehicle fuel/cost analysis | TODO |
| Saved routes and history | TODO |

## Troubleshooting

- If PostgreSQL is not running: `pg_ctl start -D "C:/Program Files/PostgreSQL/18/data"`
- If knex migrations fail: ensure all four schemas exist before running
- If CORS errors occur: check `CORS_ORIGIN` in `.env` matches `http://localhost:5173`
- If OSRM/Nominatim timeouts: check network connectivity, these are external services

## License

Internal academic project — Bangalore Institute of Technology.