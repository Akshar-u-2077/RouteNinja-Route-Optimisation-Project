# Module 4 â€” User Entry Point & Navigation

**Owner:** Akshar
**Status:** Planned (not implemented)
**Baseline:** [MODULE_4/baseline.md](./MODULE_4/baseline.md)

This checklist follows the agreed limited scope for Module 4.

**Stack**
- Backend: Node.js + Express
- Frontend: React
- Database: PostgreSQL for authentication/user data where required
- Authentication: bcrypt and JWT
- Users: one user type

**Module 4 owns:** authentication, dashboard, basic navigation, and the Express gateway entry point.

**Module 4 does not own:** geospatial logic, optimization logic, route intelligence, vehicle business logic, saved-route business logic, or route-history business logic.

---

## 1. Authentication

- [ ] Design the user authentication data model
- [ ] Register with email and password
- [ ] Hash passwords with bcrypt
- [ ] Login and issue a JWT
- [ ] Verify JWTs in protected requests
- [ ] Derive `userId` from the verified JWT
- [ ] Protect authenticated application routes
- [ ] Implement logout by clearing client session/token
- [ ] React login page
- [ ] React registration page

## 2. Dashboard

- [ ] Create the post-login dashboard page
- [ ] Show the RouteNinja application overview
- [ ] Show basic activity/status summaries when supplied by other modules
- [ ] Show loading, empty, and error states
- [ ] Do not duplicate calculations from Modules 1, 2, or 3

## 3. Basic navigation

- [ ] Add navigation from the dashboard to Module 1
- [ ] Add navigation from the dashboard to Module 2
- [ ] Add navigation from the dashboard to Module 3
- [ ] Add a return-to-dashboard action
- [ ] Add logout navigation/action
- [ ] Prevent unauthenticated access to protected pages
- [ ] Add route-not-found handling

## 4. Express gateway

- [ ] Create the Node.js/Express gateway
- [ ] Use JSON and the `/api/v1` prefix
- [ ] Add authentication/JWT middleware
- [ ] Add protected entry-point routes
- [ ] Forward requests to the correct module service when integration is required
- [ ] Preserve the verified `userId` when forwarding authorized requests
- [ ] Distinguish gateway/authentication errors from downstream service errors
- [ ] Do not place Module 1, 2, or 3 business logic in the gateway

## 5. Integration contract preparation

- [ ] Document the dashboard-to-module navigation contract
- [ ] Document the gateway service URLs/configuration
- [ ] Agree with Module 1 on access/navigation requirements
- [ ] Agree with Module 2 on access/navigation requirements
- [ ] Agree with Module 3 on access/navigation requirements
- [ ] Use mock downstream responses until the other services are ready

## 6. Validation

- [ ] Register successfully
- [ ] Log in successfully
- [ ] Reject invalid credentials
- [ ] Reject missing or invalid JWTs on protected routes
- [ ] Open the dashboard after successful login
- [ ] Navigate to Modules 1, 2, and 3
- [ ] Log out and confirm protected pages are inaccessible
- [ ] Verify downstream service errors are shown clearly

## Out of scope

- [ ] Geocoding, maps, and road matrices
- [ ] Nearest Neighbor, 2-Opt, TSP, or other optimization algorithms
- [ ] Route explanations, alternatives, simulations, comparisons, fuel/cost/emission estimates, or risk analysis
- [ ] Vehicle, saved-route, route-history, or user-preference business logic unless later reassigned
