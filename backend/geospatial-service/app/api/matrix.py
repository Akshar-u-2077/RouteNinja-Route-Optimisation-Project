
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, model_validator
import httpx

from app.services.matrix_service import get_distance_duration_matrix

router = APIRouter(prefix="/matrix", tags=["Distance Matrix"])


class Coordinate(BaseModel):
    id: str = Field(min_length=1)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


class MatrixRequest(BaseModel):
    locations: list[Coordinate] = Field(min_length=2, max_length=10)

    @model_validator(mode="after")
    def validate_unique_ids(self):
        ids = [location.id for location in self.locations]

        if len(ids) != len(set(ids)):
            raise ValueError("Location IDs must be unique")

        return self


@router.post("/")
async def generate_matrix(request: MatrixRequest):
    try:
        locations = [
            location.model_dump()
            for location in request.locations
        ]

        result = await get_distance_duration_matrix(locations)

        return {
            "message": "Distance and duration matrices generated successfully",
            "location_order": [
                location.id for location in request.locations
            ],
            **result
        }

    except httpx.HTTPError:
        raise HTTPException(
            status_code=502,
            detail="OSRM table service is unavailable"
        )

    except (ValueError, KeyError):
        raise HTTPException(
            status_code=502,
            detail="Unable to generate distance and duration matrices"
        )
