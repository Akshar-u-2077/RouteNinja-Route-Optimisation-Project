
-- RouteNinja Module 3: Intelligence Schema
-- Migration: 001_create_intelligence_tables.sql

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE SCHEMA IF NOT EXISTS intelligence;

-- 1. Saved Route Alternatives
CREATE TABLE IF NOT EXISTS intelligence.route_alternatives (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    preference VARCHAR(30) NOT NULL
        CHECK (preference IN (
            'shortest_distance',
            'fastest_time',
            'cheapest_cost',
            'balanced'
        )),
    candidates JSONB NOT NULL,
    selected_candidate_id VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Human vs Algorithm Comparisons
CREATE TABLE IF NOT EXISTS intelligence.route_comparisons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    manual_route JSONB NOT NULL,
    optimized_route JSONB NOT NULL,
    manual_metrics JSONB NOT NULL,
    optimized_metrics JSONB NOT NULL,
    comparison_result JSONB NOT NULL,
    selected_priorities JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Saved What-If Simulations
CREATE TABLE IF NOT EXISTS intelligence.simulation_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    original_route JSONB NOT NULL,
    scenario JSONB NOT NULL,
    simulated_route JSONB NOT NULL,
    comparison_result JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for user-specific history retrieval
CREATE INDEX IF NOT EXISTS idx_route_alternatives_user_created
    ON intelligence.route_alternatives (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_route_comparisons_user_created
    ON intelligence.route_comparisons (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_simulation_runs_user_created
    ON intelligence.simulation_runs (user_id, created_at DESC);