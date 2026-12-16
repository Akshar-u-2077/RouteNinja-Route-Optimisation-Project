# Module 3 — Route Intelligence & Decision Support

## 1. Module Overview

Module 3 is responsible for Route Intelligence and Decision Support in RouteNinja, a Smart and Explainable Route Optimization System.

It evaluates route information, generates rule-based explanations, compares route alternatives, analyses vehicle operating costs and supports what-if route simulations.

Module 3 consumes geographical and route optimization data from Modules 1 and 2. It does not duplicate their geospatial processing or optimization algorithms.

## 2. Responsibilities

The module provides five main features:

1. Route Explanation
2. Route Alternatives
3. Human vs Algorithm Comparison
4. Vehicle and Eco Analysis
5. What-If Simulator

Module 3 also manages its own intelligence-related database records, including saved alternatives, comparisons and simulation history.

## 3. Technology Stack

| Component | Technology |
|---|---|
| Backend framework | Python, FastAPI |
| Data validation | Pydantic |
| Database | PostgreSQL |
| Database connectivity | SQLAlchemy, psycopg2 |
| Testing | Pytest, FastAPI TestClient |
| API documentation | Swagger / OpenAPI |
| External integration | REST APIs |

## 4. Project Structure

```text
backend/
└── intelligence-service/
    ├── app/
    │   ├── api/
    │   │   ├── health.py
    │   │   ├── explanations.py
    │   │   ├── alternatives.py
    │   │   ├── comparisons.py
    │   │   ├── vehicle_analysis.py
    │   │   └── simulator.py
    │   ├── services/
    │   │   ├── alternatives_service.py
    │   │   ├── comparisons_service.py
    │   │   ├── simulator_service.py
    │   │   └── energy_price_service.py
    │   ├── config.py
    │   ├── database.py
    │   ├── auth.py
    │   └── main.py
    ├── tests/
    └── requirements.txt

database/
└── migrations/
    └── intelligence/
        └── 001_create_intelligence_tables.sql
```

## 5. Feature Implementation

### 5.1 Route Explanation

The Route Explanation feature generates rule-based explanations for a recommended route.

It accepts a route sequence, total distance and total duration. Optional baseline metrics can be supplied to calculate improvements.

The response explains route measurements and available improvements. When baseline values are unavailable or zero, dependent percentage calculations are marked unavailable rather than fabricated.

The feature is currently temporary and does not save explanation results.

### 5.2 Route Alternatives

The Route Alternatives feature evaluates candidate routes supplied by the optimization module.

It supports four user preferences:

- Shortest distance
- Fastest time
- Cheapest operating cost
- Balanced selection

The balanced preference uses normalized distance, duration and operating cost with equal importance.

Duplicate route sequences are removed, and unavailable or invalid candidate information is handled through validation.

The feature ranks only the candidates supplied to it. It does not independently generate optimization algorithms or guarantee a globally optimal route for every preference.

Alternative analysis records can be saved, retrieved and deleted by their associated authenticated users.

### 5.3 Human vs Algorithm Comparison

This feature compares a manually arranged route with an optimized route.

The comparison supports:

- Total distance
- Travel duration
- Energy consumption
- Estimated operating cost

Savings are calculated as manual measurements minus optimized measurements. Improvement percentages are calculated only when the manual baseline is valid and nonzero.

The comparison can identify cases where the manual route performs better. Missing measurements are marked unavailable.

Comparison records can be saved, retrieved and deleted by their associated authenticated users.

### 5.4 Vehicle and Eco Analysis

This feature estimates vehicle energy consumption and operating cost for a supplied route distance.

Supported energy types:

- Petrol
- Diesel
- CNG
- Electricity

The calculations use the vehicle's supplied efficiency and the applicable energy price.

If the user does not supply a price, the current implementation uses predefined demonstration estimates. These are not verified live or city-specific prices.

The feature currently returns consumption and estimated operating cost. CO₂ emissions are outside the implemented scope.

Results are temporary and are not persisted.

### 5.5 What-If Simulator

The What-If Simulator supports three route modifications:

- Add a delivery location
- Remove an existing delivery location
- Change the depot

It prepares the modified route while preserving the original route.

A separate comparison endpoint evaluates original and simulated route metrics, including distance, duration, energy consumption and operating cost.

Simulation records can be explicitly saved, retrieved and deleted by their associated authenticated users.

**Integration limitation:** Actual recalculation of road-network matrices and optimized routes requires Modules 1 and 2. The current scenario-preparation endpoint does not itself perform that cross-module recalculation.

## 6. API Endpoints

The current standalone Module 3 API uses the following endpoints:

| Feature | Method | Endpoint |
|---|---|---|
| Root | GET | `/` |
| Health check | GET | `/health` |
| Route explanation | POST | `/explanations/` |
| Route alternatives | POST | `/alternatives/` |
| Save alternatives | POST | `/alternatives/save` |
| Alternatives history | GET | `/alternatives/history` |
| Delete alternative record | DELETE | `/alternatives/{record_id}` |
| Route comparison | POST | `/comparisons/` |
| Save comparison | POST | `/comparisons/save` |
| Comparison history | GET | `/comparisons/history` |
| Delete comparison record | DELETE | `/comparisons/{record_id}` |
| Vehicle analysis | POST | `/vehicle-analysis/` |
| Prepare simulation scenario | POST | `/simulator/` |
| Compare simulation | POST | `/simulator/compare` |
| Save simulation | POST | `/simulator/save` |
| Simulation history | GET | `/simulator/history` |
| Delete simulation | DELETE | `/simulator/{record_id}` |

The API documentation is available through FastAPI Swagger at `/docs` when the service is running.

## 7. Database Design

Module 3 owns the PostgreSQL `intelligence` schema.

The current migration creates three tables:

### 7.1 `intelligence.route_alternatives`

Stores saved route-alternative analysis records, including:

- Record UUID
- User UUID
- Preference
- Candidate route data
- Optional selected candidate identifier
- Creation timestamp

### 7.2 `intelligence.route_comparisons`

Stores manual-versus-optimized route comparison records, including:

- Record UUID
- User UUID
- Manual route
- Optimized route
- Manual metrics
- Optimized metrics
- Comparison results
- Selected priorities
- Creation timestamp

### 7.3 `intelligence.simulation_runs`

Stores explicitly saved what-if simulation records, including:

- Record UUID
- User UUID
- Original route
- Modified scenario
- Simulated route
- Optional comparison result
- Creation timestamp

The tables use UUID identifiers, JSONB fields and timestamps with time-zone support. User-and-creation-time indexes support user-scoped history retrieval.

Temporary explanation and vehicle-analysis results are not stored.

## 8. Authentication and Data Ownership

Module 4 owns user authentication and JWT verification.

The agreed integration flow is:

1. The frontend sends its JWT to the Module 4 Express gateway.
2. Module 4 verifies the JWT and extracts the user's UUID.
3. The gateway forwards the trusted user context to Module 3 using `X-User-Id` and `X-Internal-Service-Credential`.
4. Module 3 validates the internal credential and user UUID.
5. Persistence operations use the authenticated user ID.

Module 3 does not independently authenticate frontend JWTs under this architecture.

Saved records are retrieved and deleted using user-scoped database operations. The internal service credential must remain secret, and the intelligence service must be protected behind the trusted gateway or private network.

## 9. Validation and Error Handling

Pydantic models validate API request data.

Validation includes:

- Non-empty route location identifiers
- Closed route requirements where applicable
- Duplicate delivery-location checks
- Supported action and preference values
- Nonnegative distance, duration, energy and cost measurements
- Positive vehicle efficiency
- Valid energy units
- UUID validation for record identifiers
- Required fields for individual simulation actions

The application also includes a global exception handler that logs unexpected exceptions and returns a generic internal server error response without exposing internal exception details.

## 10. Testing and Verification

Automated tests are maintained using Pytest and FastAPI TestClient.

The latest full test-suite execution produced:

**79 passed, 0 failed.**

The tests cover:

- Route explanation
- Alternative ranking and validation
- Comparison calculations and validation
- Vehicle energy and cost calculations
- Simulation scenario preparation
- Simulation metric comparison
- Authentication-related persistence endpoints
- Database CRUD service behaviour

One Starlette/httpx deprecation warning was reported during testing. It did not cause test failures.

The test results establish the behaviour covered by the automated tests. They do not establish that live cross-module integration has been completed.

## 11. Current Implementation Status

| Area | Status |
|---|---|
| Five Module 3 feature APIs | Implemented |
| Request validation | Implemented |
| Alternatives persistence | Implemented and tested |
| Comparison persistence | Implemented and tested |
| Simulation persistence | Implemented and tested |
| PostgreSQL intelligence schema | Created |
| Database connection | Verified |
| Gateway-trusted authentication dependency | Implemented |
| Automated test suite | 79 tests passed |
| Module 1 live integration | Pending |
| Module 2 live integration | Pending |
| Module 4 gateway integration | Pending |
| Frontend integration | Pending |
| End-to-end integrated testing | Pending |

## 12. Integration Dependencies

Module 3 depends on the following external module responsibilities:

**Module 1 — Geospatial Service**

Provides location information, geocoding and road-network distance and duration matrices.

**Module 2 — Optimization Service**

Provides optimized route sequences and route measurements. Module 3 uses these results for explanations, alternative evaluation and simulation comparisons.

**Module 4 — Workspace and Gateway**

Provides authenticated user context, vehicle information, frontend integration and saved-route management.

Module 3 does not own user registration, JWT issuance, vehicle persistence, frontend dashboards or optimization algorithms.

## 13. Conclusion

Module 3 provides the intelligence and decision-support functionality of RouteNinja through five backend features.

Its APIs, validation logic, persistence services, PostgreSQL schema and automated tests have been implemented and verified independently.

The module is prepared for the next stage of integration with the geospatial, optimization and workspace services. Live cross-module integration and end-to-end testing remain pending.
