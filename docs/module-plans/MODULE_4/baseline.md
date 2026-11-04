# Module 4 Baseline â€” User Entry Point & Navigation

**Owner:** Akshar
**Status:** Agreed baseline
**Module:** User Workspace & Route Management

## Scope

Module 4 provides the authenticated user entry point to RouteNinja. Its responsibility is limited to authentication, the user dashboard, and basic navigation to the application's main functionalities.

Module 4 does not own the business logic or data management of Modules 1, 2, or 3.

## 1. Authentication

- Register and log in using email and password.
- Hash passwords using bcrypt; never store plaintext passwords.
- Issue and verify JWTs.
- Derive the authenticated `userId` from the verified JWT.
- Protect authenticated application routes.
- Provide logout by clearing the client session/token.

## 2. User dashboard

- Provide the main landing page after login.
- Display a clear overview of the RouteNinja application.
- Provide basic activity or status summaries when data is available from the other modules.
- Do not duplicate calculations, optimization, geospatial processing, or intelligence analysis performed by other modules.

## 3. Basic navigation

Provide navigation from the dashboard to the main application functionalities:

- Location and delivery management from Module 1.
- Route optimization from Module 2.
- Route intelligence and decision support from Module 3.
- Return to the dashboard.
- Logout.

Navigation must respect authentication and must not expose protected functionality to unauthenticated users.

## 4. Express gateway and entry-point integration

- Provide the central Node.js and Express API gateway for the application entry point.
- Expose REST/JSON APIs under `/api/v1`.
- Handle authentication and JWT verification.
- Apply user access protection to gateway routes.
- Route requests to the appropriate Module 1, Module 2, or Module 3 service when integration is required.
- Preserve the authenticated `userId` when forwarding authorized requests.
- Distinguish gateway/authentication errors from downstream service errors.
- Keep geospatial, optimization, and intelligence business logic in their respective modules.

Module 4 does not implement geocoding, road-distance calculation, route optimization, route intelligence, vehicle calculations, or route-analysis logic.

## 5. Minimal user information

Module 4 manages only the information required for authentication and navigation:

- User identity derived from the verified JWT.
- Basic user profile information required by the dashboard.
- Authentication/session state.
- Navigation and service-access status.

Vehicle details, saved routes, route history, optimization results, explanations, simulations, fuel estimates, cost estimates, emissions, and risk analysis remain owned by the relevant modules unless the team later agrees on a documented integration contract.

## 6. Technology decisions

- **Database:** PostgreSQL; authentication/user data may use the agreed `workspace` schema.
- **Backend:** Node.js + Express.
- **Frontend:** React.
- **Authentication:** bcrypt and JWT.
- **Identifiers:** UUIDs where user identifiers are required.
- **JSON fields:** camelCase.
- **User roles:** Single user type; role-based access control is not required.
- **Privacy:** Authenticated user identity must be derived from the verified JWT.

## Out of scope for Module 4

- Module 1 geospatial processing and location management.
- Module 2 optimization algorithms and optimization persistence.
- Module 3 explanations, alternatives, simulations, comparisons, fuel/cost/emission estimates, and risk analysis.
- Vehicle management, saved-route management, route history, and user preference business logic unless explicitly reassigned later.
