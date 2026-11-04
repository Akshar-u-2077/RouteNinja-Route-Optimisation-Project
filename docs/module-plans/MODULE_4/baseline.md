# Module 4 Baseline — User Workspace & Route Management

**Owner:** Akshar
**Status:** Agreed baseline
**Module:** User Workspace & Route Management

## Scope

Module 4 provides the authenticated user workspace for RouteNinja. It owns authentication, the dashboard, navigation, vehicle records, saved routes, route history, and user preferences.

It collects user inputs and displays results returned by Modules 1, 2, and 3. It stores workspace references and result snapshots needed by the user interface, but it does not implement geospatial processing, route optimization, or route-intelligence calculations.

## 1. Authentication and user profile

- Register and log in using email and password.
- Hash passwords with bcrypt and never store plaintext passwords.
- Issue and verify JWTs.
- Derive `userId` from the verified JWT.
- Protect all workspace routes.
- Store the basic user profile required by the dashboard.
- Provide logout by clearing the client token/session.

## 2. Dashboard and navigation

The dashboard is the user's main workspace after login. It must show:

- Vehicles saved by the user.
- The currently selected or default vehicle.
- Recent saved routes.
- Recent route-planning history.
- Latest available location, optimization, and intelligence result summaries.
- Clear loading, empty, and error states.

Navigation must provide access to:

- Vehicle management.
- Route planning inputs.
- Saved routes.
- Route history.
- User preferences.
- Module 1 location workflow.
- Module 2 optimization workflow.
- Module 3 intelligence results.
- Logout.

## 3. Vehicle management

Module 4 stores vehicle records owned by the authenticated user. Each vehicle includes:

- `vehicleId`
- `registration`
- `vehicleType`, such as car, van, truck, or motorcycle
- `capacity`
- `fuelType`: petrol, diesel, CNG, or electric
- `mileage` for petrol, diesel, and CNG vehicles
- `energyEfficiency` for electric vehicles

Support creating, viewing, updating, selecting, and deleting the user's vehicles.

## 4. User planning inputs

Module 4 collects and stores the inputs selected by the user before calling another module:

- Selected vehicle and `vehicleId`.
- Selected saved route, when the user wants to reuse one.
- User preferences relevant to planning.
- References to delivery locations or location sets supplied through Module 1.
- Optimization settings selected in the interface, such as algorithm and start/depot, without calculating the route.
- The authenticated `userId`, derived only from the verified JWT.

These inputs are forwarded through the Express gateway. Module 4 does not geocode addresses or calculate routes itself.

## 5. Saved routes

For each authenticated user, Module 4 supports:

- Saving a route workspace record.
- Retrieving, viewing, reusing, and deleting saved routes.
- Storing the route name and user-facing description.
- Storing the selected vehicle reference.
- Storing ordered location references and route snapshots returned by the other modules.
- Storing the related Module 2 `runId` when the route originated from optimization.
- Preserving the information needed to display and reuse the route later.

## 6. Route history

Module 4 maintains a user-facing planning history. Each history record can contain:

- User and timestamp.
- Selected vehicle reference.
- Saved-route reference, when applicable.
- Location references used for the plan.
- Module 2 `runId`, algorithm, route sequence, depot, and optimization metrics.
- Module 3 result references and displayed summaries, such as explanation, alternatives, fuel, cost, emissions, or risk results.
- A result snapshot so the dashboard can show what the user saw even if a downstream record later changes.
- Status and error information that distinguishes downstream failure from workspace save failure.

Module 4 stores and displays these results; Module 2 and Module 3 remain responsible for producing them.

## 7. User preferences

Store and update preferences for the authenticated user, including:

- Default vehicle.
- Preferred optimization algorithm, where the interface offers one.
- Display preferences for distance, duration, fuel, cost, and emissions.
- Other application preferences agreed during integration.

Preferences are owned by the user workspace. Calculations that use those preferences remain in the responsible module.

## 8. Cross-module dashboard data

Module 4 plans to display the following data after obtaining it through agreed APIs:

### From Module 1

- Location IDs and display names.
- Validated address summaries.
- Coordinates needed for display.
- Matrix or location-set references when a route is ready for optimization.

Module 4 does not perform geocoding, address validation, or OSRM calculations.

### From Module 2

- Optimization `runId` and status.
- Ordered route, including return to the depot.
- Algorithm: `nearest_neighbor` or `nearest_neighbor_2opt`.
- Total distance in kilometres.
- Total duration in minutes.
- Computation time in milliseconds.
- Feasibility and improvement percentage when provided.

Module 4 does not implement TSP, Nearest Neighbor, 2-Opt, matrix validation, or route-cost calculation.

### From Module 3

- Explanation summary.
- Alternative-route summary.
- Fuel, cost, and emissions summaries.
- Risk and simulation summaries.
- References to the detailed intelligence records.

Module 4 does not calculate explanations, alternatives, estimates, simulations, or risk scores.

Until those APIs are ready, the dashboard and history views must work with documented mock responses.

## 9. Express gateway

- Provide the Node.js and Express API gateway.
- Use REST/JSON under `/api/v1`.
- Authenticate protected routes with JWTs.
- Enforce that every workspace record belongs to the authenticated user.
- Orchestrate calls to the geospatial, optimization, and intelligence services.
- Forward only agreed inputs and preserve the verified `userId`.
- Return user-friendly status and error information.
- Keep Module 1, 2, and 3 business logic inside their own services.

## 10. Workspace database plan

Use PostgreSQL schema `workspace`. Use UUID primary keys, timestamps, camelCase JSON at the API boundary, and foreign keys or explicit references that preserve ownership.

### `users`

- `userId`
- Email, unique
- Password hash
- Account status
- Created and updated timestamps

### `user_profiles`

- `profileId`
- `userId`
- Display name
- Optional contact information
- Created and updated timestamps

### `vehicles`

- `vehicleId`
- `userId`
- Registration
- Vehicle type
- Capacity
- Fuel type
- Mileage, nullable for electric vehicles
- Energy efficiency, nullable for fuel vehicles
- Active/deleted status
- Created and updated timestamps

### `user_preferences`

- `preferenceId`
- `userId`, unique
- Default `vehicleId`, nullable
- Preferred algorithm, nullable
- Display preferences as structured JSON
- Created and updated timestamps

### `saved_routes`

- `savedRouteId`
- `userId`
- Route name and description
- Selected `vehicleId`, nullable
- Location references and route snapshot as structured JSON
- Module 2 `runId`, nullable
- Latest Module 3 result reference, nullable
- Created and updated timestamps

### `route_history`

- `historyId`
- `userId`
- Optional `savedRouteId`
- Optional `vehicleId`
- Input snapshot
- Module 1 location-set reference
- Module 2 `runId`, algorithm, route sequence, and metrics snapshot
- Module 3 result reference and summary snapshot
- Status
- Error details, nullable
- Created timestamp

The JSON snapshots are for user display and auditability. They are not permission for Module 4 to duplicate another module's source-of-truth records or calculations.

## 11. Technology decisions

- **Backend:** Node.js and Express.
- **Frontend:** React, React Router, and Axios or Fetch.
- **Database:** PostgreSQL schema `workspace`.
- **Authentication:** bcrypt and JWT.
- **Users:** one user type; no role-based authorization.
- **Privacy:** user identity comes only from a verified JWT, and all workspace queries are scoped by that user.

## Ownership boundary

Module 4 owns user-facing workspace state and orchestration. Modules 1, 2, and 3 own their specialized records and calculations. Any new field required from another module must be added to a documented API contract before implementation.
