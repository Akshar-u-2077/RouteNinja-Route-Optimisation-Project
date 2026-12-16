# RouteNinja — Module 3 Integration Handoff

**Module Owner:** Bhaskar
**Module:** Route Intelligence & Decision Support
**Service:** Python + FastAPI
**Current local URL:** `http://127.0.0.1:8000`
**Swagger:** `http://127.0.0.1:8000/docs`

## 1. Implementation Status

Module 3 has implemented all five planned features:

1. Route Explanation
2. Route Alternatives
3. Human vs Algorithm Comparison
4. Vehicle and Eco Analysis
5. What-If Simulator

Persistence is implemented for alternatives, comparisons and simulations. PostgreSQL connectivity and the `intelligence` schema are configured.

The full automated test suite currently reports **79 passed, 0 failed**.

## 2. Module 3 API Endpoints

| Feature | Endpoint |
|---|---|
| Route explanation | `POST /explanations/` |
| Route alternatives | `POST /alternatives/` |
| Save alternatives | `POST /alternatives/save` |
| Alternatives history | `GET /alternatives/history` |
| Delete alternative | `DELETE /alternatives/{record_id}` |
| Human vs algorithm comparison | `POST /comparisons/` |
| Save comparison | `POST /comparisons/save` |
| Comparison history | `GET /comparisons/history` |
| Delete comparison | `DELETE /comparisons/{record_id}` |
| Vehicle analysis | `POST /vehicle-analysis/` |
| Prepare simulation | `POST /simulator/` |
| Compare simulation | `POST /simulator/compare` |
| Save simulation | `POST /simulator/save` |
| Simulation history | `GET /simulator/history` |
| Delete simulation | `DELETE /simulator/{record_id}` |

Refer to the Module 3 Swagger documentation for the exact request and response schemas.

## 3. Integration Dependencies

**Module 1 — Adithya**

Module 3 requires road-network distance and duration matrices when evaluating manually modified routes and recalculating what-if scenarios.

Known Module 1 endpoint:
`POST /matrix/`

**Module 2 — Balaji**

Module 3 requires optimization results and candidate route metrics.

Known Module 2 endpoint:
`POST /api/optimization/solve`

Module 3 consumes optimization results; it does not implement Nearest Neighbor, 2-Opt or other optimization algorithms.

**Module 4 — Akshara**

Module 3 requires:
- Trusted authenticated user context.
- Vehicle information for vehicle analysis.
- Frontend integration.
- Route-selection handoff and workspace persistence.

Module 4 verifies JWTs and forwards `X-User-Id` and `X-Internal-Service-Credential` to Module 3.

## 4. Authentication Headers

Protected Module 3 persistence endpoints require:

- `X-User-Id`
- `X-Internal-Service-Credential`

The gateway must verify the frontend JWT and overwrite these internal headers with trusted values. The actual shared secret must be configured independently in the gateway and Module 3 environment files. Do not share the secret in GitHub or project documentation.

## 5. Database Ownership

Module 3 owns the PostgreSQL `intelligence` schema:

- `intelligence.route_alternatives`
- `intelligence.route_comparisons`
- `intelligence.simulation_runs`

Module 3 does not own the `workspace`, `geospatial` or `optimization` schemas.

## 6. Current Integration Status

**Implemented and tested independently:**
- Module 3 APIs and business logic.
- Database persistence services.
- Authentication dependency.
- Automated tests.

**Pending:**
- Live Module 1 matrix integration.
- Live Module 2 optimization integration.
- Module 4 gateway connection.
- Frontend connection.
- Complete end-to-end testing.

The known service URLs and endpoints are current development contracts. LAN or deployment URLs will be required when services run on different computers.

## 7. Integration Principle

Each module retains ownership of its own business logic and database schema. Integration should happen through agreed REST/JSON contracts without duplicating existing functionality.
