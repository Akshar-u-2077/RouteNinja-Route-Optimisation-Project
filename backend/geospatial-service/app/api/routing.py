import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services.routing_service import get_road_route

router = APIRouter(prefix="/routing", tags=["Routing"])


class RoutingRequest(BaseModel):
    start_latitude: float = Field(ge=-90, le=90)
    start_longitude: float = Field(ge=-180, le=180)
    end_latitude: float = Field(ge=-90, le=90)
    end_longitude: float = Field(ge=-180, le=180)


@router.post("/route")
async def calculate_route(request: RoutingRequest):
    try:
        result = await get_road_route(
            start_latitude=request.start_latitude,
            start_longitude=request.start_longitude,
            end_latitude=request.end_latitude,
            end_longitude=request.end_longitude
        )

        if result is None:
            raise HTTPException(
                status_code=404,
                detail="No driving route found"
            )

        return {
            "message": "Road route calculated successfully",
            "route": result
        }

    except httpx.HTTPError:
        raise HTTPException(
            status_code=502,
            detail="OSRM routing service is unavailable"
        )