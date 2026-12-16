
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_route_explanation_success():
    response = client.post(
        "/explanations/",
        json={
            "route": ["DEPOT", "LOC_A", "LOC_B", "LOC_C", "DEPOT"],
            "total_distance_km": 15.5,
            "total_duration_min": 42,
            "baseline_distance_km": 20,
            "baseline_duration_min": 55
        }
    )

    assert response.status_code == 200

    data = response.json()

    assert data["route"] == [
        "DEPOT", "LOC_A", "LOC_B", "LOC_C", "DEPOT"
    ]

    assert len(data["explanations"]) == 5

    assert any(
        "Distance saved: 4.50 km (22.50%)." in item
        for item in data["explanations"]
    )

    assert any(
        "Travel time saved: 13.00 minutes (23.64%)." in item
        for item in data["explanations"]
    )


def test_route_explanation_rejects_open_route():
    response = client.post(
        "/explanations/",
        json={
            "route": ["DEPOT", "LOC_A", "LOC_B"],
            "total_distance_km": 10,
            "total_duration_min": 30
        }
    )

    assert response.status_code == 422
