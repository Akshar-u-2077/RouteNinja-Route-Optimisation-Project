CREATE TABLE IF NOT EXISTS workspace.saved_routes (
    saved_route_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES workspace.users(user_id) ON DELETE CASCADE,
    route_name VARCHAR(150) NOT NULL,
    description TEXT,
    vehicle_id UUID REFERENCES workspace.vehicles(vehicle_id) ON DELETE SET NULL,
    selected_route_id UUID,
    source_module VARCHAR(50),
    source_type VARCHAR(50),
    simulation_id UUID,
    module2_run_id UUID,
    location_references JSONB NOT NULL DEFAULT '[]'::JSONB,
    route_sequence JSONB NOT NULL DEFAULT '[]'::JSONB,
    route_measurements JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT saved_routes_source_type_check
        CHECK (source_type IS NULL OR source_type IN ('alternative', 'simulation')),
    CONSTRAINT saved_routes_source_module_check
        CHECK (source_module IS NULL OR source_module = 'intelligence')
);

CREATE INDEX IF NOT EXISTS idx_saved_routes_user_id
    ON workspace.saved_routes(user_id);

CREATE INDEX IF NOT EXISTS idx_saved_routes_vehicle_id
    ON workspace.saved_routes(vehicle_id);

CREATE INDEX IF NOT EXISTS idx_saved_routes_created_at
    ON workspace.saved_routes(created_at DESC);