"""Optimization microservice — Module 2 (Balaji M).

Implements:
- Nearest Neighbor (NN) heuristic for depot-fixed closed TSP
- Nearest Neighbor + 2-Opt local search (handles asymmetric road matrices safely)
- Strict matrix and route invariant validation
- Real UTC ISO 8601 timestamps and PostgreSQL persistence (optimization schema)

Base path: /api/v1/optimization
"""

from __future__ import annotations

import json
import math
import os
import time
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator

load_dotenv(os.path.join(os.path.dirname(__file__), "..", "..", ".env"))

DATABASE_URL = os.getenv("DATABASE_URL")
MIN_LOCATIONS = 2
MAX_LOCATIONS = 50
MAX_TWO_OPT_ITERATIONS = 500
EPS = 1e-9

app = FastAPI(
    title="RouteNinja Optimization Service",
    description="Nearest Neighbor and 2-Opt algorithms for depot-fixed closed TSP routes",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory fallback store for unit tests when DB persistence is unavailable
_RUN_CACHE: Dict[str, Dict[str, Any]] = {}


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def _get_pg_conn():
    if not DATABASE_URL:
        return None
    try:
        import psycopg2
        return psycopg2.connect(DATABASE_URL)
    except Exception:
        return None


def _persist_run(record: Dict[str, Any], user_id: Optional[str] = None) -> None:
    _RUN_CACHE[record["run_id"]] = record
    conn = _get_pg_conn()
    if conn is None:
        return
    try:
        with conn:
            with conn.cursor() as cur:
                # Only persist to optimization_runs if user_id is valid UUID present in workspace.users
                # (optimization_runs.user_id has a NOT NULL FK to workspace.users in this schema)
                target_user_id = user_id
                if not target_user_id:
                    cur.execute("SELECT id FROM workspace.users ORDER BY created_at ASC LIMIT 1")
                    row = cur.fetchone()
                    if not row:
                        return
                    target_user_id = str(row[0])

                def _valid_uuid(val: Optional[str]) -> Optional[str]:
                    if not val:
                        return None
                    try:
                        return str(uuid.UUID(val))
                    except Exception:
                        return None

                cur.execute(
                    """
                    INSERT INTO optimization.optimization_runs (
                        id, user_id, name, algorithm, locations, matrix_ids,
                        optimal_sequence, total_distance_km, total_duration_min,
                        computed_distance_km, computed_duration_min, run_time_ms,
                        depot_id, location_set_id, matrix_id, status, metrics
                    )
                    VALUES (%s, %s, %s, %s, %s::jsonb, %s::jsonb,
                            %s::jsonb, %s, %s, %s, %s, %s,
                            %s, %s, %s, %s, %s::jsonb)
                    ON CONFLICT (id) DO NOTHING
                    """,
                    (
                        record["run_id"],
                        target_user_id,
                        record.get("name") or f"Optimization ({record['selected_algorithm']})",
                        record["selected_algorithm"],
                        json.dumps(record.get("location_ids", [])),
                        json.dumps([record["matrix_id"]] if record.get("matrix_id") else []),
                        json.dumps(record["route"]),
                        record["total_distance_km"],
                        record["total_duration_min"],
                        record["initial_distance_km"],
                        record["total_duration_min"],
                        record["computation_time_ms"],
                        record.get("depot_id"),
                        _valid_uuid(record.get("location_set_id")),
                        _valid_uuid(record.get("matrix_id")),
                        record["status"],
                        json.dumps(record["metrics"]),
                    ),
                )
                cur.execute(
                    """
                    INSERT INTO optimization.algorithm_metrics (
                        id, run_id, algorithm, distance_km, duration_min,
                        execution_time_ms, details
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s::jsonb)
                    """,
                    (
                        str(uuid.uuid4()),
                        record["run_id"],
                        record["selected_algorithm"],
                        record["total_distance_km"],
                        record["total_duration_min"],
                        record["computation_time_ms"],
                        json.dumps(record["metrics"]),
                    ),
                )
    except Exception:
        # Never hide core algorithm result if DB logging fails during isolated testing
        pass
    finally:
        try:
            conn.close()
        except Exception:
            pass


# ---------------------------------------------------------------------------
# Pydantic Models
# ---------------------------------------------------------------------------

class SolveRequest(BaseModel):
    location_set_id: Optional[str] = Field(default=None, description="UUID of the location set")
    matrix_id: Optional[str] = Field(default=None, description="UUID of the distance/duration matrix")
    depot_id: str = Field(..., description="ID of the depot location")
    location_ids: List[str] = Field(..., description="Ordered IDs matching matrix rows and columns")
    distance_matrix: List[List[float]] = Field(..., description="n x n road distance matrix (km)")
    duration_matrix: List[List[float]] = Field(..., description="n x n road duration matrix (minutes)")
    algorithm: str = Field("nearest_neighbor_2opt", description="nearest_neighbor or nearest_neighbor_2opt")
    objective: str = Field("distance", description="Optimization objective: distance")
    route_type: str = Field("closed", description="Route type: closed")
    user_id: Optional[str] = Field(default=None, description="Optional authenticated user ID (internal gateway use)")

    @field_validator("algorithm")
    @classmethod
    def validate_algorithm(cls, v: str) -> str:
        if v not in ("nearest_neighbor", "nearest_neighbor_2opt"):
            raise ValueError('algorithm must be "nearest_neighbor" or "nearest_neighbor_2opt"')
        return v

    @field_validator("objective")
    @classmethod
    def validate_objective(cls, v: str) -> str:
        if v != "distance":
            raise ValueError('objective must be "distance" in initial release')
        return v

    @field_validator("route_type")
    @classmethod
    def validate_route_type(cls, v: str) -> str:
        if v != "closed":
            raise ValueError('route_type must be "closed" in initial release')
        return v


class RouteLeg(BaseModel):
    sequence: int
    from_id: str
    to_id: str
    distance_km: float
    duration_min: float


class SolveResponse(BaseModel):
    run_id: str
    status: str
    location_set_id: Optional[str] = None
    matrix_id: Optional[str] = None
    depot_id: str
    selected_algorithm: str
    objective: str = "distance"
    route_type: str = "closed"
    route: List[str]
    initial_distance_km: float
    improved_distance_km: float
    total_distance_km: float
    total_duration_min: float
    computation_time_ms: float
    improvement_percentage: float
    two_opt_iterations: int
    feasible: bool
    metrics: Dict[str, Any]
    legs: List[RouteLeg]
    timestamps: Dict[str, str]


# ---------------------------------------------------------------------------
# Validation & Core Algorithms
# ---------------------------------------------------------------------------

def validate_inputs(
    depot_id: str,
    location_ids: List[str],
    distance_matrix: List[List[float]],
    duration_matrix: List[List[float]],
) -> None:
    n = len(location_ids)
    if n < MIN_LOCATIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"At least {MIN_LOCATIONS} locations are required (including depot).",
        )
    if n > MAX_LOCATIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"At most {MAX_LOCATIONS} locations are allowed (including depot).",
        )
    if len(set(location_ids)) != n:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Duplicate location IDs are not allowed in location_ids.",
        )
    if depot_id not in location_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="depot_id must be present in location_ids.",
        )
    if len(distance_matrix) != n or any(len(row) != n for row in distance_matrix):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"distance_matrix must be a square {n}x{n} matrix matching location_ids.",
        )
    if len(duration_matrix) != n or any(len(row) != n for row in duration_matrix):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"duration_matrix must be a square {n}x{n} matrix matching location_ids.",
        )
    for i in range(n):
        for j in range(n):
            d = distance_matrix[i][j]
            t = duration_matrix[i][j]
            if d is None or t is None or not math.isfinite(d) or not math.isfinite(t):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Matrix contains non-finite or unreachable value at ({i}, {j}).",
                )
            if d < 0 or t < 0:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Matrix contains negative value at ({i}, {j}).",
                )


def compute_route_cost(
    route: List[str],
    matrix: List[List[float]],
    idx_map: Dict[str, int],
) -> float:
    total = 0.0
    for i in range(len(route) - 1):
        total += float(matrix[idx_map[route[i]]][idx_map[route[i + 1]]])
    return total


def compute_route_legs(
    route: List[str],
    distance_matrix: List[List[float]],
    duration_matrix: List[List[float]],
    idx_map: Dict[str, int],
) -> List[RouteLeg]:
    legs: List[RouteLeg] = []
    for i in range(len(route) - 1):
        u, v = route[i], route[i + 1]
        ui, vi = idx_map[u], idx_map[v]
        legs.append(
            RouteLeg(
                sequence=i + 1,
                from_id=u,
                to_id=v,
                distance_km=round(float(distance_matrix[ui][vi]), 3),
                duration_min=round(float(duration_matrix[ui][vi]), 2),
            )
        )
    return legs


def validate_closed_route(route: List[str], depot_id: str, location_ids: List[str]) -> bool:
    if len(route) != len(location_ids) + 1:
        return False
    if route[0] != depot_id or route[-1] != depot_id:
        return False
    middle = route[1:-1]
    expected_non_depot = {loc for loc in location_ids if loc != depot_id}
    return len(middle) == len(expected_non_depot) and set(middle) == expected_non_depot


def nearest_neighbor(
    depot_id: str,
    location_ids: List[str],
    distance_matrix: List[List[float]],
    idx_map: Dict[str, int],
) -> Tuple[List[str], float]:
    """Build a closed TSP tour starting and ending at depot_id using Nearest Neighbor."""
    unvisited = [loc for loc in location_ids if loc != depot_id]
    route = [depot_id]
    current = depot_id

    while unvisited:
        cur_idx = idx_map[current]
        # Pick closest unvisited node (stable tie-break by location_ids order)
        nearest_id = min(unvisited, key=lambda cand: float(distance_matrix[cur_idx][idx_map[cand]]))
        route.append(nearest_id)
        unvisited.remove(nearest_id)
        current = nearest_id

    # Close the tour back at the depot
    route.append(depot_id)
    total_distance = compute_route_cost(route, distance_matrix, idx_map)
    return route, total_distance


def two_opt(
    initial_route: List[str],
    distance_matrix: List[List[float]],
    idx_map: Dict[str, int],
    max_iterations: int = MAX_TWO_OPT_ITERATIONS,
) -> Tuple[List[str], float, int]:
    """2-Opt local search with best-improvement passes.

    Recomputing the full candidate tour cost guarantees monotonic non-increasing
    distance even for asymmetric real-world road matrices.
    """
    best_route = list(initial_route)
    best_distance = compute_route_cost(best_route, distance_matrix, idx_map)

    if len(best_route) <= 4:
        # 2 or 3 locations -> no non-trivial 2-opt swap keeping depot fixed
        return best_route, best_distance, 0

    iterations = 0
    improved = True

    while improved and iterations < max_iterations:
        improved = False
        best_candidate_route = best_route
        best_candidate_distance = best_distance

        # Indices 1 .. len-2 are non-depot stops; depot stays at 0 and len-1
        last_stop = len(best_route) - 1
        for i in range(1, last_stop - 1):
            for j in range(i + 1, last_stop):
                candidate = best_route[:i] + best_route[i : j + 1][::-1] + best_route[j + 1 :]
                cand_dist = compute_route_cost(candidate, distance_matrix, idx_map)
                if cand_dist < best_candidate_distance - EPS:
                    best_candidate_distance = cand_dist
                    best_candidate_route = candidate
                    improved = True

        if improved:
            best_route = best_candidate_route
            best_distance = best_candidate_distance
            iterations += 1

    return best_route, best_distance, iterations


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/health", tags=["health"])
async def health():
    conn = _get_pg_conn()
    db_ok = False
    if conn is not None:
        db_ok = True
        conn.close()
    return {
        "status": "ok",
        "service": "optimization",
        "version": "1.0.0",
        "database_connected": db_ok,
        "timestamp": _utc_now_iso(),
    }


@app.post("/api/v1/optimization/solve", response_model=SolveResponse, tags=["optimization"])
async def solve(request: SolveRequest):
    started_at = _utc_now_iso()
    t0 = time.perf_counter()

    validate_inputs(
        depot_id=request.depot_id,
        location_ids=request.location_ids,
        distance_matrix=request.distance_matrix,
        duration_matrix=request.duration_matrix,
    )

    idx_map = {loc_id: i for i, loc_id in enumerate(request.location_ids)}

    nn_route, nn_dist = nearest_neighbor(
        depot_id=request.depot_id,
        location_ids=request.location_ids,
        distance_matrix=request.distance_matrix,
        idx_map=idx_map,
    )

    if request.algorithm == "nearest_neighbor":
        final_route = nn_route
        final_dist = nn_dist
        two_opt_iters = 0
    else:
        final_route, final_dist, two_opt_iters = two_opt(
            initial_route=nn_route,
            distance_matrix=request.distance_matrix,
            idx_map=idx_map,
        )

    elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)
    total_duration = compute_route_cost(final_route, request.duration_matrix, idx_map)
    legs = compute_route_legs(final_route, request.distance_matrix, request.duration_matrix, idx_map)
    feasible = validate_closed_route(final_route, request.depot_id, request.location_ids)

    improvement_pct = 0.0
    if nn_dist > EPS:
        improvement_pct = round(max(0.0, (nn_dist - final_dist) / nn_dist * 100.0), 2)

    completed_at = _utc_now_iso()
    run_id = str(uuid.uuid4())

    metrics = {
        "initial_distance_km": round(nn_dist, 3),
        "improved_distance_km": round(final_dist, 3),
        "total_distance_km": round(final_dist, 3),
        "total_duration_min": round(total_duration, 2),
        "computation_time_ms": elapsed_ms,
        "improvement_percentage": improvement_pct,
        "two_opt_iterations": two_opt_iters,
        "feasible": feasible,
        "stop_count": len(request.location_ids),
    }

    response_payload = {
        "run_id": run_id,
        "status": "completed",
        "location_set_id": request.location_set_id,
        "matrix_id": request.matrix_id,
        "depot_id": request.depot_id,
        "selected_algorithm": request.algorithm,
        "objective": request.objective,
        "route_type": request.route_type,
        "route": final_route,
        "initial_distance_km": round(nn_dist, 3),
        "improved_distance_km": round(final_dist, 3),
        "total_distance_km": round(final_dist, 3),
        "total_duration_min": round(total_duration, 2),
        "computation_time_ms": elapsed_ms,
        "improvement_percentage": improvement_pct,
        "two_opt_iterations": two_opt_iters,
        "feasible": feasible,
        "metrics": metrics,
        "legs": [leg.model_dump() for leg in legs],
        "timestamps": {
            "started_at": started_at,
            "completed_at": completed_at,
        },
        "location_ids": request.location_ids,
    }

    _persist_run(response_payload, user_id=request.user_id)
    return SolveResponse(**{k: v for k, v in response_payload.items() if k != "location_ids"})


@app.get("/api/v1/optimization/runs/{run_id}", tags=["optimization"])
async def get_run(run_id: str):
    if run_id in _RUN_CACHE:
        cached = _RUN_CACHE[run_id]
        return {k: v for k, v in cached.items() if k != "location_ids"}

    conn = _get_pg_conn()
    if conn is not None:
        try:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT id, status, location_set_id, matrix_id, depot_id, algorithm,
                           optimal_sequence, total_distance_km, total_duration_min,
                           computed_distance_km, run_time_ms, metrics, created_at
                    FROM optimization.optimization_runs
                    WHERE id = %s
                    """,
                    (run_id,),
                )
                row = cur.fetchone()
                if row:
                    metrics = row[11] if isinstance(row[11], dict) else json.loads(row[11] or "{}")
                    return {
                        "run_id": str(row[0]),
                        "status": row[1],
                        "location_set_id": str(row[2]) if row[2] else None,
                        "matrix_id": str(row[3]) if row[3] else None,
                        "depot_id": row[4],
                        "selected_algorithm": row[5],
                        "route": row[6],
                        "total_distance_km": float(row[7] or 0),
                        "total_duration_min": float(row[8] or 0),
                        "initial_distance_km": float(row[9] or 0),
                        "computation_time_ms": float(row[10] or 0),
                        "metrics": metrics,
                        "created_at": row[12].isoformat() if row[12] else None,
                    }
        except Exception:
            pass
        finally:
            conn.close()

    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Optimization run not found")
