# RouteNinja — Project TODO

## Phase 0 — Discovery and Design (Complete)
- [x] Inspect references and repository environment
- [x] Create directory at D:/Projects/RouteNinja-Rebuilt
- [x] Create architecture, API, DB, frontend design documents
- [x] Confirm all ambiguities that materially affect architecture
- [x] Create the plan and initial context file
- [x] **Gate**: scope, architecture, API contracts, data flow and page inventory documented

## Phase 1 — Foundation
- [x] Monorepo and Git setup ✓
- [x] React app and routing ✓
- [x] Express gateway ✓
- [x] Three FastAPI service skeletons ✓
- [ ] PostgreSQL and four schemas — start PostgreSQL, create workspace, geospatial, optimization, intelligence schemas
- [ ] Environment configuration and common error format
- [ ] **Gate**: all services start; health endpoints respond; database migrations apply from a clean database

## Phase 2 — Authentication and Workspace
- [ ] Registration, login, bcrypt and JWT
- [ ] Protected routes and /auth/me
- [ ] Profile, vehicle CRUD and workspace shell
- [ ] User isolation tests
- [ ] **Gate**: user can register, log in, refresh/reload protected pages and manage their own vehicle. Unauthenticated and cross-user access is rejected.

## Phase 3 — Geospatial Vertical Slice
- [ ] Address entry and Nominatim geocoding
- [ ] Validation and ambiguous/no-result handling
- [ ] Location-set persistence
- [ ] OSRM distance and duration matrices
- [ ] Road geometry for map rendering
- [ ] **Gate**: a real set of test addresses can be geocoded, matrix ordering is stable, map markers render and a real road route can be displayed. External failure is handled gracefully.

## Phase 4 — Optimization Vertical Slice
- [ ] NN implementation
- [ ] NN + 2-Opt implementation ✓ (idx_map fix applied)
- [ ] Depot-fixed closed tour
- [ ] Metric calculations and validation ✓ (initial_distance_km/duration_min fields added)
- [ ] Persist optimization runs
- [ ] **Gate**: unit tests verify route validity, depot start/end, no missing/duplicate stops, matrix alignment and 2-Opt not worsening the initial NN distance (within numerical tolerance). Test small and maximum supported sizes.

## Phase 5 — Intelligence
- [ ] Explanations grounded in metrics
- [ ] Alternatives from supported algorithms/candidates
- [ ] Human route comparison
- [ ] What-if add/remove/depot workflow with fresh matrices and explicit recalculation
- [ ] Vehicle fuel/energy and INR cost estimates ✓ (basic implementations exist)
- [ ] **Gate**: each feature has API tests, UI flow tests and documented calculations/assumptions.

## Phase 6 — Full Integration and UX
- [ ] Gateway orchestration across services
- [ ] Route selection callback and saved-route persistence
- [ ] Dashboard, history and complete map results
- [ ] Loading/error/empty states and responsive layout
- [ ] Remove mock-only shortcuts from production paths
- [ ] **Gate**: a user can complete the entire primary flow from registration to route planning, viewing, selecting and saving a route, then reopening it from history.

## Phase 7 — End-to-End QA and Release
- [ ] Run all unit, integration and E2E tests
- [ ] Test clean installation and startup
- [ ] Test with real external services where possible
- [ ] Test controlled failure modes
- [ ] Fix all critical/high-severity defects
- [ ] Capture genuine screenshots
- [ ] Complete README, API docs, diagrams and test report
- [ ] **Gate**: follow the definition of done below. Do not claim completion if any required gate fails.

## Phase 8 — UI Polish, Documentation and Submission Readiness
- [ ] Final UI polish and responsive layout verification
- [ ] Complete all documentation
- [ ] Prepare submission package
- [ ] Final acceptance checklist
