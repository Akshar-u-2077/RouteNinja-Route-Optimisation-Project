from uuid import uuid4
import app.auth as auth
import app.api.alternatives as alternatives_api
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def get_candidates():
    return [
        {
            "candidate_id": "ROUTE_A",
            "algorithm": "nearest_neighbor",
            "route": ["DEPOT", "A", "B", "DEPOT"],
            "total_distance_km": 20,
            "total_duration_min": 30,
            "operating_cost_inr": 200
        },
        {
            "candidate_id": "ROUTE_B",
            "algorithm": "nearest_neighbor_2opt",
            "route": ["DEPOT", "B", "C", "DEPOT"],
            "total_distance_km": 15,
            "total_duration_min": 45,
            "operating_cost_inr": 180
        },
        {
            "candidate_id": "ROUTE_C",
            "algorithm": "nearest_neighbor",
            "route": ["DEPOT", "C", "A", "DEPOT"],
            "total_distance_km": 18,
            "total_duration_min": 25,
            "operating_cost_inr": 220
        }
    ]


def test_shortest_distance_preference():
    response = client.post(
        "/alternatives/",
        json={
            "candidates": get_candidates(),
            "preference": "shortest_distance"
        }
    )

    assert response.status_code == 200

    data = response.json()

    assert data["preference"] == "shortest_distance"
    assert data["candidate_count"] == 3
    assert data["distinct_route_count"] == 3
    assert data["alternatives"][0]["candidate_id"] == "ROUTE_B"


def test_fastest_time_preference():
    response = client.post(
        "/alternatives/",
        json={
            "candidates": get_candidates(),
            "preference": "fastest_time"
        }
    )

    assert response.status_code == 200

    data = response.json()

    assert data["alternatives"][0]["candidate_id"] == "ROUTE_C"


def test_cheapest_cost_preference():
    response = client.post(
        "/alternatives/",
        json={
            "candidates": get_candidates(),
            "preference": "cheapest_cost"
        }
    )

    assert response.status_code == 200

    data = response.json()

    assert data["alternatives"][0]["candidate_id"] == "ROUTE_B"


def test_balanced_preference():
    response = client.post(
        "/alternatives/",
        json={
            "candidates": get_candidates(),
            "preference": "balanced"
        }
    )

    assert response.status_code == 200

    data = response.json()

    assert data["alternatives"][0]["candidate_id"] == "ROUTE_B"


def test_duplicate_routes_are_removed():
    candidates = get_candidates()

    duplicate = candidates[0].copy()
    duplicate["candidate_id"] = "ROUTE_A_DUPLICATE"

    candidates.append(duplicate)

    response = client.post(
        "/alternatives/",
        json={
            "candidates": candidates,
            "preference": "shortest_distance"
        }
    )

    assert response.status_code == 200

    data = response.json()

    assert data["candidate_count"] == 4
    assert data["distinct_route_count"] == 3
    assert len(data["alternatives"]) == 2


def test_single_distinct_route():
    candidates = [get_candidates()[0]]

    response = client.post(
        "/alternatives/",
        json={
            "candidates": candidates,
            "preference": "shortest_distance"
        }
    )

    assert response.status_code == 200

    data = response.json()

    assert data["distinct_route_count"] == 1
    assert len(data["alternatives"]) == 1
    assert "Only one distinct route" in data["message"]


def test_missing_operating_cost_is_rejected():
    candidates = get_candidates()
    candidates[0]["operating_cost_inr"] = None

    response = client.post(
        "/alternatives/",
        json={
            "candidates": candidates,
            "preference": "cheapest_cost"
        }
    )

    assert response.status_code == 422


def test_open_route_is_rejected():
    candidates = get_candidates()
    candidates[0]["route"] = ["DEPOT", "A", "B"]

    response = client.post(
        "/alternatives/",
        json={
            "candidates": candidates,
            "preference": "shortest_distance"
        }
    )

    assert response.status_code == 422


def test_duplicate_candidate_ids_are_rejected():
    candidates = get_candidates()
    candidates[1]["candidate_id"] = "ROUTE_A"

    response = client.post(
        "/alternatives/",
        json={
            "candidates": candidates,
            "preference": "shortest_distance"
        }
    )

    assert response.status_code == 422


# ---------------------------------
# AUTHENTICATED PERSISTENCE TESTS
# ---------------------------------

TEST_USER_ID = str(uuid4())
TEST_RECORD_ID = str(uuid4())
TEST_CREDENTIAL = "test-internal-credential"


def get_auth_headers(user_id=TEST_USER_ID):
    return {
        "X-User-Id": user_id,
        "X-Internal-Service-Credential": TEST_CREDENTIAL,
    }


def test_save_alternatives_requires_valid_authentication(monkeypatch):
    monkeypatch.setattr(
        auth,
        "ROUTENINJA_INTERNAL_SERVICE_CREDENTIAL",
        TEST_CREDENTIAL,
    )

    saved = {}

    def mock_save(user_id, preference, candidates):
        saved["user_id"] = user_id
        saved["preference"] = preference
        saved["candidates"] = candidates

        return {
            "id": TEST_RECORD_ID,
            "user_id": user_id,
            "preference": preference,
        }

    monkeypatch.setattr(
        alternatives_api,
        "save_alternatives",
        mock_save,
    )

    response = client.post(
        "/alternatives/save",
        json={
            "candidates": get_candidates(),
            "preference": "shortest_distance",
        },
        headers=get_auth_headers(),
    )

    assert response.status_code == 200
    assert response.json()["success"] is True
    assert saved["user_id"] == TEST_USER_ID
    assert saved["preference"] == "shortest_distance"


def test_save_alternatives_rejects_invalid_credential(monkeypatch):
    monkeypatch.setattr(
        auth,
        "ROUTENINJA_INTERNAL_SERVICE_CREDENTIAL",
        TEST_CREDENTIAL,
    )

    headers = get_auth_headers()
    headers["X-Internal-Service-Credential"] = "wrong-credential"

    response = client.post(
        "/alternatives/save",
        json={
            "candidates": get_candidates(),
            "preference": "shortest_distance",
        },
        headers=headers,
    )

    assert response.status_code == 403


def test_get_alternatives_history_uses_authenticated_user(monkeypatch):
    monkeypatch.setattr(
        auth,
        "ROUTENINJA_INTERNAL_SERVICE_CREDENTIAL",
        TEST_CREDENTIAL,
    )

    captured = {}

    def mock_get(user_id):
        captured["user_id"] = user_id
        return [{"id": TEST_RECORD_ID}]

    monkeypatch.setattr(
        alternatives_api,
        "get_user_alternatives",
        mock_get,
    )

    response = client.get(
        "/alternatives/history",
        headers=get_auth_headers(),
    )

    assert response.status_code == 200
    assert response.json()["count"] == 1
    assert captured["user_id"] == TEST_USER_ID


def test_delete_alternatives_uses_authenticated_user(monkeypatch):
    monkeypatch.setattr(
        auth,
        "ROUTENINJA_INTERNAL_SERVICE_CREDENTIAL",
        TEST_CREDENTIAL,
    )

    captured = {}

    def mock_delete(record_id, user_id):
        captured["record_id"] = record_id
        captured["user_id"] = user_id
        return True

    monkeypatch.setattr(
        alternatives_api,
        "delete_user_alternatives",
        mock_delete,
    )

    response = client.delete(
        f"/alternatives/{TEST_RECORD_ID}",
        headers=get_auth_headers(),
    )

    assert response.status_code == 200
    assert captured["record_id"] == TEST_RECORD_ID
    assert captured["user_id"] == TEST_USER_ID


def test_delete_alternatives_returns_404_when_not_owned(monkeypatch):
    monkeypatch.setattr(
        auth,
        "ROUTENINJA_INTERNAL_SERVICE_CREDENTIAL",
        TEST_CREDENTIAL,
    )

    monkeypatch.setattr(
        alternatives_api,
        "delete_user_alternatives",
        lambda record_id, user_id: False,
    )

    response = client.delete(
        f"/alternatives/{TEST_RECORD_ID}",
        headers=get_auth_headers(),
    )

    assert response.status_code == 404


def test_history_requires_authentication():
    response = client.get("/alternatives/history")

    assert response.status_code == 422
