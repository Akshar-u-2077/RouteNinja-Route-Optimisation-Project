# Module 4 Baseline — User Workspace & Route Management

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

- `vehicleId` — unique saved vehicle identifier.
- `registration` — vehicle registration number.
- `vehicleType` — vehicle category, such as car, van, truck, or motorcycle.
- `capacity` — vehicle carrying capacity.
- `fuelType` — one of `petrol`, `diesel`, `CNG`, or `electric`.
- `mileage` — fuel mileage for petrol, diesel, and CNG vehicles.
- `energyEfficiency` — energy consumption efficiency for electric vehicles.

Support creating, retrieving, viewing, updating, and deleting the user's saved vehicles.

## 4. Saved routes

- Save route information for the authenticated user.
- Retrieve saved routes.
- View the details of a saved route when needed.
- Reuse a saved route for future planning.
- Delete a saved route.
- Preserve the route information required by the other services during integration.

## 5. Route history

Maintain the user's full route-planning history, including:

- Planning metrics.
- Applied constraints.
- Route snapshots.
- The selected vehicle and its `vehicleId`.
- The saved route reference, when applicable.

## 6. User preferences

- Store and retrieve the user's selected or default vehicle.
- Store the selected vehicle's `vehicleId` and relevant vehicle information when required.
- Store application preferences.
- Allow preferences to be updated by the authenticated user.

## 7. Information supplied through the Express gateway

Module 4 stores and supplies the following information to other modules when required:

1. `userId` — identifies the authenticated user.
2. `vehicleId` — identifies the saved or selected vehicle.
3. `vehicleType` — identifies the selected vehicle category.
4. `fuelType` — petrol, diesel, CNG, or electric.
5. `mileage` or `energyEfficiency` — based on the vehicle's fuel type.
6. Saved route information — supplied when a saved route is selected or reused.
7. Selected vehicle and user preferences — including the default vehicle.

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
