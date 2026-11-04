# Module 4 â€” User Workspace & Route Management

**Owner:** Akshar
**Status:** Planned (not implemented)
**Baseline:** [MODULE_4/baseline.md](./MODULE_4/baseline.md)

This checklist is the working to-do list for Module 4. It follows the agreed baseline only.

**Stack**
- Backend: Node.js + Express
- Database: PostgreSQL, schema `workspace`
- Frontend: React
- Users: one user type (no roles)

**Out of scope for this module**
- Geocoding, maps, and road matrices (Module 1)
- Optimization algorithms (Module 2)
- Explanations, simulations, and estimates (Module 3)

---

## 1. Authentication

- [ ] Design `users` table (email, bcrypt password hash, timestamps)
- [ ] Register with email and password
- [ ] Hash passwords with bcrypt (never store plaintext)
- [ ] Login and return a JWT
- [ ] Middleware that verifies the JWT and reads the user id from it
- [ ] React register page
- [ ] React login page
- [ ] Keep the token and send it on later requests
- [ ] Logout (clear the token on the client)

## 2. Dashboard

- [ ] Protected dashboard route (only after login)
- [ ] Navigation between dashboard, vehicles, saved routes, history, and preferences
- [ ] Overview counts: vehicles, saved routes, recent history
- [ ] Short activity summary of recent planning actions

## 3. Vehicle management

- [ ] Design `vehicles` table: vehicle ID, registration, vehicle type, capacity, fuel type, mileage/energy efficiency, owner
- [ ] Create a vehicle
- [ ] List the logged-in user's vehicles
- [ ] View one vehicle
- [ ] Update a vehicle
- [ ] Delete a vehicle
- [ ] React vehicle list and vehicle form

## 4. Saved routes

- [ ] Design `saved_routes` table owned by the logged-in user
- [ ] Save a route
- [ ] List saved routes
- [ ] View one saved route
- [ ] Reuse a saved route (load it again for planning)
- [ ] Delete a saved route
- [ ] Store the originating Module 2 optimization `runId` when applicable
- [ ] Store the ordered route sequence, including the return to the fixed depot
- [ ] Store algorithm and route metrics: distance, duration, computation time, feasibility, and improvement percentage when provided
- [ ] React saved-routes page

## 5. Route history

- [ ] Design `route_history` table
- [ ] Store a planning record: metrics, constraints, optimization configuration, route snapshot, selected vehicle ID, and saved route reference
- [ ] Store Module 2 `runId`, ordered location IDs, depot, algorithm, and measured results when applicable
- [ ] List history for the logged-in user
- [ ] View one history record
- [ ] React history page

## 6. Optimization integration

- [ ] Forward optimization requests through the Express gateway; do not implement NN or 2-Opt in Module 4
- [ ] Consume `POST /api/optimization/solve`
- [ ] Consume `POST /api/optimization/compare`
- [ ] Consume `GET /api/optimization/runs/{run_id}`
- [ ] Consume `GET /api/optimization/health`
- [ ] Receive and preserve `runId`, status, ordered route, algorithm, distance, duration, computation time, feasibility, and improvement percentage
- [ ] Distinguish optimization failure from workspace database-save failure
- [ ] Allow optimization results to be saved, retrieved, and reused

## 7. User preferences

- [ ] Design `user_preferences` table
- [ ] Store a default/selected vehicle ID
- [ ] Store selected vehicle information when required
- [ ] Store application preferences
- [ ] Read and update preferences for the logged-in user
- [ ] React preferences page

## 8. Express gateway

- [ ] Create the Express app under `backend/gateway`
- [ ] Use `/api/v1` and JSON
- [ ] Authenticate workspace routes with the JWT
- [ ] Gateway routes for auth, vehicles, saved routes, history, and preferences
- [ ] Placeholders for calling geospatial, optimization, and intelligence services later
- [ ] Do not put Module 1â€“3 business logic inside the gateway

## 9. Database

- [ ] Create the `workspace` schema
- [ ] Migration for `users`
- [ ] Migration for `user_profiles` (if a profile is separate from login)
- [ ] Migration for `vehicles`
- [ ] Migration for `saved_routes`
- [ ] Migration for `route_history`
- [ ] Migration for `user_preferences`
- [ ] Seed data only for local development, with no real secrets

## 10. Frontend shell

- [ ] Create the React app under `frontend`
- [ ] React Router for the pages above
- [ ] One API helper (Axios or Fetch) that calls the gateway only
- [ ] Show loading and error states on each page

## 11. Check that it works

- [ ] Register, login, and open the dashboard
- [ ] Create, edit, and delete a vehicle
- [ ] Save, view, reuse, and delete a route
- [ ] History shows metrics, constraints, and the snapshot
- [ ] Preferences save a default vehicle
- [ ] A request without a valid JWT is rejected

## 12. Information Module 4 can supply

Module 4 stores this information and can pass it through the Express gateway. It does not perform geocoding or route analysis.

- [ ] User ID from the verified JWT
- [ ] Saved vehicle ID
- [ ] Vehicle type
- [ ] Fuel type: petrol, diesel, CNG, or electric
- [ ] Mileage or energy efficiency
- [ ] Saved route information, when a saved route is selected
- [ ] Selected vehicle and user preferences, including the default vehicle
