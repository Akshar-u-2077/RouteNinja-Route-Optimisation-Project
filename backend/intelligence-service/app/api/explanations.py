
from fastapi import APIRouter
from pydantic import BaseModel, Field, model_validator
from typing import List, Optional


router = APIRouter(
    prefix="/explanations",
    tags=["Route Explanation"]
)


# ---------------------------------
# 1. ROUTE EXPLANATION REQUEST
# ---------------------------------

class RouteExplanationRequest(BaseModel):

    route: List[str] = Field(min_length=3)

    total_distance_km: float = Field(
        ge=0,
        allow_inf_nan=False
    )

    total_duration_min: float = Field(
        ge=0,
        allow_inf_nan=False
    )

    baseline_distance_km: Optional[float] = Field(
        default=None,
        ge=0,
        allow_inf_nan=False
    )

    baseline_duration_min: Optional[float] = Field(
        default=None,
        ge=0,
        allow_inf_nan=False
    )

    @model_validator(mode="after")
    def validate_route(self):

        route = self.route

        # Reject empty location IDs.
        if any(not location.strip() for location in route):
            raise ValueError(
                "Route location IDs cannot be empty."
            )

        # Ensure the route starts and ends at the same depot.
        if route[0] != route[-1]:
            raise ValueError(
                "Route must be a closed route."
            )

        delivery_stops = route[1:-1]

        # Reject duplicate delivery stops.
        if len(set(delivery_stops)) != len(delivery_stops):
            raise ValueError(
                "Route contains duplicate delivery locations."
            )

        return self


# ---------------------------------
# 2. ROUTE EXPLANATION API
# ---------------------------------

@router.post("/")
def explain_route(request: RouteExplanationRequest):

    explanations = []

    delivery_stops = len(request.route) - 2

    explanations.append(
        f"The recommended route visits "
        f"{delivery_stops} delivery stops."
    )

    explanations.append(
        f"The total road distance is "
        f"{request.total_distance_km:.2f} km."
    )

    explanations.append(
        f"The estimated travel duration is "
        f"{request.total_duration_min:.2f} minutes."
    )

    # ---------------------------------
    # DISTANCE COMPARISON
    # ---------------------------------

    if request.baseline_distance_km is not None:

        distance_saved = (
            request.baseline_distance_km
            - request.total_distance_km
        )

        if distance_saved > 0:
            if request.baseline_distance_km > 0:
                percentage = (
                    distance_saved
                    / request.baseline_distance_km
                ) * 100

                explanations.append(
                    f"Distance saved: {distance_saved:.2f} km "
                    f"({percentage:.2f}%)."
                )
            else:
                explanations.append(
                    f"Distance increased by "
                    f"{abs(distance_saved):.2f} km. "
                    "Percentage comparison is unavailable "
                    "because the baseline distance is zero."
                )

        elif distance_saved < 0:

            percentage = (
                abs(distance_saved)
                / request.baseline_distance_km
                * 100
                if request.baseline_distance_km > 0
                else None
            )

            if percentage is not None:
                explanations.append(
                    f"Distance increased by "
                    f"{abs(distance_saved):.2f} km "
                    f"({percentage:.2f}%)."
                )
            else:
                explanations.append(
                    f"Distance increased by "
                    f"{abs(distance_saved):.2f} km. "
                    "Percentage comparison is unavailable."
                )

        else:
            explanations.append(
                "There is no change in route distance."
            )

    # ---------------------------------
    # DURATION COMPARISON
    # ---------------------------------

    if request.baseline_duration_min is not None:

        time_saved = (
            request.baseline_duration_min
            - request.total_duration_min
        )

        if time_saved > 0:

            percentage = (
                time_saved
                / request.baseline_duration_min
                * 100
                if request.baseline_duration_min > 0
                else None
            )

            if percentage is not None:
                explanations.append(
                    f"Travel time saved: {time_saved:.2f} minutes "
                    f"({percentage:.2f}%)."
                )
            else:
                explanations.append(
                    f"Travel time increased by "
                    f"{abs(time_saved):.2f} minutes. "
                    "Percentage comparison is unavailable."
                )

        elif time_saved < 0:

            percentage = (
                abs(time_saved)
                / request.baseline_duration_min
                * 100
                if request.baseline_duration_min > 0
                else None
            )

            if percentage is not None:
                explanations.append(
                    f"Travel time increased by "
                    f"{abs(time_saved):.2f} minutes "
                    f"({percentage:.2f}%)."
                )
            else:
                explanations.append(
                    f"Travel time increased by "
                    f"{abs(time_saved):.2f} minutes. "
                    "Percentage comparison is unavailable."
                )

        else:
            explanations.append(
                "There is no change in travel duration."
            )

    return {
        "route": request.route,
        "explanations": explanations
    }
