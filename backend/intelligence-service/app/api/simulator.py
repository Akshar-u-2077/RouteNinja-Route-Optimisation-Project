from uuid import UUID

from fastapi import Depends

from app.auth import get_current_user_id
from app.services.simulator_service import (
    save_simulation,
    get_user_simulations,
    delete_user_simulation
)
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, model_validator
from typing import List, Literal, Optional


router = APIRouter(
    prefix="/simulator",
    tags=["What-If Simulator"]
)


# 1. SIMULATION SCENARIO REQUEST

class SimulationRequest(BaseModel):

    original_route: List[str] = Field(
        min_length=3,
        max_length=50
    )

    action: Literal[
        "add_location",
        "remove_location",
        "change_depot"
    ]

    location_id: Optional[str] = None
    new_depot_id: Optional[str] = None

    @model_validator(mode="after")
    def validate_scenario(self):

        # Normalize location IDs.
        self.original_route = [
            location.strip()
            for location in self.original_route
        ]

        if self.location_id is not None:
            self.location_id = self.location_id.strip()

        if self.new_depot_id is not None:
            self.new_depot_id = self.new_depot_id.strip()

        route = self.original_route

        if any(not location for location in route):
            raise ValueError(
                "Route location IDs cannot be empty."
            )

        if route[0] != route[-1]:
            raise ValueError(
                "Original route must be a closed route."
            )

        delivery_stops = route[1:-1]

        if len(set(delivery_stops)) != len(delivery_stops):
            raise ValueError(
                "Original route contains duplicate delivery locations."
            )

        if route[0] in delivery_stops:
            raise ValueError(
                "Depot cannot appear as a delivery stop."
            )

        if self.action in ["add_location", "remove_location"]:

            if not self.location_id:
                raise ValueError(
                    "location_id is required for this action."
                )

        if self.action == "add_location":

            if self.location_id in route:
                raise ValueError(
                    "Location already exists in the route."
                )

        if self.action == "remove_location":

            if self.location_id not in delivery_stops:
                raise ValueError(
                    "Location to remove must be an existing delivery stop."
                )

        if self.action == "change_depot":

            if not self.new_depot_id:
                raise ValueError(
                    "new_depot_id is required for this action."
                )

            if self.new_depot_id in delivery_stops:
                raise ValueError(
                    "New depot cannot be an existing delivery stop."
                )

            if self.new_depot_id == route[0]:
                raise ValueError(
                    "New depot is already the current depot."
                )

        return self


# 2. ROUTE METRICS

class RouteMetrics(BaseModel):

    total_distance_km: float = Field(
        ge=0,
        allow_inf_nan=False
    )

    total_duration_min: float = Field(
        ge=0,
        allow_inf_nan=False
    )

    energy_consumption: Optional[float] = Field(
        default=None,
        ge=0,
        allow_inf_nan=False
    )

    energy_unit: Optional[
        Literal["litres", "kg", "kWh"]
    ] = None

    operating_cost_inr: Optional[float] = Field(
        default=None,
        ge=0,
        allow_inf_nan=False
    )

    @model_validator(mode="after")
    def validate_energy_unit(self):

        if self.energy_consumption is not None and self.energy_unit is None:
            raise ValueError(
                "energy_unit is required when energy_consumption is provided."
            )

        if self.energy_consumption is None and self.energy_unit is not None:
            raise ValueError(
                "energy_unit cannot be provided without energy_consumption."
            )

        return self


class SimulationComparisonRequest(BaseModel):

    original_metrics: RouteMetrics
    simulated_metrics: RouteMetrics

class SimulationSaveRequest(BaseModel):

    original_route: List[str] = Field(min_length=3, max_length=50)
    scenario: dict
    simulated_route: List[str] = Field(min_length=3, max_length=50)
    comparison_result: Optional[dict] = None

# 3. MODIFY ROUTE SCENARIO

@router.post("/")
def simulate_route(request: SimulationRequest):

    original_route = request.original_route.copy()
    modified_route = original_route.copy()

    if request.action == "add_location":

        if len(modified_route) >= 50:
            raise HTTPException(
                status_code=400,
                detail="Cannot add location. Maximum route size is 50."
            )

        modified_route.insert(
            len(modified_route) - 1,
            request.location_id
        )

    elif request.action == "remove_location":

        if len(modified_route[1:-1]) <= 1:
            raise HTTPException(
                status_code=400,
                detail=(
                    "Cannot remove the last delivery stop. "
                    "A route must contain at least one delivery stop."
                )
            )

        modified_route.remove(request.location_id)

    elif request.action == "change_depot":

        modified_route[0] = request.new_depot_id
        modified_route[-1] = request.new_depot_id

    return {
        "message": "Simulation scenario prepared successfully",
        "action": request.action,
        "original_route": original_route,
        "simulated_route": modified_route,
        "status": "scenario_prepared",
        "note": (
            "The modified route is prepared. Actual road-matrix "
            "generation and route optimization will be performed "
            "after integration with Modules 1 and 2."
        )
    }


# 4. COMPARE ORIGINAL AND SIMULATED ROUTES

@router.post("/compare")
def compare_simulation(request: SimulationComparisonRequest):

    original = request.original_metrics
    simulated = request.simulated_metrics

    # Ensure energy values use the same unit.
    if (
        original.energy_consumption is not None
        and simulated.energy_consumption is not None
        and original.energy_unit != simulated.energy_unit
    ):
        raise HTTPException(
            status_code=422,
            detail="Original and simulated energy units must match."
        )

    def calculate_difference(original_value, simulated_value):

        if original_value is None or simulated_value is None:
            return {
                "savings": None,
                "improvement_percentage": None,
                "status": "unavailable"
            }

        savings = original_value - simulated_value

        if original_value == 0:
            percentage = None
        else:
            percentage = (
                savings / original_value
            ) * 100

        if savings > 0:
            status = "simulated_better"
        elif savings < 0:
            status = "original_better"
        else:
            status = "equal"

        return {
            "savings": round(savings, 2),
            "improvement_percentage": (
                round(percentage, 2)
                if percentage is not None
                else None
            ),
            "status": status
        }

    comparison = {

        "distance": calculate_difference(
            original.total_distance_km,
            simulated.total_distance_km
        ),

        "duration": calculate_difference(
            original.total_duration_min,
            simulated.total_duration_min
        ),

        "energy_consumption": calculate_difference(
            original.energy_consumption,
            simulated.energy_consumption
        ),

        "operating_cost": calculate_difference(
            original.operating_cost_inr,
            simulated.operating_cost_inr
        )
    }

    return {
        "message": "Simulation comparison completed successfully",
        "comparison": comparison
    }

# 5. SAVE SIMULATION

@router.post("/save")
def save_simulation_record(
    request: SimulationSaveRequest,
    user_id: str = Depends(get_current_user_id)
):
    return save_simulation(
        user_id=user_id,
        original_route=request.original_route,
        scenario=request.scenario,
        simulated_route=request.simulated_route,
        comparison_result=request.comparison_result
    )


# 6. GET USER SIMULATION HISTORY

@router.get("/history")
def get_simulation_history(
    user_id: str = Depends(get_current_user_id)
):
    return {
        "simulations": get_user_simulations(user_id=user_id)
    }


# 7. DELETE A SAVED SIMULATION

@router.delete("/{record_id}")
def delete_simulation_record(
    record_id: UUID,
    user_id: str = Depends(get_current_user_id)
):
    deleted = delete_user_simulation(
        record_id=str(record_id),
        user_id=user_id
    )

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Simulation record not found."
        )

    return {
        "message": "Simulation record deleted successfully."
    }