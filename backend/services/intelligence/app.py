"""Intelligence microservice — Module 3 (Bhaskar S).

Responsibilities:
- Rule-based route explanations grounded in actual metrics & sequence
- Route alternatives generated via Optimization Service (NN vs NN + 2-Opt)
- Human-versus-algorithm route comparison using actual road matrices
- User-triggered what-if simulations (add/remove stop or change depot)
- Vehicle fuel/energy & INR operating-cost analysis using user-supplied inputs
- Persistent retrieval endpoint for Module 4 route-selection callback

Never fabricates traffic, road safety, CO2 emissions, or unmeasured conditions.
Base path: /api/v1/intelligence
"""

from __future__ import annotations

import json
import math
import os
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

load_dotenv(os.path.join(os.path.dirname(__file__), "..", "..", ".env"))

DATABASE_URL = os.getenv("DATABASE_URL")
GEOSPATIAL_SERVICE_URL = os.getenv("GEOSPATIAL_SERVICE_URL", "http://localhost:8001")
OPTIMIZATION_SERVICE_URL = os.getenv("OPTIMIZATION_SERVICE_URL", "http://localhost:8002")

app = FastAPI(
    title="RouteNinja Intelligence Service",
    description="Explainable route insights, alternatives, comparisons, simulations, and vehicle cost analysis",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory fallback stores for isolated tests
_SIMULATIONS: Dict[str, Dict[str, Any]] = {}
_STORED_ROUTES: Dict[str, Dict[str, Any]] = {}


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


def _store_selected_route(record: Dict[str, Any]) -> str:
    route_id = record.get("selected_route_id") or str(uuid.uuid4())
    record["selected_route_id"] = route_id
    _STORED_ROUTES[route_id] = record

    conn = _get_pg_conn()
    if conn is None:
        return route_id
    try:
        with conn:
            with conn.cursor() as cur:
                def _u(v: Optional[str]) -> Optional[str]:
                    if not v:
                        return None
                    try:
                        return str(uuid.UUID(v))
                    except Exception:
                        return None

                cur.execute(
                    """
                    INSERT INTO intelligence.stored_routes (
                        id, run_id, location_set_id, simulation_id,
                        source_type, name, algorithm, route_sequence,
                        locations, geometry, metrics
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s::jsonb, %s::jsonb, %s::jsonb, %s::jsonb)
                    ON CONFLICT (id) DO NOTHING
                    """,
                    (
                        route_id,
                        _u(record.get("run_id")),
                        _u(record.get("location_set_id")),
                        _u(record.get("simulation_id")),
                        record.get("source_type", "alternative"),
                        record.get("name", "Optimized Route"),
                        record.get("algorithm", "nearest_neighbor_2opt"),
                        json.dumps(record.get("route", [])),
                        json.dumps(record.get("locations", [])),
                        json.dumps(record.get("geometry")) if record.get("geometry") is not None else None,
                        json.dumps(record.get("metrics", {})),
                    ),
                )
    except Exception:
        pass
    finally:
        try:
            conn.close()
        except Exception:
            pass
    return route_id


def _calc_route_metrics_from_matrices(
    route: List[str],
    location_ids: List[str],
    distance_matrix: List[List[float]],
    duration_matrix: List[List[float]],
) -> tuple[float, float, List[Dict[str, Any]]]:
    idx_map = {loc_id: i for i, loc_id in enumerate(location_ids)}
    total_dist = 0.0
    total_dur = 0.0
    legs = []
    for i in range(len(route) - 1):
        u, v = route[i], route[i + 1]
        if u not in idx_map or v not in idx_map:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unknown location ID in route: {u if u not in idx_map else v}",
            )
        ui, vi = idx_map[u], idx_map[v]
        d = float(distance_matrix[ui][vi])
        t = float(duration_matrix[ui][vi])
        total_dist += d
        total_dur += t
        legs.append({
            "sequence": i + 1,
            "from_id": u,
            "to_id": v,
            "distance_km": round(d, 3),
            "duration_min": round(t, 2),
        })
    return round(total_dist, 3), round(total_dur, 2), legs


# ---------------------------------------------------------------------------
# Pydantic Models
# ---------------------------------------------------------------------------

class ExplanationRequest(BaseModel):
    run_id: Optional[str] = None
    location_set_id: Optional[str] = None
    algorithm: str = "nearest_neighbor_2opt"
    route: List[str]
    metrics: Dict[str, Any] = Field(default_factory=dict)
    locations: List[Dict[str, Any]] = Field(default_factory=list)
    legs: List[Dict[str, Any]] = Field(default_factory=list)


class AlternativesRequest(BaseModel):
    location_set_id: Optional[str] = None
    matrix_id: Optional[str] = None
    depot_id: str
    location_ids: List[str]
    distance_matrix: List[List[float]]
    duration_matrix: List[List[float]]
    locations: List[Dict[str, Any]] = Field(default_factory=list)
    geometry_by_algorithm: Optional[Dict[str, Any]] = None


class ComparisonRequest(BaseModel):
    run_id: Optional[str] = None
    location_set_id: Optional[str] = None
    depot_id: str
    location_ids: List[str]
    distance_matrix: List[List[float]]
    duration_matrix: List[List[float]]
    algorithm_route: List[str]
    human_route: List[str]
    algorithm_name: str = "nearest_neighbor_2opt"
    locations: List[Dict[str, Any]] = Field(default_factory=list)


class SimulationRequest(BaseModel):
    name: Optional[str] = "What-If Simulation"
    original_run_id: Optional[str] = None
    original_metrics: Dict[str, Any] = Field(default_factory=dict)
    original_route: List[str] = Field(default_factory=list)
    depot_id: str
    locations: List[Dict[str, Any]] = Field(
        ...,
        description="Updated full list of locations (with id/name/address and optional lat/lon)",
    )
    algorithm: str = "nearest_neighbor_2opt"
    change_summary: str = "Updated stop list or depot"


class VehicleAnalysisRequest(BaseModel):
    distance_km: float = Field(..., ge=0)
    duration_min: Optional[float] = Field(default=None, ge=0)
    vehicle_name: Optional[str] = "Vehicle"
    vehicle_type: str = "petrol"
    efficiency: Optional[float] = Field(default=None, description="km per litre (or km per kWh for electric)")
    fuel_price_inr: Optional[float] = Field(default=None, description="INR per litre (or INR per kWh for electric)")


# ---------------------------------------------------------------------------
# Health
# ---------------------------------------------------------------------------

@app.get("/health", tags=["health"])
async def health():
    return {
        "status": "ok",
        "service": "intelligence",
        "version": "1.0.0",
        "timestamp": _utc_now_iso(),
    }


# ---------------------------------------------------------------------------
# Explanations (Rule-Based, Grounded in Actual Metrics)
# ---------------------------------------------------------------------------

@app.post("/api/v1/intelligence/explanations", tags=["intelligence"])
async def generate_explanation(request: ExplanationRequest):
    name_map = {str(loc.get("id")): loc.get("name") or str(loc.get("id")) for loc in request.locations}
    route_names = [name_map.get(rid, rid) for rid in request.route]

    total_dist = float(request.metrics.get("total_distance_km", 0.0))
    total_dur = float(request.metrics.get("total_duration_min", 0.0))
    initial_dist = float(request.metrics.get("initial_distance_km", total_dist))
    improvement_pct = float(request.metrics.get("improvement_percentage", 0.0))
    two_opt_iters = int(request.metrics.get("two_opt_iterations", 0))
    comp_ms = float(request.metrics.get("computation_time_ms", 0.0))

    stop_count = max(0, len(request.route) - 1)
    delivery_count = max(0, stop_count - 1)
    algo_label = (
        "Nearest Neighbor + 2-Opt Local Search"
        if request.algorithm == "nearest_neighbor_2opt"
        else "Nearest Neighbor Heuristic"
    )

    reasons: List[str] = [
        f"Uses {algo_label} starting and ending at depot \"{route_names[0] if route_names else 'Depot'}\" to form a closed TSP tour across {delivery_count} delivery stop(s).",
        f"Optimizes road-network distance from the OSRM distance matrix (not straight-line distance), totalling {total_dist:.2f} km and approximately {total_dur:.1f} min.",
    ]

    if request.algorithm == "nearest_neighbor_2opt":
        if improvement_pct > 0:
            saved_km = max(0.0, initial_dist - total_dist)
            reasons.append(
                f"2-Opt local search ran {two_opt_iters} improvement pass(es), cutting {saved_km:.2f} km ({improvement_pct:.2f}%) compared to the initial Nearest Neighbor route ({initial_dist:.2f} km)."
            )
        else:
            reasons.append(
                f"2-Opt local search checked candidate edge reversals after Nearest Neighbor ({initial_dist:.2f} km) and found no shorter closed tour for this stop set."
            )
    else:
        reasons.append(
            "Nearest Neighbor greedily visits the closest unvisited stop at each step. Running NN + 2-Opt may further reduce total road distance by uncrossing longer segments."
        )

    longest_leg = None
    shortest_leg = None
    if request.legs:
        longest_leg = max(request.legs, key=lambda l: float(l.get("distance_km", 0)))
        shortest_leg = min(request.legs, key=lambda l: float(l.get("distance_km", 0)))
        reasons.append(
            f"Longest leg: {name_map.get(longest_leg['from_id'], longest_leg['from_id'])} → "
            f"{name_map.get(longest_leg['to_id'], longest_leg['to_id'])} "
            f"({float(longest_leg['distance_km']):.2f} km, {float(longest_leg['duration_min']):.1f} min)."
        )

    reasons.append(f"Computation finished in {comp_ms:.2f} ms.")

    limitations = [
        "Calculated from static OSRM road-network distances and durations.",
        "Live traffic, time windows, vehicle capacity, and route risk are excluded from the initial release.",
    ]

    summary = (
        f"{algo_label} produced a feasible closed tour of {total_dist:.2f} km "
        f"({total_dur:.1f} min) visiting {delivery_count} delivery stop(s)."
    )

    return {
        "run_id": request.run_id,
        "location_set_id": request.location_set_id,
        "algorithm": request.algorithm,
        "summary": summary,
        "reasons": reasons,
        "route_sequence_named": route_names,
        "longest_leg": longest_leg,
        "shortest_leg": shortest_leg,
        "limitations": limitations,
        "metrics": {
            "total_distance_km": total_dist,
            "total_duration_min": total_dur,
            "initial_distance_km": initial_dist,
            "improvement_percentage": improvement_pct,
            "two_opt_iterations": two_opt_iters,
            "computation_time_ms": comp_ms,
        },
        "generated_at": _utc_now_iso(),
    }


# ---------------------------------------------------------------------------
# Alternatives (Calls Module 2 Optimization Service)
# ---------------------------------------------------------------------------

@app.post("/api/v1/intelligence/alternatives", tags=["intelligence"])
async def generate_alternatives(request: AlternativesRequest):
    alternatives: List[Dict[str, Any]] = []
    algorithms = [
        ("nearest_neighbor", "Nearest Neighbor (Baseline Greedy)"),
        ("nearest_neighbor_2opt", "Nearest Neighbor + 2-Opt (Distance Optimized)"),
    ]

    async with httpx.AsyncClient(timeout=20.0) as client:
        for algo_key, label in algorithms:
            try:
                resp = await client.post(
                    f"{OPTIMIZATION_SERVICE_URL}/api/v1/optimization/solve",
                    json={
                        "location_set_id": request.location_set_id,
                        "matrix_id": request.matrix_id,
                        "depot_id": request.depot_id,
                        "location_ids": request.location_ids,
                        "distance_matrix": request.distance_matrix,
                        "duration_matrix": request.duration_matrix,
                        "algorithm": algo_key,
                        "objective": "distance",
                        "route_type": "closed",
                    },
                )
                resp.raise_for_status()
                opt_data = resp.json()
            except httpx.HTTPError as exc:
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail=f"Optimization service error while generating alternatives: {exc}",
                ) from exc

            selected_route_id = _store_selected_route({
                "run_id": opt_data["run_id"],
                "location_set_id": request.location_set_id,
                "source_type": "alternative",
                "name": label,
                "algorithm": algo_key,
                "route": opt_data["route"],
                "locations": request.locations,
                "geometry": (request.geometry_by_algorithm or {}).get(algo_key),
                "metrics": opt_data["metrics"],
            })

            alternatives.append({
                "selected_route_id": selected_route_id,
                "run_id": opt_data["run_id"],
                "label": label,
                "algorithm": algo_key,
                "objective": "distance",
                "route": opt_data["route"],
                "legs": opt_data["legs"],
                "metrics": opt_data["metrics"],
                "is_recommended": False,
            })

    if alternatives:
        best = min(alternatives, key=lambda a: float(a["metrics"]["total_distance_km"]))
        best["is_recommended"] = True
        best_dist = float(best["metrics"]["total_distance_km"])
        for alt in alternatives:
            alt["distance_delta_vs_best_km"] = round(
                float(alt["metrics"]["total_distance_km"]) - best_dist, 3
            )

    return {
        "location_set_id": request.location_set_id,
        "alternatives": alternatives,
        "note": "Alternatives reflect the implemented road-distance algorithms (NN and NN + 2-Opt), not separate multi-objective solvers.",
        "generated_at": _utc_now_iso(),
    }


# ---------------------------------------------------------------------------
# Human vs Algorithm Comparison
# ---------------------------------------------------------------------------

@app.post("/api/v1/intelligence/comparisons", tags=["intelligence"])
async def compare_routes(request: ComparisonRequest):
    expected_non_depot = {loc for loc in request.location_ids if loc != request.depot_id}

    # Validate human route strictly
    hr = request.human_route
    if len(hr) < 2 or hr[0] != request.depot_id or hr[-1] != request.depot_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Human route must start and end at the depot.",
        )
    human_middle = hr[1:-1]
    if len(human_middle) != len(expected_non_depot) or set(human_middle) != expected_non_depot:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Human route must visit every non-depot location exactly once.",
        )

    algo_dist, algo_dur, algo_legs = _calc_route_metrics_from_matrices(
        request.algorithm_route,
        request.location_ids,
        request.distance_matrix,
        request.duration_matrix,
    )
    human_dist, human_dur, human_legs = _calc_route_metrics_from_matrices(
        request.human_route,
        request.location_ids,
        request.distance_matrix,
        request.duration_matrix,
    )

    dist_diff_km = round(human_dist - algo_dist, 3)  # positive => algorithm is shorter
    dur_diff_min = round(human_dur - algo_dur, 2)    # positive => algorithm is faster
    pct_diff = round((dist_diff_km / human_dist) * 100.0, 2) if human_dist > 0 else 0.0

    if dist_diff_km > 0.01:
        verdict = f"Algorithm route saves {dist_diff_km:.2f} km ({pct_diff:.2f}%) and {dur_diff_min:.1f} min compared to the manual order."
    elif dist_diff_km < -0.01:
        verdict = f"Manual route is {abs(dist_diff_km):.2f} km shorter than the {request.algorithm_name} heuristic result."
    else:
        verdict = "Manual route and algorithm route have the same road distance."

    return {
        "comparison_id": str(uuid.uuid4()),
        "run_id": request.run_id,
        "location_set_id": request.location_set_id,
        "algorithm": {
            "name": request.algorithm_name,
            "route": request.algorithm_route,
            "total_distance_km": algo_dist,
            "total_duration_min": algo_dur,
            "legs": algo_legs,
        },
        "human": {
            "route": request.human_route,
            "total_distance_km": human_dist,
            "total_duration_min": human_dur,
            "legs": human_legs,
        },
        "difference": {
            "distance_saved_km": dist_diff_km,
            "duration_saved_min": dur_diff_min,
            "percentage_saved": pct_diff,
        },
        "verdict": verdict,
        "compared_at": _utc_now_iso(),
    }


# ---------------------------------------------------------------------------
# What-If Simulations (Re-requests matrices from Module 1 & re-solves Module 2)
# ---------------------------------------------------------------------------

@app.post("/api/v1/intelligence/simulations", tags=["intelligence"])
async def run_simulation(request: SimulationRequest):
    if len(request.locations) < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Simulation requires at least 2 locations (including depot).",
        )
    if len(request.locations) > 50:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Simulation supports at most 50 locations (including depot).",
        )

    # Ensure every location has coordinates; geocode any missing via Geospatial Service
    resolved_locations: List[Dict[str, Any]] = []
    async with httpx.AsyncClient(timeout=25.0) as client:
        for idx, loc in enumerate(request.locations):
            loc_id = str(loc.get("id") or f"sim_{idx + 1}_{uuid.uuid4().hex[:6]}")
            lat = loc.get("latitude")
            lon = loc.get("longitude")
            name = loc.get("name") or f"Stop {idx + 1}"
            address = loc.get("address") or name

            if lat is None or lon is None:
                try:
                    geo_resp = await client.post(
                        f"{GEOSPATIAL_SERVICE_URL}/api/v1/geocode",
                        json={"address": address},
                    )
                    geo_resp.raise_for_status()
                    geo = geo_resp.json()
                    lat = geo["latitude"]
                    lon = geo["longitude"]
                except httpx.HTTPError as exc:
                    raise HTTPException(
                        status_code=status.HTTP_502_BAD_GATEWAY,
                        detail=f"Failed to geocode simulation location '{name}': {exc}",
                    ) from exc

            resolved_locations.append({
                "id": loc_id,
                "name": name,
                "address": address,
                "latitude": float(lat),
                "longitude": float(lon),
            })

        # Ensure depot_id exists in updated locations
        loc_ids = [l["id"] for l in resolved_locations]
        depot_id = request.depot_id if request.depot_id in loc_ids else loc_ids[0]

        # Re-request fresh road matrix from Module 1 Geospatial Service
        try:
            mat_resp = await client.post(
                f"{GEOSPATIAL_SERVICE_URL}/api/v1/matrices/resolve",
                json={"locations": resolved_locations, "profile": "driving"},
            )
            mat_resp.raise_for_status()
            mat = mat_resp.json()
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Geospatial matrix generation failed during simulation: {exc}",
            ) from exc

        # Re-solve via Module 2 Optimization Service
        try:
            opt_resp = await client.post(
                f"{OPTIMIZATION_SERVICE_URL}/api/v1/optimization/solve",
                json={
                    "location_set_id": mat.get("location_set_id"),
                    "matrix_id": mat.get("matrix_id"),
                    "depot_id": depot_id,
                    "location_ids": mat["location_ids"],
                    "distance_matrix": mat["distance_matrix"],
                    "duration_matrix": mat["duration_matrix"],
                    "algorithm": request.algorithm,
                    "objective": "distance",
                    "route_type": "closed",
                },
            )
            opt_resp.raise_for_status()
            opt = opt_resp.json()
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Optimization service failed during simulation: {exc}",
            ) from exc

        # Optionally fetch updated road geometry for the simulated route
        geometry = None
        loc_map = {l["id"]: l for l in resolved_locations}
        ordered_points = [
            {"latitude": loc_map[rid]["latitude"], "longitude": loc_map[rid]["longitude"]}
            for rid in opt["route"]
            if rid in loc_map
        ]
        try:
            geom_resp = await client.post(
                f"{GEOSPATIAL_SERVICE_URL}/api/v1/route/geometry",
                json={"locations": ordered_points, "profile": "driving"},
            )
            if geom_resp.status_code == 200:
                geometry = geom_resp.json()
        except Exception:
            pass

    simulation_id = str(uuid.uuid4())
    orig_dist = float(request.original_metrics.get("total_distance_km", 0.0))
    orig_dur = float(request.original_metrics.get("total_duration_min", 0.0))
    sim_dist = float(opt["metrics"]["total_distance_km"])
    sim_dur = float(opt["metrics"]["total_duration_min"])

    selected_route_id = _store_selected_route({
        "run_id": opt["run_id"],
        "location_set_id": mat.get("location_set_id"),
        "simulation_id": simulation_id,
        "source_type": "simulation",
        "name": request.name or "What-If Simulation",
        "algorithm": request.algorithm,
        "route": opt["route"],
        "locations": resolved_locations,
        "geometry": geometry,
        "metrics": opt["metrics"],
    })

    result_payload = {
        "simulation_id": simulation_id,
        "selected_route_id": selected_route_id,
        "label": "Simulation",
        "name": request.name or "What-If Simulation",
        "change_summary": request.change_summary,
        "original_run_id": request.original_run_id,
        "original_distance_km": round(orig_dist, 3),
        "original_duration_min": round(orig_dur, 2),
        "simulated_run_id": opt["run_id"],
        "depot_id": depot_id,
        "algorithm": request.algorithm,
        "locations": resolved_locations,
        "route": opt["route"],
        "legs": opt["legs"],
        "metrics": opt["metrics"],
        "geometry": geometry,
        "delta": {
            "distance_change_km": round(sim_dist - orig_dist, 3),
            "duration_change_min": round(sim_dur - orig_dur, 2),
        },
        "created_at": _utc_now_iso(),
    }

    _SIMULATIONS[simulation_id] = result_payload
    return result_payload


@app.get("/api/v1/intelligence/simulations/{simulation_id}", tags=["intelligence"])
async def get_simulation(simulation_id: str):
    if simulation_id in _SIMULATIONS:
        return _SIMULATIONS[simulation_id]
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Simulation not found")


# ---------------------------------------------------------------------------
# Vehicle Fuel / Energy & INR Cost Analysis (User-Supplied Inputs)
# ---------------------------------------------------------------------------

@app.post("/api/v1/intelligence/vehicle-analysis", tags=["intelligence"])
async def vehicle_analysis(request: VehicleAnalysisRequest):
    is_electric = request.vehicle_type.lower() == "electric"
    energy_unit = "kWh" if is_electric else "litres"
    eff_unit = "km/kWh" if is_electric else "km/L"
    price_unit = "INR/kWh" if is_electric else "INR/L"

    if request.efficiency is None or not math.isfinite(request.efficiency) or request.efficiency <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Valid positive vehicle efficiency ({eff_unit}) is required.",
        )
    if request.fuel_price_inr is None or not math.isfinite(request.fuel_price_inr) or request.fuel_price_inr < 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Valid non-negative energy/fuel price ({price_unit}) is required.",
        )

    consumption = request.distance_km / request.efficiency
    estimated_cost = consumption * request.fuel_price_inr
    cost_per_km = request.fuel_price_inr / request.efficiency

    return {
        "vehicle_name": request.vehicle_name,
        "vehicle_type": request.vehicle_type,
        "distance_km": round(request.distance_km, 3),
        "duration_min": round(request.duration_min, 2) if request.duration_min is not None else None,
        "efficiency": request.efficiency,
        "efficiency_unit": eff_unit,
        "fuel_price_inr": request.fuel_price_inr,
        "price_unit": price_unit,
        "consumption": round(consumption, 3),
        "consumption_unit": energy_unit,
        "estimated_cost_inr": round(estimated_cost, 2),
        "cost_per_km_inr": round(cost_per_km, 2),
        "currency": "INR",
        "assumptions": [
            f"Consumption = distance_km ({request.distance_km:.2f}) / efficiency ({request.efficiency} {eff_unit}).",
            f"Estimated operating cost = consumption × user-supplied price ({request.fuel_price_inr} {price_unit}).",
            "No live fuel prices, traffic idling, terrain, or CO2 emissions are assumed.",
        ],
        "calculated_at": _utc_now_iso(),
    }


# ---------------------------------------------------------------------------
# Selected Route Retrieval (for Module 4 Route Selection Callback)
# ---------------------------------------------------------------------------

@app.get("/api/v1/intelligence/routes/{selected_route_id}", tags=["intelligence"])
async def get_selected_route(selected_route_id: str):
    if selected_route_id in _STORED_ROUTES:
        return _STORED_ROUTES[selected_route_id]

    conn = _get_pg_conn()
    if conn is not None:
        try:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT id, run_id, location_set_id, simulation_id, source_type,
                           name, algorithm, route_sequence, locations, geometry, metrics, created_at
                    FROM intelligence.stored_routes
                    WHERE id = %s
                    """,
                    (selected_route_id,),
                )
                row = cur.fetchone()
                if row:
                    return {
                        "selected_route_id": str(row[0]),
                        "run_id": str(row[1]) if row[1] else None,
                        "location_set_id": str(row[2]) if row[2] else None,
                        "simulation_id": str(row[3]) if row[3] else None,
                        "source_type": row[4],
                        "name": row[5],
                        "algorithm": row[6],
                        "route": row[7],
                        "locations": row[8],
                        "geometry": row[9],
                        "metrics": row[10],
                        "created_at": row[11].isoformat() if row[11] else None,
                    }
        except Exception:
            pass
        finally:
            conn.close()

    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Selected route not found")
