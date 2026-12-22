# RouteNinja — API Contract Reference

## Conventions
- **Base URL**: `/api/v1`
- **Format**: JSON requests and responses
- **Identifiers**: UUID v4
- **Naming**: `snake_case` for all JSON fields
- **Units**: Distance in kilometres (`km`), duration in minutes (`min`), currency in INR (`₹`), fuel in litres (`L`).

## Error Envelope
All error responses follow a consistent JSON format:
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable description",
    "details": []
  }
}
```

## Endpoints by Module

### Module 4: Workspace & Gateway (`/api/v1`)
- `POST /auth/register` — Register a new user
- `POST /auth/login` — Authenticate and receive JWT
- `GET /auth/me` — Get current authenticated user
- `GET /users/profile` — Get user profile
- `PUT /users/profile` — Update user profile
- `POST /workspace/vehicles` — Add vehicle
- `GET /workspace/vehicles` — List user vehicles
- `POST /workspace/routes` — Save route
- `GET /workspace/routes` — List saved routes
- `POST /workspace/routes/selection` — Select and save route from intelligence/simulation

### Module 1: Geospatial (`/api/v1/geospatial`)
- `POST /locations` — Geocode and validate list of addresses
- `GET /locations/{id}` — Get location details
- `POST /location-sets` — Create location set including depot
- `POST /matrices` — Generate distance and duration matrices using OSRM

### Module 2: Optimization (`/api/v1/optimization`)
- `POST /solve` — Run TSP solver (Nearest Neighbor or NN + 2-Opt)
- `GET /runs/{id}` — Get optimization run results

### Module 3: Intelligence (`/api/v1/intelligence`)
- `POST /explanations` — Generate rule-based route explanations
- `POST /alternatives` — Generate route alternatives
- `POST /comparisons` — Compare user route vs optimized route
- `POST /simulations` — Run what-if simulation (add/remove/depot change)
- `POST /vehicle-analysis` — Calculate fuel and operating cost in INR
