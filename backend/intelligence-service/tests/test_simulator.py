import pytest
from fastapi.testclient import TestClient
from app.auth import get_current_user_id
from app.main import app


client = TestClient(app)


# Helper for scenario requests
def get_scenario(action, route=None, location_id=None, new_depot_id=None):
    return {
        "original_route": route or ["DEPOT", "A", "B", "DEPOT"],
        "action": action,
        "location_id": location_id,
        "new_depot_id": new_depot_id
    }


# 1. ADD LOCATION
def test_add_location():
    response = client.post(
        "/simulator/",
        json=get_scenario(
            action="add_location",
            location_id="C"
        )
    )

    assert response.status_code == 200

    data = response.json()

    assert data["original_route"] == ["DEPOT", "A", "B", "DEPOT"]
    assert data["simulated_route"] == ["DEPOT", "A", "B", "C", "DEPOT"]
    assert data["status"] == "scenario_prepared"


# 2. REMOVE LOCATION
def test_remove_location():
    response = client.post(
        "/simulator/",
        json=get_scenario(
            action="remove_location",
            location_id="A"
        )
    )

    assert response.status_code == 200

    data = response.json()

    assert data["simulated_route"] == ["DEPOT", "B", "DEPOT"]


# 3. CHANGE DEPOT
def test_change_depot():
    response = client.post(
        "/simulator/",
        json=get_scenario(
            action="change_depot",
            new_depot_id="NEW_DEPOT"
        )
    )

    assert response.status_code == 200

    data = response.json()

    assert data["simulated_route"] == [
        "NEW_DEPOT", "A", "B", "NEW_DEPOT"
    ]


# 4. ORIGINAL ROUTE MUST REMAIN UNCHANGED
def test_original_route_remains_unchanged():
    original_route = ["DEPOT", "A", "B", "DEPOT"]

    response = client.post(
        "/simulator/",
        json=get_scenario(
            action="add_location",
            route=original_route,
            location_id="C"
        )
    )

    assert response.status_code == 200
    assert response.json()["original_route"] == original_route


# 5. ADDING AN EXISTING LOCATION IS REJECTED
def test_add_existing_location_is_rejected():
    response = client.post(
        "/simulator/",
        json=get_scenario(
            action="add_location",
            location_id="A"
        )
    )

    assert response.status_code == 422


# 6. REMOVING A NON-EXISTING LOCATION IS REJECTED
def test_remove_non_existing_location_is_rejected():
    response = client.post(
        "/simulator/",
        json=get_scenario(
            action="remove_location",
            location_id="C"
        )
    )

    assert response.status_code == 422


# 7. REMOVING THE LAST DELIVERY STOP IS REJECTED
def test_removing_last_delivery_stop_is_rejected():
    response = client.post(
        "/simulator/",
        json=get_scenario(
            action="remove_location",
            route=["DEPOT", "A", "DEPOT"],
            location_id="A"
        )
    )

    assert response.status_code == 400


# 8. OPEN ROUTE IS REJECTED
def test_open_route_is_rejected():
    response = client.post(
        "/simulator/",
        json=get_scenario(
            action="add_location",
            route=["DEPOT", "A", "B"],
            location_id="C"
        )
    )

    assert response.status_code == 422


# 9. CHANGE DEPOT REQUIRES NEW DEPOT ID
def test_change_depot_requires_new_depot_id():
    response = client.post(
        "/simulator/",
        json={
            "original_route": ["DEPOT", "A", "B", "DEPOT"],
            "action": "change_depot"
        }
    )

    assert response.status_code == 422


# 10. NEW DEPOT CANNOT BE AN EXISTING DELIVERY STOP
def test_new_depot_cannot_be_delivery_stop():
    response = client.post(
        "/simulator/",
        json=get_scenario(
            action="change_depot",
            new_depot_id="A"
        )
    )

    assert response.status_code == 422


# Helper for comparison requests
def get_comparison(original, simulated):
    return {
        "original_metrics": original,
        "simulated_metrics": simulated
    }


# 11. SUCCESSFUL COMPARISON
def test_simulation_comparison_success():
    original = {
        "total_distance_km": 20,
        "total_duration_min": 55,
        "energy_consumption": 2,
        "energy_unit": "litres",
        "operating_cost_inr": 220
    }

    simulated = {
        "total_distance_km": 15.5,
        "total_duration_min": 42,
        "energy_consumption": 1.55,
        "energy_unit": "litres",
        "operating_cost_inr": 170.5
    }

    response = client.post(
        "/simulator/compare",
        json=get_comparison(original, simulated)
    )

    assert response.status_code == 200

    comparison = response.json()["comparison"]

    assert comparison["distance"]["savings"] == 4.5
    assert comparison["distance"]["improvement_percentage"] == 22.5
    assert comparison["distance"]["status"] == "simulated_better"

    assert comparison["duration"]["savings"] == 13
    assert comparison["duration"]["status"] == "simulated_better"

    assert comparison["energy_consumption"]["savings"] == 0.45
    assert comparison["energy_consumption"]["status"] == "simulated_better"

    assert comparison["operating_cost"]["savings"] == 49.5
    assert comparison["operating_cost"]["status"] == "simulated_better"


# 12. MISSING OPTIONAL METRICS ARE UNAVAILABLE
def test_missing_optional_metrics_are_unavailable():
    original = {
        "total_distance_km": 20,
        "total_duration_min": 55
    }

    simulated = {
        "total_distance_km": 15,
        "total_duration_min": 40
    }

    response = client.post(
        "/simulator/compare",
        json=get_comparison(original, simulated)
    )

    assert response.status_code == 200

    comparison = response.json()["comparison"]

    assert comparison["energy_consumption"]["status"] == "unavailable"
    assert comparison["operating_cost"]["status"] == "unavailable"


# 13. ZERO BASELINE HAS NO IMPROVEMENT PERCENTAGE
def test_zero_baseline_percentage_is_unavailable():
    original = {
        "total_distance_km": 0,
        "total_duration_min": 0
    }

    simulated = {
        "total_distance_km": 10,
        "total_duration_min": 30
    }

    response = client.post(
        "/simulator/compare",
        json=get_comparison(original, simulated)
    )

    assert response.status_code == 200

    comparison = response.json()["comparison"]

    assert comparison["distance"]["savings"] == -10
    assert comparison["distance"]["improvement_percentage"] is None
    assert comparison["distance"]["status"] == "original_better"


# 14. ORIGINAL ROUTE CAN BE BETTER
def test_original_route_can_be_better():
    original = {
        "total_distance_km": 15,
        "total_duration_min": 40
    }

    simulated = {
        "total_distance_km": 20,
        "total_duration_min": 55
    }

    response = client.post(
        "/simulator/compare",
        json=get_comparison(original, simulated)
    )

    assert response.status_code == 200

    comparison = response.json()["comparison"]

    assert comparison["distance"]["status"] == "original_better"
    assert comparison["duration"]["status"] == "original_better"


# 15. EQUAL ROUTE METRICS
def test_equal_route_metrics():
    metrics = {
        "total_distance_km": 20,
        "total_duration_min": 50
    }

    response = client.post(
        "/simulator/compare",
        json=get_comparison(metrics, metrics)
    )

    assert response.status_code == 200

    comparison = response.json()["comparison"]

    assert comparison["distance"]["savings"] == 0
    assert comparison["distance"]["status"] == "equal"

    assert comparison["duration"]["savings"] == 0
    assert comparison["duration"]["status"] == "equal"


# 16. MISMATCHED ENERGY UNITS ARE REJECTED
def test_mismatched_energy_units_are_rejected():
    original = {
        "total_distance_km": 20,
        "total_duration_min": 50,
        "energy_consumption": 2,
        "energy_unit": "litres"
    }

    simulated = {
        "total_distance_km": 15,
        "total_duration_min": 40,
        "energy_consumption": 1.5,
        "energy_unit": "kg"
    }

    response = client.post(
        "/simulator/compare",
        json=get_comparison(original, simulated)
    )

    assert response.status_code == 422


# 17. NEGATIVE DISTANCE IS REJECTED
def test_negative_distance_is_rejected():
    original = {
        "total_distance_km": -10,
        "total_duration_min": 50
    }

    simulated = {
        "total_distance_km": 15,
        "total_duration_min": 40
    }

    response = client.post(
        "/simulator/compare",
        json=get_comparison(original, simulated)
    )

    assert response.status_code == 422


# 18. NEGATIVE ENERGY CONSUMPTION IS REJECTED
def test_negative_energy_consumption_is_rejected():
    original = {
        "total_distance_km": 20,
        "total_duration_min": 50,
        "energy_consumption": -2,
        "energy_unit": "litres"
    }

    simulated = {
        "total_distance_km": 15,
        "total_duration_min": 40,
        "energy_consumption": 1.5,
        "energy_unit": "litres"
    }

    response = client.post(
        "/simulator/compare",
        json=get_comparison(original, simulated)
    )

    assert response.status_code == 422



# 19. ADDING LOCATION BEYOND MAXIMUM ROUTE SIZE IS REJECTED
def test_add_location_beyond_maximum_route_size_is_rejected():
    route = ["DEPOT"] + [
        f"L{i}" for i in range(1, 49)
    ] + ["DEPOT"]

    response = client.post(
        "/simulator/",
        json=get_scenario(
            action="add_location",
            route=route,
            location_id="NEW_LOCATION"
        )
    )

    assert response.status_code == 400


# 20. ENERGY CONSUMPTION WITHOUT UNIT IS REJECTED
def test_energy_consumption_without_unit_is_rejected():
    original = {
        "total_distance_km": 20,
        "total_duration_min": 50,
        "energy_consumption": 2
    }

    simulated = {
        "total_distance_km": 15,
        "total_duration_min": 40,
        "energy_consumption": 1.5,
        "energy_unit": "litres"
    }

    response = client.post(
        "/simulator/compare",
        json=get_comparison(original, simulated)
    )

    assert response.status_code == 422


# 21. CHANGING TO THE CURRENT DEPOT IS REJECTED
def test_change_depot_to_current_depot_is_rejected():
    response = client.post(
        "/simulator/",
        json=get_scenario(
            action="change_depot",
            new_depot_id="DEPOT"
        )
    )

    assert response.status_code == 422


def test_depot_cannot_appear_as_delivery_stop():
    response = client.post(
        "/simulator/",
        json={
            "original_route": [
                "DEPOT",
                "LOC_A",
                "DEPOT",
                "LOC_B",
                "DEPOT"
            ],
            "action": "remove_location",
            "location_id": "LOC_A"
        }
    )

    assert response.status_code == 422
    assert (
        "Depot cannot appear as a delivery stop."
        in response.json()["detail"][0]["msg"]
    )


# 23. SIMULATOR PERSISTENCE API TESTS

from uuid import uuid4


@pytest.fixture
def authenticated_client():
    app.dependency_overrides[get_current_user_id] = (
        lambda: "11111111-1111-4111-8111-111111111111"
    )

    yield client

    app.dependency_overrides.pop(get_current_user_id, None)


def test_save_simulation_record(authenticated_client, monkeypatch):
    from app.api import simulator

    def fake_save_simulation(**kwargs):
        assert kwargs["user_id"] == "11111111-1111-4111-8111-111111111111"
        assert kwargs["original_route"] == ["DEPOT", "A", "DEPOT"]
        return {"id": "simulation-123", "status": "saved"}

    monkeypatch.setattr(
        simulator,
        "save_simulation",
        fake_save_simulation
    )

    response = authenticated_client.post(
        "/simulator/save",
        json={
            "original_route": ["DEPOT", "A", "DEPOT"],
            "scenario": {"action": "add_location", "location_id": "B"},
            "simulated_route": ["DEPOT", "A", "B", "DEPOT"],
            "comparison_result": {"distance": {"savings": 2}}
        }
    )

    assert response.status_code == 200
    assert response.json()["status"] == "saved"


def test_get_simulation_history(authenticated_client, monkeypatch):
    from app.api import simulator

    def fake_get_user_simulations(**kwargs):
        assert kwargs["user_id"] == "11111111-1111-4111-8111-111111111111"
        return [{"id": "simulation-123"}]

    monkeypatch.setattr(
        simulator,
        "get_user_simulations",
        fake_get_user_simulations
    )

    response = authenticated_client.get("/simulator/history")

    assert response.status_code == 200
    assert len(response.json()["simulations"]) == 1


def test_delete_simulation_record(authenticated_client, monkeypatch):
    from app.api import simulator

    def fake_delete_user_simulation(**kwargs):
        assert kwargs["user_id"] == "11111111-1111-4111-8111-111111111111"
        assert kwargs["record_id"] == str(record_id)
        return True

    record_id = uuid4()

    monkeypatch.setattr(
        simulator,
        "delete_user_simulation",
        fake_delete_user_simulation
    )

    response = authenticated_client.delete(
        f"/simulator/{record_id}"
    )

    assert response.status_code == 200
    assert "deleted successfully" in response.json()["message"]


def test_delete_nonexistent_simulation_returns_404(
    authenticated_client,
    monkeypatch
):
    from app.api import simulator

    monkeypatch.setattr(
        simulator,
        "delete_user_simulation",
        lambda **kwargs: False
    )

    response = authenticated_client.delete(
        f"/simulator/{uuid4()}"
    )

    assert response.status_code == 404


def test_simulator_history_requires_authentication():
    response = client.get("/simulator/history")

    assert response.status_code == 422
