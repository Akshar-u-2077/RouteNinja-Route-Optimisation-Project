import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.services.geocoding_service import geocode_address

router = APIRouter(
    prefix="/geocoding",
    tags=["Geocoding"]
)


class GeocodingRequest(BaseModel):
    address: str


@router.post("/")
async def search_address(request: GeocodingRequest):

    try:
        results = await geocode_address(request.address)

        if not results:
            raise HTTPException(
                status_code=404,
                detail="No matching address found"
            )

        return {
            "message": "Geocoding successful",
            "total_results": len(results),
            "results": results
        }

    except httpx.HTTPError:
        raise HTTPException(
            status_code=502,
            detail="Geocoding service is currently unavailable"
        )