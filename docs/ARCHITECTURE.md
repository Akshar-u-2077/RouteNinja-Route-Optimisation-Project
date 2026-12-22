# RouteNinja — Architecture Document

## System Overview
RouteNinja is a Smart and Explainable Route Optimization System built as a modular monorepo. It comprises:
1. **React Frontend**: Single-page application using Leaflet.js for map visualization and Axios for API communication.
2. **Node.js / Express Gateway**: API gateway handling JWT authentication, request validation, workspace orchestration, and proxying to microservices.
3. **Python / FastAPI Microservices**:
   - **Geospatial Service (Port 8001)**: Nominatim geocoding, OSRM routing/matrix calculation, and spatial validation.
   - **Optimization Service (Port 8002)**: Nearest Neighbor (NN) and NN + 2-Opt TSP optimization algorithms.
   - **Intelligence Service (Port 8003)**: Rule-based explanations, alternatives generation, human vs algorithm comparison, what-if simulations, and vehicle fuel/INR cost analysis.
4. **PostgreSQL Database**: Single instance with 4 schemas (`workspace`, `geospatial`, `optimization`, `intelligence`).

## Data Flow
```text
Browser (React + Leaflet)
  │ (HTTPS / JSON)
  ▼
Express Gateway (Port 3000) [JWT Auth, RBAC, Workspace Orchestration]
  ├─────────────────────────┬─────────────────────────┐
  ▼                         ▼                         ▼
Geospatial API (8001)     Optimization API (8002)   Intelligence API (8003)
(Nominatim + OSRM)        (NN + 2-Opt)              (Explanations, Cost)
  │                         │                         │
  └─────────────────────────┴─────────────────────────┘
                            │
                            ▼
                    PostgreSQL Database
          (workspace | geospatial | optimization | intelligence)
```

## Security & Reliability
- JWT authentication with expiry; passwords hashed with bcrypt.
- Request validation using Zod (Node) and Pydantic (Python).
- Rate limiting and CORS restrictions on the gateway.
- Timeout and error handling on external Nominatim/OSRM calls.
