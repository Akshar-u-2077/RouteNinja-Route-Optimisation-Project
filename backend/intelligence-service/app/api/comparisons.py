

from pydantic import BaseModel, Field, model_validator
from typing import Optional, List, Literal
from fastapi import APIRouter, Depends, HTTPException
from uuid import UUID

from app.auth import get_current_user_id
from app.services.comparisons_service import (
    save_comparison,
    get_user_comparisons,
    delete_user_comparison,
)

router = APIRouter(
    prefix="/comparisons",
    tags=["Human vs Algorithm Comparison"]
)


Priority = Literal[
    "distance",
    "duration",
    "fuel_consumption",
    "operating_cost"
]

DEFAULT_PRIORITIES = [
    "distance",
    "duration",
    "fuel_consumption",
    "operating_cost"
]


class RouteMetrics(BaseModel):
    route: List[str] = Field(min_length=3)

    total_distance_km: float = Field(
        ge=0,
        allow_inf_nan=False
    )

    total_duration_min: float = Field(
        ge=0,
        allow_inf_nan=False
    )

    fuel_consumption_litres: Optional[float] = Field(
        default=None,
        ge=0,
        allow_inf_nan=False
    )

    operating_cost_inr: Optional[float] = Field(
        default=None,
        ge=0,
        allow_inf_nan=False
    )

    @model_validator(mode="after")
    def validate_route(self):

        if any(not location.strip() for location in self.route):
            raise ValueError("Route location IDs cannot be empty.")

        if self.route[0] != self.route[-1]:
            raise ValueError("Route must be a closed route.")

        delivery_stops = self.route[1:-1]

        if len(set(delivery_stops)) != len(delivery_stops):
            raise ValueError(
                "Route contains duplicate delivery locations."
            )

        return self


class RouteComparisonRequest(BaseModel):
    manual_route: RouteMetrics
    optimized_route: RouteMetrics

    priorities: List[Priority] = Field(
        default_factory=lambda: DEFAULT_PRIORITIES.copy(),
        min_length=1
    )

    @model_validator(mode="after")
    def validate_priorities(self):

        if len(set(self.priorities)) != len(self.priorities):
            raise ValueError("Duplicate comparison priorities are not allowed.")

        return self


@router.post("/")
def compare_routes(request: RouteComparisonRequest):

    manual = request.manual_route
    optimized = request.optimized_route

    def calculate_difference(manual_value, optimized_value):

        if manual_value is None or optimized_value is None:
            return {
                "savings": None,
                "improvement_percentage": None,
                "status": "unavailable"
            }

        savings = manual_value - optimized_value

        if manual_value == 0:
            percentage = None
        else:
            percentage = (savings / manual_value) * 100

        if savings > 0:
            status = "optimized_better"
        elif savings < 0:
            status = "manual_better"
        else:
            status = "equal"

        return {
            "savings": round(savings, 2),
            "improvement_percentage": (
                round(percentage, 2)
                if percentage is not None else None
            ),
            "status": status
        }

    comparison = {
        "distance": calculate_difference(
            manual.total_distance_km,
            optimized.total_distance_km
        ),
        "duration": calculate_difference(
            manual.total_duration_min,
            optimized.total_duration_min
        ),
        "fuel_consumption": calculate_difference(
            manual.fuel_consumption_litres,
            optimized.fuel_consumption_litres
        ),
        "operating_cost": calculate_difference(
            manual.operating_cost_inr,
            optimized.operating_cost_inr
        )
    }

    selected_results = [
        comparison[priority]
        for priority in request.priorities
    ]

    if any(
        result["status"] == "unavailable"
        or result["improvement_percentage"] is None
        for result in selected_results
    ):
        overall_comparison = {
            "selected_priorities": request.priorities,
            "overall_improvement_percentage": None,
            "status": "unavailable",
            "message": "Overall comparison cannot be calculated because a selected metric is unavailable."
        }

    else:
        overall_score = sum(
            result["improvement_percentage"]
            for result in selected_results
        ) / len(selected_results)

        if overall_score > 0:
            overall_status = "optimized_better"
        elif overall_score < 0:
            overall_status = "manual_better"
        else:
            overall_status = "equal"

        overall_comparison = {
            "selected_priorities": request.priorities,
            "overall_improvement_percentage": round(overall_score, 2),
            "status": overall_status,
            "message": "Overall comparison calculated using equal importance for selected priorities."
        }

    return {
        "message": "Route comparison completed successfully",
        "manual_route": manual,
        "optimized_route": optimized,
        "comparison": comparison,
        "overall_comparison": overall_comparison
    }


# ---------------------------------
# SAVE ROUTE COMPARISON
# ---------------------------------

@router.post("/save")
def save_route_comparison(
    request: RouteComparisonRequest,
    user_id: str = Depends(get_current_user_id),
):
    # Reuse the existing comparison calculation.
    comparison_response = compare_routes(request)

    record = save_comparison(
        user_id=user_id,
        manual_route=request.manual_route.route,
        optimized_route=request.optimized_route.route,
        manual_metrics=request.manual_route.model_dump(
            exclude={"route"}
        ),
        optimized_metrics=request.optimized_route.model_dump(
            exclude={"route"}
        ),
        comparison_result={
            "comparison": comparison_response["comparison"],
            "overall_comparison": comparison_response[
                "overall_comparison"
            ],
        },
        selected_priorities=request.priorities,
    )

    return {
        "success": True,
        "message": "Route comparison saved successfully.",
        "record": record,
        "comparison": comparison_response,
    }


# ---------------------------------
# GET USER COMPARISON HISTORY
# ---------------------------------

@router.get("/history")
def get_route_comparison_history(
    user_id: str = Depends(get_current_user_id),
):
    records = get_user_comparisons(user_id)

    return {
        "success": True,
        "count": len(records),
        "records": records,
    }


# ---------------------------------
# DELETE SAVED COMPARISON
# ---------------------------------

@router.delete("/{record_id}")
def delete_route_comparison(
    record_id: str,
    user_id: str = Depends(get_current_user_id),
):
    try:
        record_uuid = str(UUID(record_id))
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="Invalid comparison record ID.",
        )

    deleted = delete_user_comparison(
        record_id=record_uuid,
        user_id=user_id,
    )

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Comparison record not found.",
        )

    return {
        "success": True,
        "message": "Route comparison deleted successfully.",
    }
