# Module 4 Baseline â€” User Workspace & Route Management

**Owner:** Akshar
**Status:** Agreed baseline
**Module:** User Workspace & Route Management

## 1. Authentication

- Register and log in using email and password.
- Hash passwords using bcrypt; never store plaintext passwords.
- Issue and verify JWTs.
- Derive the authenticated `userId` from the verified JWT.
- Use the authenticated user identity for all workspace data access.

## 2. Dashboard

- Provide an overview of the user's workspace.
- Provide navigation to vehicles, saved routes, route history, and preferences.
- Show activity summaries for the authenticated user.

## 3. Vehicle management

Store and manage detailed vehicle records owned by the authenticated user. Each vehicle record must include:

- `vehicleId` â€” unique saved vehicle identifier.
- `registration` â€” vehicle registration number.
- `vehicleType` â€” vehicle category, such as car, van, truck, or motorcycle.
- `capacity` â€” vehicle carrying capacity.
- `fuelType` â€” one of `petrol`, `diesel`, `CNG`, or `electric`.
- `mileage` â€” fuel mileage for petrol, diesel, and CNG vehicles.
- `energyEfficiency` â€” energy consumption efficiency for electric vehicles.

Support creating, retrieving, viewing, updating, and deleting the user's saved vehicles.

## 4. Saved routes

- Save route information for the authenticated user.
- Retrieve saved routes.
- View the details of a saved route when needed.
- Reuse a saved route for future planning.
- Delete a saved route.
- Preserve the route information required by the other services during integration.
- Store the originating optimization `runId`, when the route comes from Module 2.
- Store the ordered route sequence, including the return to the fixed depot for a closed route.
- Store the selected algorithm: `nearest_neighbor` or `nearest_neighbor_2opt`.
- Store route metrics: total distance in kilometres, total duration in minutes, computation time in milliseconds, feasibility, and improvement percentage when provided.

## 5. Route history

Maintain the user's full route-planning history, including:

- Planning metrics.
- Applied constraints and optimization configuration.
- Route snapshots.
- The selected vehicle and its `vehicleId`.
- The saved route reference, when applicable.
- The Module 2 optimization `runId`, when applicable.
- The ordered location ID sequence and fixed start/depot information.
- The algorithm and measured optimization results.

## 6. Optimization integration

Module 4 consumes Module 2's optimization service through the Express gateway. Module 4 does not implement or duplicate Nearest Neighbor, 2-Opt, TSP, matrix validation, or route-cost calculation.

When a user requests or saves an optimized route, the gateway must support the following Module 2 integration flow:

1. Forward the approved optimization request to the optimization service.
2. Receive the optimization `runId`, status, ordered route, algorithm, and route metrics.
3. Preserve the result for saved-route and route-history workflows.
4. Allow a saved optimization result to be retrieved or reused.
5. Retrieve a previous optimization run when the user requests its details.
6. Distinguish an optimization failure from a workspace database-save failure.

Module 4 must consume the agreed Module 2 endpoints and response fields:

- `POST /api/optimization/solve`
- `POST /api/optimization/compare`
- `GET /api/optimization/runs/{run_id}`
- `GET /api/optimization/health`
- `runId` and status
- Ordered route including the return to the depot
- Algorithm
- Total distance in kilometres
- Total duration in minutes
- Computation time in milliseconds
- Feasibility
- Improvement percentage when applicable

## 7. User preferences

- Store and retrieve the user's selected or default vehicle.
- Store the selected vehicle's `vehicleId` and relevant vehicle information when required.
- Store application preferences.
- Allow preferences to be updated by the authenticated user.

## 7. Information supplied through the Express gateway

Module 4 stores and supplies the following information to other modules when required:

1. `userId` â€” identifies the authenticated user.
2. `vehicleId` â€” identifies the saved or selected vehicle.
3. `vehicleType` â€” identifies the selected vehicle category.
4. `fuelType` â€” petrol, diesel, CNG, or electric.
5. `mileage` or `energyEfficiency` â€” based on the vehicle's fuel type.
6. Saved route information â€” supplied when a saved route is selected or reused.
7. Selected vehicle and user preferences â€” including the default vehicle.

Module 4 stores and transfers this information. It does not perform geocoding, road-distance calculation, route optimization, or route intelligence analysis.

## 8. Express gateway

- Provide the central Node.js and Express API gateway.
- Expose REST/JSON APIs under `/api/v1`.
- Handle authentication and access control.
- Orchestrate communication with the other services.
- Pass Module 4 workspace information to other modules through documented service contracts.
- Keep geospatial, optimization, and intelligence business logic in their respective modules.

## 9. Technology and data decisions

- **Database:** PostgreSQL with a `workspace` schema.
- **Backend:** Node.js + Express.
- **Frontend:** React.
- **Identifiers:** UUIDs.
- **JSON fields:** camelCase.
- **User roles:** Single user type; role-based access control is not required.
- **Privacy:** Workspace data must be scoped to the authenticated user.
