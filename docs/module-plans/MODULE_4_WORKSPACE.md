# Module 4 — User Workspace & Route Management

**Owner:** Akshar
**Status:** Planned (not implemented)
**Baseline:** [MODULE_4/baseline.md](./MODULE_4/baseline.md)

Module 4 is the authenticated workspace. It collects user inputs, stores user-owned workspace records, orchestrates service calls, and displays results from Modules 1, 2, and 3.

**Stack:** Node.js, Express, React, PostgreSQL `workspace`, bcrypt, and JWT.

**Owns:** authentication, profiles, dashboard, navigation, vehicles, preferences, saved routes, route history, and gateway orchestration.

**Does not own:** geocoding, road matrices, optimization algorithms, route explanations, simulations, estimates, or risk calculations.

---

## 1. Authentication and profile

- [0] Create `users` and `user_profiles` tables
- [o ] Register with email and password
- [ o] Hash passwords with bcrypt
- [ o] Login and issue a JWT
- [ o] Verify JWTs and derive `userId`
- [ o] Protect workspace routes
- [ o] Build login, registration, and logout flows

## 2. Dashboard and navigation

- [ ] Build the protected dashboard
- [ ] Show selected vehicle, recent routes, and recent history
- [ ] Show Module 1, 2, and 3 result summaries when available
- [ ] Add navigation for vehicles, planning, saved routes, history, and preferences
- [ ] Add links into the Module 1, 2, and 3 workflows
- [ ] Show loading, empty, and error states

## 3. Vehicles and planning inputs

- [ ] Create the `vehicles` table
- [ ] Create, view, update, select, and delete vehicles
- [ ] Store vehicle type, capacity, fuel type, mileage, and energy efficiency
- [ ] Collect selected vehicle, saved route, preferences, and location references
- [ ] Collect optimization display options without calculating a route
- [ ] Forward inputs through the gateway

## 4. Saved routes

- [ ] Create the `saved_routes` table
- [ ] Save, list, view, reuse, and delete routes
- [ ] Store selected vehicle, location references, and route snapshot
- [ ] Store Module 2 `runId` when present
- [ ] Store the latest Module 3 result reference when present

## 5. Route history

- [ ] Create the `route_history` table
- [ ] Store input, vehicle, saved-route, and location references
- [ ] Store Module 2 run, route, algorithm, and metrics snapshots
- [ ] Store Module 3 summary and result reference
- [ ] Record status and downstream error details
- [ ] Build history list and detail pages

## 6. Preferences

- [ ] Create the `user_preferences` table
- [ ] Store default vehicle and preferred algorithm
- [ ] Store display preferences
- [ ] Read and update preferences for the authenticated user

## 7. Gateway integration

- [ ] Create the Express gateway under `/api/v1`
- [ ] Add JWT middleware and user-scoped queries
- [ ] Add workspace APIs for profile, vehicles, routes, history, and preferences
- [ ] Add orchestration endpoints for Module 1, Module 2, and Module 3
- [ ] Use documented mock responses before downstream services are ready
- [ ] Distinguish workspace save failures from downstream failures
- [ ] Document the API contract before implementation

## 8. Validation

- [ ] Register, log in, and open the dashboard
- [ ] Reject invalid credentials and missing JWTs
- [ ] Create and select a vehicle
- [ ] Save, reopen, reuse, and delete a route
- [ ] Confirm history shows vehicle, route, metrics, and intelligence summary snapshots
- [ ] Confirm one user cannot access another user's workspace records
- [ ] Confirm mock Module 1, 2, and 3 responses render correctly
