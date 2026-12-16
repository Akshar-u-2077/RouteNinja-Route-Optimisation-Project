
from fastapi import APIRouter
from pydantic import BaseModel, Field, field_validator
from typing import Literal, Optional

from app.services.energy_price_service import get_estimated_energy_price


router = APIRouter(
    prefix="/vehicle-analysis",
    tags=["Vehicle and Eco Analysis"]
)


class VehicleAnalysisRequest(BaseModel):
    distance_km: float = Field(
        gt=0,
        allow_inf_nan=False
    )

    vehicle_type: str = Field(min_length=1)

    energy_type: Literal[
        "petrol",
        "diesel",
        "cng",
        "electric"
    ]

    # Petrol/diesel: km per litre
    # CNG: km per kg
    # Electric: kWh consumed per km
    efficiency: float = Field(
        gt=0,
        allow_inf_nan=False
    )

    # Optional: if omitted, use the predefined estimated price
    energy_price_inr_per_unit: Optional[float] = Field(
        default=None,
        ge=0,
        allow_inf_nan=False
    )

    city: str = Field(min_length=1)


    @field_validator("vehicle_type", "city")
    @classmethod
    def validate_non_empty_text(cls, value):
        if not value.strip():
            raise ValueError("This field cannot be empty or contain only spaces")
        return value.strip()


@router.post("/")
def analyze_vehicle(request: VehicleAnalysisRequest):

    # Select the price source
    if request.energy_price_inr_per_unit is not None:
        energy_price = request.energy_price_inr_per_unit
        price_source = "user_provided"
        is_estimated = False
        last_updated = None

    else:
        price_details = get_estimated_energy_price(
            request.energy_type
        )

        energy_price = price_details["price_inr_per_unit"]
        price_source = price_details["source"]
        is_estimated = price_details["is_estimated"]
        last_updated = price_details["last_updated"]

    # Calculate energy consumption
    if request.energy_type == "electric":
        consumption = request.distance_km * request.efficiency
        consumption_unit = "kWh"

    else:
        consumption = request.distance_km / request.efficiency

        if request.energy_type == "cng":
            consumption_unit = "kg"
        else:
            consumption_unit = "litres"

    # Calculate operating cost
    operating_cost = consumption * energy_price

    return {
        "message": "Vehicle analysis completed successfully",
        "vehicle_type": request.vehicle_type,
        "energy_type": request.energy_type,
        "city": request.city,
        "distance_km": request.distance_km,
        "energy_consumption": round(consumption, 3),
        "consumption_unit": consumption_unit,
        "energy_price_inr_per_unit": energy_price,
        "price_source": price_source,
        "is_estimated": is_estimated,
        "price_last_updated": last_updated,
        "estimated_operating_cost_inr": round(operating_cost, 2)
    }
