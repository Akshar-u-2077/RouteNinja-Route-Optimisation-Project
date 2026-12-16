
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def get_request(energy_type, distance, efficiency, price=None):
    return {
        "distance_km": distance,
        "vehicle_type": "Test Vehicle",
        "energy_type": energy_type,
        "efficiency": efficiency,
        "energy_price_inr_per_unit": price,
        "city": "Bengaluru"
    }


def test_petrol_analysis():
    response = client.post(
        "/vehicle-analysis/",
        json=get_request("petrol", 100, 20, 105)
    )

    assert response.status_code == 200

    data = response.json()

    assert data["energy_consumption"] == 5
    assert data["consumption_unit"] == "litres"
    assert data["estimated_operating_cost_inr"] == 525
    assert data["price_source"] == "user_provided"
    assert data["is_estimated"] is False


def test_diesel_analysis():
    response = client.post(
        "/vehicle-analysis/",
        json=get_request("diesel", 150, 25, 95)
    )

    assert response.status_code == 200

    data = response.json()

    assert data["energy_consumption"] == 6
    assert data["consumption_unit"] == "litres"
    assert data["estimated_operating_cost_inr"] == 570


def test_cng_analysis():
    response = client.post(
        "/vehicle-analysis/",
        json=get_request("cng", 200, 25, 85)
    )

    assert response.status_code == 200

    data = response.json()

    assert data["energy_consumption"] == 8
    assert data["consumption_unit"] == "kg"
    assert data["estimated_operating_cost_inr"] == 680


def test_electric_analysis():
    response = client.post(
        "/vehicle-analysis/",
        json=get_request("electric", 100, 0.15, 8)
    )

    assert response.status_code == 200

    data = response.json()

    assert data["energy_consumption"] == 15
    assert data["consumption_unit"] == "kWh"
    assert data["estimated_operating_cost_inr"] == 120


def test_petrol_fallback_price():
    response = client.post(
        "/vehicle-analysis/",
        json=get_request("petrol", 100, 20)
    )

    assert response.status_code == 200

    data = response.json()

    assert data["energy_price_inr_per_unit"] == 105
    assert data["price_source"] == "predefined_estimate"
    assert data["is_estimated"] is True
    assert data["price_last_updated"] is None
    assert data["estimated_operating_cost_inr"] == 525


def test_diesel_fallback_price():
    response = client.post(
        "/vehicle-analysis/",
        json=get_request("diesel", 150, 25)
    )

    assert response.status_code == 200

    data = response.json()

    assert data["energy_price_inr_per_unit"] == 95
    assert data["estimated_operating_cost_inr"] == 570


def test_cng_fallback_price():
    response = client.post(
        "/vehicle-analysis/",
        json=get_request("cng", 200, 25)
    )

    assert response.status_code == 200

    data = response.json()

    assert data["energy_price_inr_per_unit"] == 85
    assert data["estimated_operating_cost_inr"] == 680


def test_electric_fallback_price():
    response = client.post(
        "/vehicle-analysis/",
        json=get_request("electric", 100, 0.15)
    )

    assert response.status_code == 200

    data = response.json()

    assert data["energy_price_inr_per_unit"] == 8
    assert data["estimated_operating_cost_inr"] == 120


def test_zero_efficiency_is_rejected():
    response = client.post(
        "/vehicle-analysis/",
        json=get_request("petrol", 100, 0, 105)
    )

    assert response.status_code == 422


def test_negative_distance_is_rejected():
    response = client.post(
        "/vehicle-analysis/",
        json=get_request("petrol", -100, 20, 105)
    )

    assert response.status_code == 422


def test_negative_energy_price_is_rejected():
    response = client.post(
        "/vehicle-analysis/",
        json=get_request("petrol", 100, 20, -105)
    )

    assert response.status_code == 422


def test_invalid_energy_type_is_rejected():
    response = client.post(
        "/vehicle-analysis/",
        json=get_request("hydrogen", 100, 20, 105)
    )

    assert response.status_code == 422


def test_blank_vehicle_type_is_rejected():
    response = client.post(
        "/vehicle-analysis/",
        json=get_request("petrol", 100, 20, 105) | {
            "vehicle_type": "   "
        }
    )

    assert response.status_code == 422
