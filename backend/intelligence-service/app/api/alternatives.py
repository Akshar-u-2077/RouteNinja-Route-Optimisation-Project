

from pydantic import BaseModel, Field, model_validator
from typing import List, Optional, Literal
from math import isclose
from fastapi import APIRouter, HTTPException, Depends
from uuid import UUID

from app.auth import get_current_user_id
from app.services.alternatives_service import (
    save_alternatives,
    get_user_alternatives,
    delete_user_alternatives,
)


router = APIRouter(
    prefix="/alternatives",
    tags=["Route Alternatives"]
)


# ---------------------------------
# 1. ROUTE CANDIDATE
# ---------------------------------

class RouteCandidate(BaseModel):

    candidate_id: str
    algorithm: str

    route: List[str] = Field(min_length=3)

    total_distance_km: float = Field(
        ge=0,
        allow_inf_nan=False
    )

    total_duration_min: float = Field(
        ge=0,
        allow_inf_nan=False
    )

    operating_cost_inr: Optional[float] = Field(
        default=None,
        ge=0,
        allow_inf_nan=False
    )

    @model_validator(mode="after")
    def validate_candidate(self):

        if not self.candidate_id.strip():
            raise ValueError("candidate_id cannot be empty.")

        if not self.algorithm.strip():
            raise ValueError("algorithm cannot be empty.")

        if any(not location.strip() for location in self.route):
            raise ValueError("Route location IDs cannot be empty.")

        if self.route[0] != self.route[-1]:
            raise ValueError("Candidate route must be a closed route.")

        delivery_stops = self.route[1:-1]

        if len(set(delivery_stops)) != len(delivery_stops):
            raise ValueError(
                "Candidate route contains duplicate delivery locations."
            )

        return self


# ---------------------------------
# 2. ALTERNATIVES REQUEST
# ---------------------------------

class RouteAlternativesRequest(BaseModel):

    candidates: List[RouteCandidate] = Field(min_length=1)

    preference: Literal[
        "shortest_distance",
        "fastest_time",
        "cheapest_cost",
        "balanced"
    ]

    @model_validator(mode="after")
    def validate_candidate_ids(self):

        candidate_ids = [
            candidate.candidate_id
            for candidate in self.candidates
        ]

        if len(candidate_ids) != len(set(candidate_ids)):
            raise ValueError(
                "Candidate IDs must be unique."
            )

        return self


# ---------------------------------
# 3. RANKING LOGIC
# ---------------------------------

def rank_candidates(candidates, preference):

    # Validate required costs before removing duplicates.

    if preference in ["cheapest_cost", "balanced"]:

        if any(
            candidate.operating_cost_inr is None
            for candidate in candidates
        ):
            raise HTTPException(
                status_code=422,
                detail=(
                    "Operating cost is required for "
                    "cheapest_cost and balanced preferences."
                )
            )

    # Remove duplicate route sequences.

    unique_candidates = []
    seen_routes = set()

    for candidate in candidates:

        route_key = tuple(candidate.route)

        if route_key not in seen_routes:
            seen_routes.add(route_key)
            unique_candidates.append(candidate)

    # ---------------------------------
    # SHORTEST DISTANCE
    # Primary: shortest distance
    # Secondary: shortest duration
    # ---------------------------------

    if preference == "shortest_distance":

        ranked = sorted(
            unique_candidates,
            key=lambda c: (
                c.total_distance_km,
                c.total_duration_min
            )
        )

        best_key = (
            ranked[0].total_distance_km,
            ranked[0].total_duration_min
        )

        tied_best = [
            c for c in ranked
            if (
                c.total_distance_km,
                c.total_duration_min
            ) == best_key
        ]

    # ---------------------------------
    # FASTEST TIME
    # Primary: shortest duration
    # Secondary: shortest distance
    # ---------------------------------

    elif preference == "fastest_time":

        ranked = sorted(
            unique_candidates,
            key=lambda c: (
                c.total_duration_min,
                c.total_distance_km
            )
        )

        best_key = (
            ranked[0].total_duration_min,
            ranked[0].total_distance_km
        )

        tied_best = [
            c for c in ranked
            if (
                c.total_duration_min,
                c.total_distance_km
            ) == best_key
        ]

    # ---------------------------------
    # CHEAPEST COST
    # Primary: lowest operating cost
    # Secondary: shortest distance
    # Third: shortest duration
    # ---------------------------------

    elif preference == "cheapest_cost":

        ranked = sorted(
            unique_candidates,
            key=lambda c: (
                c.operating_cost_inr,
                c.total_distance_km,
                c.total_duration_min
            )
        )

        best_key = (
            ranked[0].operating_cost_inr,
            ranked[0].total_distance_km,
            ranked[0].total_duration_min
        )

        tied_best = [
            c for c in ranked
            if (
                c.operating_cost_inr,
                c.total_distance_km,
                c.total_duration_min
            ) == best_key
        ]

    # ---------------------------------
    # BALANCED PREFERENCE
    # Equal importance to distance,
    # duration and operating cost.
    # ---------------------------------

    else:

        distances = [
            c.total_distance_km for c in unique_candidates
        ]

        durations = [
            c.total_duration_min for c in unique_candidates
        ]

        costs = [
            c.operating_cost_inr for c in unique_candidates
        ]

        def normalize(value, values):

            minimum = min(values)
            maximum = max(values)

            if maximum == minimum:
                return 0.0

            return (
                (value - minimum)
                / (maximum - minimum)
            )

        def balanced_score(candidate):

            distance_score = normalize(
                candidate.total_distance_km,
                distances
            )

            duration_score = normalize(
                candidate.total_duration_min,
                durations
            )

            cost_score = normalize(
                candidate.operating_cost_inr,
                costs
            )

            return (
                distance_score
                + duration_score
                + cost_score
            ) / 3

        ranked = sorted(
            unique_candidates,
            key=balanced_score
        )

        best_score = balanced_score(ranked[0])

        tied_best = [
            c for c in ranked
            if isclose(
                balanced_score(c),
                best_score,
                rel_tol=1e-9,
                abs_tol=1e-9
            )
        ]

    # ---------------------------------
    # SELECT ALTERNATIVES
    # Show ALL best-tied candidates.
    # Otherwise show up to two candidates.
    # ---------------------------------

    if len(tied_best) > 1:
        selected = tied_best
    else:
        selected = ranked[:2]

    return selected, len(unique_candidates), len(tied_best)


# ---------------------------------
# 4. ROUTE ALTERNATIVES API
# ---------------------------------

@router.post("/")
def get_route_alternatives(request: RouteAlternativesRequest):

    ranked_candidates, distinct_count, tied_best_count = (
        rank_candidates(
            request.candidates,
            request.preference
        )
    )

    if distinct_count == 1:

        message = (
            "Only one distinct route is available. "
            "No alternative route can be displayed."
        )

    elif tied_best_count > 1:

        message = (
            "Multiple routes have the same best score "
            "for the selected preference."
        )

    else:

        message = (
            "Route alternatives evaluated successfully."
        )

    return {
        "message": message,
        "preference": request.preference,
        "candidate_count": len(request.candidates),
        "distinct_route_count": distinct_count,
        "tied_best_count": tied_best_count,
        "alternatives": [
            candidate.model_dump()
            for candidate in ranked_candidates
        ]
    }


# ---------------------------------
# 5. SAVE ALTERNATIVES ANALYSIS
# ---------------------------------

@router.post("/save")
def save_route_alternatives(
    request: RouteAlternativesRequest,
    user_id: str = Depends(get_current_user_id),
):
    # Store the submitted candidates and preference.
    candidates = [
        candidate.model_dump()
        for candidate in request.candidates
    ]

    record = save_alternatives(
        user_id=user_id,
        preference=request.preference,
        candidates=candidates,
    )

    return {
        "success": True,
        "message": "Route alternatives analysis saved successfully.",
        "record": record,
    }


# ---------------------------------
# 6. GET USER ALTERNATIVES HISTORY
# ---------------------------------

@router.get("/history")
def get_route_alternatives_history(
    user_id: str = Depends(get_current_user_id),
):
    records = get_user_alternatives(user_id)

    return {
        "success": True,
        "count": len(records),
        "records": records,
    }


# ---------------------------------
# 7. DELETE SAVED ALTERNATIVES
# ---------------------------------

@router.delete("/{record_id}")
def delete_route_alternatives(
    record_id: str,
    user_id: str = Depends(get_current_user_id),
):
    try:
        record_uuid = str(UUID(record_id))
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="Invalid alternatives record ID.",
        )

    deleted = delete_user_alternatives(
        record_id=record_uuid,
        user_id=user_id,
    )

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Alternatives record not found.",
        )

    return {
        "success": True,
        "message": "Route alternatives record deleted successfully.",
    }
