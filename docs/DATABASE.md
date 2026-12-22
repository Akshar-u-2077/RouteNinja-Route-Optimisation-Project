# RouteNinja — Database Documentation

## Schema Architecture
RouteNinja uses a single PostgreSQL 18 instance divided into four schemas corresponding to team module ownership:
1. `workspace` (Akshara U): Users, profiles, vehicles, saved routes, history, preferences.
2. `geospatial` (Adithya Amaresha): Locations, geocoding results, location sets, matrices.
3. `optimization` (Balaji M): Optimization runs, configurations, algorithm metrics.
4. `intelligence` (Bhaskar S): Simulation runs, route comparisons, analysis results.

## Core Tables

### Schema: `workspace`
- `users`: id (UUID, PK), email, password_hash, created_at, updated_at
- `user_profiles`: id (UUID, PK), user_id (FK), full_name, phone, company, created_at
- `vehicles`: id (UUID, PK), user_id (FK), name, fuel_efficiency_km_l, fuel_price_inr_l, is_default, created_at
- `saved_routes`: id (UUID, PK), user_id (FK), name, route_data (JSONB), metrics (JSONB), created_at

### Schema: `geospatial`
- `locations`: id (UUID, PK), name, address, latitude, longitude, validated, created_at
- `location_sets`: id (UUID, PK), user_id (FK), name, created_at
- `location_set_items`: location_set_id (FK), location_id (FK)
- `matrices`: id (UUID, PK), location_set_id (FK), distance_matrix (JSONB), duration_matrix (JSONB), created_at

### Schema: `optimization`
- `optimization_runs`: id (UUID, PK), user_id (FK), location_set_id (FK), matrix_id (FK), algorithm, route (JSONB), metrics (JSONB), created_at

### Schema: `intelligence`
- `simulation_runs`: id (UUID, PK), user_id (FK), original_run_id (FK), changes (JSONB), results (JSONB), created_at
- `route_comparisons`: id (UUID, PK), user_id (FK), comparison_data (JSONB), created_at
- `analysis_results`: id (UUID, PK), user_id (FK), run_id (FK), cost_analysis (JSONB), created_at
