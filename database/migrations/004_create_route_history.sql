CREATE TABLE IF NOT EXISTS workspace.route_history (
    history_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES workspace.users(user_id) ON DELETE CASCADE,
    saved_route_id UUID REFERENCES workspace.saved_routes(saved_route_id) ON DELETE SET NULL,
    vehicle_id UUID REFERENCES workspace.vehicles(vehicle_id) ON DELETE SET NULL,
    location_set_reference VARCHAR(255),
    module2_run_id UUID,
    module3_result_id UUID,
    input_snapshot JSONB NOT NULL DEFAULT '{}'::JSONB,
    optimization_snapshot JSONB NOT NULL DEFAULT '{}'::JSONB,
    intelligence_snapshot JSONB NOT NULL DEFAULT '{}'::JSONB,
    status VARCHAR(50) NOT NULL DEFAULT 'completed',
    error_details TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT route_history_status_checks
        CHECK (status IN ('started', 'completed', 'failed'))
);
CREATE INDEX IF NOT EXISTS idx_route_history_user_id
    ON workspace.route_history(user_id);
CREATE INDEX IF NOT EXISTS idx_route_history_saved_route_id
    ON workspace.route_history(saved_route_id);
CREATE INDEX IF NOT EXISTS idx_route_history_created_at
    ON workspace.route_history(created_at DESC);