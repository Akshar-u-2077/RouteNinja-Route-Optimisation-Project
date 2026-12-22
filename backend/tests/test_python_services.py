import math
import pytest
from fastapi.testclient import TestClient

from backend.services.optimization.app import app as opt_app, nearest_neighbor, two_opt, compute_route_cost, validate_closed_route
from backend.services.intelligence.app import app as int_app

opt_client = TestClient(opt_app)
int_client = TestClient(int_app)


SAMPLE_IDS = ["depot", "A", "B", "C", "D"]
# Crossing-heavy symmetric matrix where 2-opt improves over NN
SAMPLE_DIST = [
    [0.0, 2.0, 9.0, 10.0, 3.0],
    [2.0, 0.0, 6.0, 4.0, 3.0],
    [9.0, 6.0, 0.0, 8.0, 5.0],
    [10.0, 4.0, 8.0, 0.0, 6.0],
    [3.0, 3.0, 5.0, 6.0, 0.0],
]
SAMPLE_DUR = [[d * 2.5 for d in row] for row in SAMPLE_DIST]


def test_optimization_health():
    r = opt_client.get("/health")
    assert r.status_code == 200
    assert r.json()["service"] == "optimization"


def test_nearest_neighbor_closed_tour_invariants():
    idx_map = {loc: i for i, loc in enumerate(SAMPLE_IDS)}
    route, dist = nearest_neighbor("depot", SAMPLE_IDS, SAMPLE_DIST, idx_map)
    assert route[0] == "depot"
    assert route[-1] == "depot"
    assert validate_closed_route(route, "depot", SAMPLE_IDS)
    assert math.isclose(dist, compute_route_cost(route, SAMPLE_DIST, idx_map), rel_tol=1e-9)


def test_two_opt_never_worsens_nn():
    r_nn = opt_client.post("/api/v1/optimization/solve", json={
        "depot_id": "depot",
        "location_ids": SAMPLE_IDS,
        "distance_matrix": SAMPLE_DIST,
        "duration_matrix": SAMPLE_DUR,
        "algorithm": "nearest_neighbor",
    })
    r_2opt = opt_client.post("/api/v1/optimization/solve", json={
        "depot_id": "depot",
        "location_ids": SAMPLE_IDS,
        "distance_matrix": SAMPLE_DIST,
        "duration_matrix": SAMPLE_DUR,
        "algorithm": "nearest_neighbor_2opt",
    })
    assert r_nn.status_code == 200
    assert r_2opt.status_code == 200
    nn = r_nn.json()
    t2 = r_2opt.json()
    assert t2["total_distance_km"] <= nn["total_distance_km"] + 1e-6
    assert t2["feasible"] is True
    assert validate_closed_route(t2["route"], "depot", SAMPLE_IDS)
    assert len(t2["legs"]) == len(SAMPLE_IDS)
    assert t2["timestamps"]["started_at"].endswith("Z")

    # Check run retrieval
    r_get = opt_client.get(f"/api/v1/optimization/runs/{t2['run_id']}")
    assert r_get.status_code == 200
    assert r_get.json()["run_id"] == t2["run_id"]


def test_optimization_supports_50_locations():
    ids = [f"loc_{i}" for i in range(50)]
    dist = [[0.0 if i == j else float(abs(i - j) + ((i * 7 + j * 3) % 5)) for j in range(50)] for i in range(50)]
    dur = [[d * 2.0 for d in row] for row in dist]
    r = opt_client.post("/api/v1/optimization/solve", json={
        "depot_id": "loc_0",
        "location_ids": ids,
        "distance_matrix": dist,
        "duration_matrix": dur,
        "algorithm": "nearest_neighbor_2opt",
    })
    assert r.status_code == 200
    data = r.json()
    assert data["feasible"] is True
    assert len(data["route"]) == 51
    assert data["route"][0] == "loc_0" and data["route"][-1] == "loc_0"


def test_optimization_rejects_invalid_inputs():
    # Too few locations
    r1 = opt_client.post("/api/v1/optimization/solve", json={
        "depot_id": "d",
        "location_ids": ["d"],
        "distance_matrix": [[0]],
        "duration_matrix": [[0]],
        "algorithm": "nearest_neighbor",
    })
    assert r1.status_code == 400

    # Duplicate IDs
    r2 = opt_client.post("/api/v1/optimization/solve", json={
        "depot_id": "d",
        "location_ids": ["d", "d"],
        "distance_matrix": [[0, 1], [1, 0]],
        "duration_matrix": [[0, 1], [1, 0]],
        "algorithm": "nearest_neighbor",
    })
    assert r2.status_code == 400

    # Missing depot
    r3 = opt_client.post("/api/v1/optimization/solve", json={
        "depot_id": "missing",
        "location_ids": ["d", "a"],
        "distance_matrix": [[0, 1], [1, 0]],
        "duration_matrix": [[0, 1], [1, 0]],
        "algorithm": "nearest_neighbor",
    })
    assert r3.status_code == 400

    # Dimension mismatch
    r4 = opt_client.post("/api/v1/optimization/solve", json={
        "depot_id": "d",
        "location_ids": ["d", "a", "b"],
        "distance_matrix": [[0, 1], [1, 0]],
        "duration_matrix": [[0, 1], [1, 0]],
        "algorithm": "nearest_neighbor",
    })
    assert r4.status_code == 400


def test_intelligence_explanations_and_comparison():
    r_exp = int_client.post("/api/v1/intelligence/explanations", json={
        "algorithm": "nearest_neighbor_2opt",
        "route": ["depot", "A", "C", "B", "D", "depot"],
        "metrics": {
            "initial_distance_km": 28.0,
            "total_distance_km": 25.0,
            "total_duration_min": 62.5,
            "improvement_percentage": 10.71,
            "two_opt_iterations": 2,
            "computation_time_ms": 0.4,
        },
        "locations": [{"id": x, "name": f"Stop {x}"} for x in SAMPLE_IDS],
        "legs": [{"sequence": 1, "from_id": "depot", "to_id": "A", "distance_km": 2.0, "duration_min": 5.0}],
    })
    assert r_exp.status_code == 200
    assert "2-Opt" in r_exp.json()["summary"]
    assert len(r_exp.json()["reasons"]) >= 3

    r_cmp = int_client.post("/api/v1/intelligence/comparisons", json={
        "depot_id": "depot",
        "location_ids": SAMPLE_IDS,
        "distance_matrix": SAMPLE_DIST,
        "duration_matrix": SAMPLE_DUR,
        "algorithm_route": ["depot", "A", "C", "B", "D", "depot"],
        "human_route": ["depot", "C", "B", "A", "D", "depot"],
    })
    assert r_cmp.status_code == 200
    assert "difference" in r_cmp.json()
    assert r_cmp.json()["human"]["total_distance_km"] > 0


def test_intelligence_vehicle_analysis():
    r = int_client.post("/api/v1/intelligence/vehicle-analysis", json={
        "distance_km": 60.0,
        "duration_min": 120.0,
        "vehicle_name": "Delivery Van",
        "vehicle_type": "diesel",
        "efficiency": 15.0,
        "fuel_price_inr": 90.0,
    })
    assert r.status_code == 200
    data = r.json()
    assert math.isclose(data["consumption"], 4.0)
    assert math.isclose(data["estimated_cost_inr"], 360.0)
    assert data["consumption_unit"] == "litres"

    # Zero efficiency rejected
    r_bad = int_client.post("/api/v1/intelligence/vehicle-analysis", json={
        "distance_km": 60.0,
        "vehicle_type": "diesel",
        "efficiency": 0,
        "fuel_price_inr": 90.0,
    })
    assert r_bad.status_code == 400
