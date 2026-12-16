from uuid import uuid4

import app.api.comparisons as comparisons_api
import app.auth as auth
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def get_comparison_data():
    return {
        "manual_route": {
            "route": ["DEPOT", "A", "B", "C", "DEPOT"],
            "total_distance_km": 20,
            "total_duration_min": 55,
            "fuel_consumption_litres": 2,
            "operating_cost_inr": 220
        },
        "optimized_route": {
            "route": ["DEPOT", "B", "C", "A", "DEPOT"],
            "total_distance_km": 15.5,
            "total_duration_min": 42,
            "fuel_consumption_litres": 1.55,
            "operating_cost_inr": 170.5
        }
    }


def test_comparison_success():
    response = client.post(
        "/comparisons/",
        json=get_comparison_data()
    )

    assert response.status_code == 200

    data = response.json()

    assert data["message"] == "Route comparison completed successfully"

    comparison = data["comparison"]

    assert comparison["distance"]["savings"] == 4.5
    assert comparison["distance"]["improvement_percentage"] == 22.5
    assert comparison["distance"]["status"] == "optimized_better"

    assert comparison["duration"]["savings"] == 13
    assert comparison["duration"]["status"] == "optimized_better"

    assert comparison["fuel_consumption"]["savings"] == 0.45
    assert comparison["fuel_consumption"]["status"] == "optimized_better"

    assert comparison["operating_cost"]["savings"] == 49.5
    assert comparison["operating_cost"]["status"] == "optimized_better"

    assert data["overall_comparison"]["status"] == "optimized_better"


def test_missing_optional_metrics_are_unavailable():
    request_data = get_comparison_data()

    request_data["manual_route"]["fuel_consumption_litres"] = None
    request_data["optimized_route"]["fuel_consumption_litres"] = None
    request_data["manual_route"]["operating_cost_inr"] = None
    request_data["optimized_route"]["operating_cost_inr"] = None

    response = client.post(
        "/comparisons/",
        json=request_data
    )

    assert response.status_code == 200

    comparison = response.json()["comparison"]

    assert comparison["distance"]["status"] == "optimized_better"
    assert comparison["duration"]["status"] == "optimized_better"
    assert comparison["fuel_consumption"]["status"] == "unavailable"
    assert comparison["operating_cost"]["status"] == "unavailable"


def test_manual_route_can_be_better():
    request_data = get_comparison_data()

    request_data["optimized_route"]["total_distance_km"] = 25
    request_data["optimized_route"]["total_duration_min"] = 60

    response = client.post(
        "/comparisons/",
        json=request_data
    )

    assert response.status_code == 200

    comparison = response.json()["comparison"]

    assert comparison["distance"]["status"] == "manual_better"
    assert comparison["duration"]["status"] == "manual_better"


def test_equal_route_metrics():
    request_data = get_comparison_data()

    request_data["optimized_route"] = request_data["manual_route"].copy()

    response = client.post(
        "/comparisons/",
        json=request_data
    )

    assert response.status_code == 200

    comparison = response.json()["comparison"]

    assert comparison["distance"]["status"] == "equal"
    assert comparison["duration"]["status"] == "equal"
    assert comparison["fuel_consumption"]["status"] == "equal"
    assert comparison["operating_cost"]["status"] == "equal"

    assert response.json()["overall_comparison"]["status"] == "equal"


def test_zero_manual_baseline_percentage_is_unavailable():
    request_data = get_comparison_data()

    request_data["manual_route"]["total_distance_km"] = 0
    request_data["optimized_route"]["total_distance_km"] = 5

    response = client.post(
        "/comparisons/",
        json=request_data
    )

    assert response.status_code == 200

    distance = response.json()["comparison"]["distance"]

    assert distance["savings"] == -5
    assert distance["improvement_percentage"] is None
    assert distance["status"] == "manual_better"


def test_selected_priorities():
    request_data = get_comparison_data()
    request_data["priorities"] = ["distance", "duration"]

    response = client.post(
        "/comparisons/",
        json=request_data
    )

    assert response.status_code == 200

    overall = response.json()["overall_comparison"]

    assert overall["selected_priorities"] == ["distance", "duration"]
    assert overall["overall_improvement_percentage"] == 23.07
    assert overall["status"] == "optimized_better"


def test_missing_selected_metric_makes_overall_unavailable():
    request_data = get_comparison_data()

    request_data["manual_route"]["fuel_consumption_litres"] = None
    request_data["optimized_route"]["fuel_consumption_litres"] = None
    request_data["priorities"] = ["distance", "fuel_consumption"]

    response = client.post(
        "/comparisons/",
        json=request_data
    )

    assert response.status_code == 200

    overall = response.json()["overall_comparison"]

    assert overall["status"] == "unavailable"
    assert overall["overall_improvement_percentage"] is None


def test_open_route_is_rejected():
    request_data = get_comparison_data()
    request_data["manual_route"]["route"] = ["DEPOT", "A", "B"]

    response = client.post(
        "/comparisons/",
        json=request_data
    )

    assert response.status_code == 422


def test_duplicate_delivery_location_is_rejected():
    request_data = get_comparison_data()
    request_data["manual_route"]["route"] = [
        "DEPOT", "A", "B", "A", "DEPOT"
    ]

    response = client.post(
        "/comparisons/",
        json=request_data
    )

    assert response.status_code == 422


def test_duplicate_priorities_are_rejected():
    request_data = get_comparison_data()
    request_data["priorities"] = ["distance", "distance"]

    response = client.post(
        "/comparisons/",
        json=request_data
    )

    assert response.status_code == 422


def test_invalid_priority_is_rejected():
    request_data = get_comparison_data()
    request_data["priorities"] = ["speed"]

    response = client.post(
        "/comparisons/",
        json=request_data
    )

    assert response.status_code == 422

def get_auth_headers(user_id=None):
    return {
        "X-User-Id": user_id or str(uuid4()),
        "X-Internal-Service-Credential": "test-internal-secret"
    }


def test_save_comparison_authenticated(monkeypatch):
    user_id = str(uuid4())
    record_id = str(uuid4())

    monkeypatch.setattr(
        auth,
        "ROUTENINJA_INTERNAL_SERVICE_CREDENTIAL",
        "test-internal-secret"
    )

    def mock_save(*args, **kwargs):
        assert kwargs["user_id"] == user_id
        return {"id": record_id}

    monkeypatch.setattr(
        comparisons_api,
        "save_comparison",
        mock_save
    )

    response = client.post(
        "/comparisons/save",
        json=get_comparison_data(),
        headers=get_auth_headers(user_id)
    )

    assert response.status_code == 200
    assert response.json()["record"]["id"] == record_id


def test_save_comparison_without_authentication():
    response = client.post(
        "/comparisons/save",
        json=get_comparison_data()
    )

    assert response.status_code == 422


def test_save_comparison_with_invalid_internal_credential(monkeypatch):
    monkeypatch.setattr(
        auth,
        "ROUTENINJA_INTERNAL_SERVICE_CREDENTIAL",
        "correct-secret"
    )

    response = client.post(
        "/comparisons/save",
        json=get_comparison_data(),
        headers={
            "X-User-Id": str(uuid4()),
            "X-Internal-Service-Credential": "wrong-secret"
        }
    )

    assert response.status_code == 403


def test_get_comparison_history_authenticated(monkeypatch):
    user_id = str(uuid4())

    monkeypatch.setattr(
        auth,
        "ROUTENINJA_INTERNAL_SERVICE_CREDENTIAL",
        "test-internal-secret"
    )

    def mock_history(request_user_id):
        assert request_user_id == user_id
        return [{"id": str(uuid4())}]

    monkeypatch.setattr(
        comparisons_api,
        "get_user_comparisons",
        mock_history
    )

    response = client.get(
        "/comparisons/history",
        headers=get_auth_headers(user_id)
    )

    assert response.status_code == 200
    assert response.json()["count"] == 1
    assert len(response.json()["records"]) == 1


def test_delete_comparison_authenticated(monkeypatch):
    user_id = str(uuid4())
    record_id = str(uuid4())

    monkeypatch.setattr(
        auth,
        "ROUTENINJA_INTERNAL_SERVICE_CREDENTIAL",
        "test-internal-secret"
    )

    def mock_delete(*args, **kwargs):
        assert kwargs["record_id"] == record_id
        assert kwargs["user_id"] == user_id
        return True

    monkeypatch.setattr(
        comparisons_api,
        "delete_user_comparison",
        mock_delete
    )

    response = client.delete(
        f"/comparisons/{record_id}",
        headers=get_auth_headers(user_id)
    )

    assert response.status_code == 200


def test_delete_comparison_invalid_uuid(monkeypatch):
    monkeypatch.setattr(
        auth,
        "ROUTENINJA_INTERNAL_SERVICE_CREDENTIAL",
        "test-internal-secret"
    )

    response = client.delete(
        "/comparisons/not-a-valid-uuid",
        headers=get_auth_headers()
    )

    assert response.status_code == 400