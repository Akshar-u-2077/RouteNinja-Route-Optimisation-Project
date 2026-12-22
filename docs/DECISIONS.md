# RouteNinja — DECISIONS

## Initial Release Scope Decision
**Decision**: Building to the narrowed initial-release scope defined in the updated PPTX, not the broad vision from the synopsis.

**Why**: The prompt explicitly states: "Build the first release to the updated presentation. Do not accidentally implement every future feature just because it appears in the synopsis."

**Impact**: Features like multi-vehicle VRP, Google OR-Tools, time-window constraints, vehicle-capacity constraints, route-risk scoring, CO₂ emissions analysis, and live traffic are explicitly out of scope for the initial release and will be marked as "Planned / Future" in the UI.

## Database Schema Decision
**Decision**: Four owned schemas in one PostgreSQL instance (workspace, geospatial, optimization, intelligence).

**Why**: The prompt specifies exactly four schemas with clear ownership boundaries per module. Using one instance with schemas is simpler than multiple databases while respecting module boundaries.

**Impact**: All module data is co-located but logically separated by schema. Migrations must respect schema ownership.

## API Contract Decision
**Decision**: Following the canonical contract from `API-Endpoints-Consistency.txt` with `/api/v1` prefix, `snake_case` field names, UUID identifiers, and consistent units.

**Why**: The API consistency reference is the authoritative source for endpoints, conventions, and module ownership. Incomplete sections will be documented as implementation decisions.

**Impact**: All services must adhere to these conventions. Deviations must be recorded in `docs/DECISIONS.md`.

## No-Docker Requirement Decision
**Decision**: Locally installed PostgreSQL only. Docker Desktop is not a prerequisite.

**Why**: The environment constraint explicitly states Docker Desktop is not installed and must not be required. The project must be fully buildable, runnable, and testable without Docker.

**Impact**: All setup scripts, PostgreSQL configuration, and service startup must work with a local PostgreSQL installation. Docker Compose may be added later as an optional convenience.

## Frontend Technology Decision
**Decision**: React.js with JavaScript (not TypeScript), Leaflet.js with OpenStreetMap tiles, React Router, Axios.

**Why**: The agreed stack is fixed. No replacement with different frameworks or managed platforms.

**Impact**: All frontend code uses these technologies. No alternative UI libraries without documentation decision.

## Authentication Decision
**Decision**: JWT authentication with bcrypt password hashing. User IDs derived from verified JWT context, never from request body.

**Why**: Security requirement and API contract convention. Never trust a `user_id` supplied by a client.

**Impact**: All protected routes must verify JWT; user isolation enforced at gateway level.

---
*Document living decisions. Record impact and ask owner before scope-changing changes.*