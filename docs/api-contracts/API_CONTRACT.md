# RouteNinja — Master API Integration Contract

**Project:** RouteNinja — Smart and Explainable Route Optimization System  
**Architecture:** React frontend → Express gateway → FastAPI services  
**API version:** v1  
**Database:** Shared PostgreSQL with `geospatial`, `optimization`, `intelligence`, and `workspace` schemas

## Contract status

- **AGREED:** Established in the Module 2↔4 and Module 3↔4 integration agreements.
- **STANDARDIZED:** Common project conventions adopted by the team.
- **PROPOSED:** Documented for implementation, but not evidence that the endpoint exists in the current checkout.

Implemented status is recorded separately from contract status. A documented endpoint must not be described as live until it is tested against the owning service.

## Ownership and boundaries

| Module | Owner | Service | Schema | Owns |
|---|---|---|---|---|
| M1 | Adithya | Geospatial FastAPI | `geospatial` | geocoding, validation, coordinates, location sets, OSRM matrices |
| M2 | Balaji | Optimization FastAPI | `optimization` | optimization runs, route sequence, metrics, optimization history |
| M3 | Bhaskar | Intelligence FastAPI | `intelligence` | explanations, alternatives, comparisons, vehicle analysis, simulations |
| M4 | Akshar | Express gateway and workspace | `workspace` | authentication, user workspace, orchestration, saved routes, user-facing history |

The React frontend communicates only with Express. Express is the only component that calls the specialized services.

## Common conventions

- REST/JSON over HTTP.
- Gateway prefix: `/api/v1`.
- JSON at canonical integration boundaries uses `snake_case`.
- Internal Module 4 JavaScript may use `camelCase` through the canonical case adapter.
- UUID identifiers.
- Decimal-degree coordinates.
- Distance in kilometres.
- Duration in minutes.
- Fuel in litres.
- Currency in INR.
- Timestamps in ISO 8601 UTC.
- Matrix `location_ids` ordering is the authoritative row and column ordering.
- Unavailable road links are `null`; they are not zero.

## Authentication and trusted context

User-facing protected routes require a verified JWT. Module 4 derives the user identity from the JWT and never trusts a browser-supplied `user_id`.

Service-to-service authentication and trusted user-context transport are prerequisites for live M1–M3 calls. This repository currently does not contain an established credential/header mechanism. Service clients must fail closed when required configuration is absent and must never expose credentials to React.

Canonical errors use:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable message"
  }
}
```

Legacy Module 4 routes retain their existing response format for backward compatibility.

## Module 1 — Geospatial service

**Status:** PROPOSED gateway contract; live service implementation/configuration is not present in this checkout.

The owning service is responsible for geocoding, validation, coordinates, location sets, Nominatim and OSRM.

| Method | Service path | Purpose |
|---|---|---|
| POST | `/api/v1/geospatial/locations` | Submit and geocode locations |
| GET | `/api/v1/geospatial/locations/{location_id}` | Retrieve a location |
| POST | `/api/v1/geospatial/location-sets` | Create a location set |
| GET | `/api/v1/geospatial/location-sets/{location_set_id}` | Retrieve a location set |
| POST | `/api/v1/geospatial/matrices` | Generate road matrices |
| GET | `/api/v1/geospatial/matrices/{matrix_id}` | Retrieve matrices |

Example location submission:

```json
{
  "locations": [
    { "name": "Depot", "address": "Bengaluru" }
  ]
}
```

A location response provides `location_set_id`, location UUIDs, names, addresses, decimal coordinates, and `validation_status`.

A matrix response provides `matrix_id`, `location_set_id`, ordered `location_ids`, `distance_unit`, `duration_unit`, `distance_matrix`, `duration_matrix`, and `status`. Matrix dimensions and ordering must be validated by the gateway before forwarding to M2.

## Module 2 — Optimization service

**Status:** Run retrieval path is AGREED by the existing M2↔M4 agreement. Solve request and response are STANDARDIZED for the initial scope. The service is not present in this checkout.

Initial scope: one vehicle, closed TSP, fixed depot, 2–50 locations including the depot, `nearest_neighbor`, `nearest_neighbor_2opt`, and distance objective.

The established internal service retrieval path is preserved:

```text
GET /api/optimization/runs/{run_id}
```

A gateway route may map to it later; the gateway must not silently change the owning service path.

Proposed solve request:

```text
POST /api/v1/optimization/solve
```

```json
{
  "location_set_id": "uuid",
  "matrix_id": "uuid",
  "location_ids": ["uuid-1", "uuid-2"],
  "distance_matrix": [[0, 4.2], [4.2, 0]],
  "duration_matrix": [[0, 12], [12, 0]],
  "depot_id": "uuid-1",
  "algorithm": "nearest_neighbor_2opt",
  "objective": "distance",
  "route_type": "closed"
}
```

A successful result contains `run_id`, `status`, `algorithm`, `objective`, `route_type`, `location_set_id`, `matrix_id`, a complete closed `route`, metrics, `algorithm_results`, `created_at`, and `completed_at`. Module 4 stores references and snapshots; it never calculates, reconstructs, or changes the route or metrics.

## Module 3 — Intelligence service

**Status:** Selection and complete-route retrieval are AGREED by the existing M3↔M4 agreement. Feature endpoints are PROPOSED until the owning service implementation is verified.

| Method | Service path | Purpose |
|---|---|---|
| POST | `/api/v1/intelligence/explanations` | Route explanation |
| POST | `/api/v1/intelligence/alternatives` | Route alternatives |
| POST | `/api/v1/intelligence/comparisons` | Human vs algorithm |
| POST | `/api/v1/intelligence/simulations` | Explicit what-if simulation |
| GET | `/api/v1/intelligence/simulations/{simulation_id}` | Retrieve simulation |
| POST | `/api/v1/intelligence/vehicle-analysis` | Fuel/cost analysis |
| GET | `/api/v1/intelligence/routes/{selected_route_id}` | Retrieve complete selected route |

Standard intelligence input includes `run_id`, `location_set_id`, `route`, and available metrics. Module 3 owns intelligence and simulation records; Module 4 stores references and user-facing snapshots only.

The complete selected-route response is:

```json
{
  "selected_route_id": "uuid",
  "source_type": "alternative",
  "optimization_run_id": "uuid",
  "route": ["uuid-1", "uuid-2", "uuid-1"],
  "metrics": {
    "total_distance_km": 16.2,
    "total_duration_min": 42.5
  },
  "created_at": "2026-12-04T10:00:00Z"
}
```

## Module 3 → Module 4 route selection

**Status:** AGREED.

```text
POST /api/v1/workspace/routes/selection
```

```json
{
  "selected_route_id": "uuid",
  "source_module": "intelligence",
  "source_type": "alternative",
  "simulation_id": null,
  "save_requested": true
}
```

For a simulation, `source_type` is `simulation` and `simulation_id` is a UUID. The body never contains `user_id`. Module 4 authenticates the caller, retrieves the complete route from M3 only when saving is requested, stores the selected route and references, and leaves simulation history with M3. A saved selection returns `201`; a selection with `save_requested: false` returns `200` without creating a saved route.

## Module 4 — Workspace gateway

The following canonical routes are implemented in the current gateway commit unless marked deferred. Legacy aliases remain available for existing React clients.

| Method | Canonical gateway path | Status |
|---|---|---|
| POST | `/api/v1/auth/register` | implemented |
| POST | `/api/v1/auth/login` | implemented |
| GET | `/api/v1/auth/me` | implemented |
| POST | `/api/v1/auth/logout` | deferred |
| GET | `/api/v1/users/profile` | implemented |
| PUT | `/api/v1/users/profile` | implemented |
| GET | `/api/v1/workspace/dashboard` | implemented |
| GET/POST | `/api/v1/workspace/vehicles` | implemented |
| GET | `/api/v1/workspace/vehicles/{vehicle_id}` | deferred |
| PUT/DELETE | `/api/v1/workspace/vehicles/{vehicle_id}` | implemented |
| GET/POST | `/api/v1/workspace/routes` | implemented |
| GET/DELETE | `/api/v1/workspace/routes/{route_id}` | implemented |
| PUT | `/api/v1/workspace/routes/{route_id}` | deferred |
| GET | `/api/v1/workspace/history` | implemented |
| GET | `/api/v1/workspace/history/{history_id}` | implemented |
| POST | `/api/v1/workspace/history` | deferred |
| GET | `/api/v1/workspace/preferences` | implemented |
| PUT | `/api/v1/workspace/preferences` | implemented |
| POST | `/api/v1/workspace/routes/selection` | deferred to Phase 7 |

The current database columns remain unchanged. Canonical adapters translate fields such as `vehicle_id` ↔ internal `vehicleId` and `optimization_run_id` ↔ internal `module2RunId` where those fields are used.

## Service-client configuration prerequisites

The following names are reserved for server-side configuration only. Values must be supplied by deployment/integration configuration and must never be committed:

- `GEOSPATIAL_SERVICE_URL`
- `OPTIMIZATION_SERVICE_URL`
- `INTELLIGENCE_SERVICE_URL`
- `ROUTENINJA_INTERNAL_SERVICE_CREDENTIAL`
- `GEOSPATIAL_SERVICE_TIMEOUT_MS`
- `OPTIMIZATION_SERVICE_TIMEOUT_MS`
- `INTELLIGENCE_SERVICE_TIMEOUT_MS`

The repository currently has no verified live values or established internal authentication header. Clients must report configuration/service errors rather than fabricate success.

## Contract change management

When a shared contract changes, update this document first, identify affected modules, preserve compatibility where possible, and update adapters and tests. Implemented, mocked, and live-tested behavior must be reported separately.
