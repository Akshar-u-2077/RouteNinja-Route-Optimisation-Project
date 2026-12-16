
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_root_endpoint():
    response = client.get("/")

    assert response.status_code == 200
    assert response.json() == {
        "message": "Welcome to RouteNinja Intelligence Service",
        "module": "Module 3"
    }


def test_health_endpoint():
    response = client.get("/health")

    assert response.status_code == 200
