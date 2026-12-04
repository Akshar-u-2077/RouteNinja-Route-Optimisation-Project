CREATE TABLE IF NOT EXISTS workspace.user_preferences (
    preference_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL UNIQUE
        REFERENCES workspace.users(user_id)
        ON DELETE CASCADE,

    default_vehicle_id UUID
        REFERENCES workspace.vehicles(vehicle_id)
        ON DELETE SET NULL,

    preferred_algorithm VARCHAR(100),

    display_preferences JSONB NOT NULL
        DEFAULT '{}'::JSONB,

    created_at TIMESTAMP WITH TIME ZONE
        DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP WITH TIME ZONE
        DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_user_preferences_default_vehicle_id
    ON workspace.user_preferences(default_vehicle_id);