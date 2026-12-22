from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from pydantic import BaseModel, Field
from typing import List, Optional
import httpx
import os
import uuid
from datetime import datetime

app = FastAPI(title="Geospatial Service", version="1.0.0")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

# API base URLs for inter-service communication
NATOMIM_BASE = os.getenv("NATOMIM_BASE", "https://nominatim.openstreetmap.org")
OSRM_BASE = os.getenv("OSRM_BASE", "http://router.project-osrm.org")

# Pydantic models
class LocationCreate(BaseModel):
    name: str = Field(..., description="Name/description of the location")
    address: Optional[str] = Field(None, description="Street address")
    lat: Optional[float] = Field(None, description="Latitude in decimal degrees")
    lng: Optional[float] = Field(None, description="Longitude in decimal degrees")
    set_name: Optional[str] = Field(None, description="Name of location set to add to")

class LocationResponse(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    address: Optional[str]
    lat: float
    lng: float
    created_at: datetime = Field(default_factory=datetime.utcnow)

class LocationSetCreate(BaseModel):
    name: str = Field(..., description="Name of the location set")
    description: Optional[str] = Field(None, description="Description of the location set")

class LocationSetResponse(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: Optional[str]
    location_count: int = Field(default=0)
    created_at: datetime = Field(default_factory=datetime.utcnow)

class MatrixRequest(BaseModel):
    origins: List[str] = Field(..., description="List of origin location IDs")
    destinations: List[str] = Field(..., description="List of destination location IDs")
    profile: Optional[str] = Field("driving", description="Routing profile: driving, walking, cycling")

class MatrixResponse(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    origins: List[str]
    destinations: List[str]
    duration_matrix: List[List[float]]  # in minutes
    distance_matrix: List[List[float]]  # in km
    generated_at: datetime = Field(default_factory=datetime.utcnow)

class IsolineRequest(BaseModel):
    lat: float = Field(..., description="Center latitude")
    lng: float = Field(..., description="Center longitude")
    range_km: float = Field(..., description="Radius in kilometers")
    mode: str = Field("driving", description="Travel mode")

# Endpoints

@app.get("/locations", response_model=List[LocationResponse])
async def list_locations():
    """List all stored locations from the workspace schema."""
    # TODO: Query workspace schema for locations
    return []

@app.post("/locations", response_model=LocationResponse, status_code=201)
async def create_location(location: LocationCreate):
    """Create a new location. If address is provided, geocode via Nominatim."""
    # TODO: Store in workspace.locations table
    # If address provided, geocode and update lat/lng
    location_id = str(uuid.uuid4())
    return LocationResponse(
        id=location_id,
        name=location.name,
        address=location.address,
        lat=location.lat or 0.0,
        lng=location.lng or 0.0
    )

@app.get("/locations/{location_id}", response_model=LocationResponse)
async def get_location(location_id: str):
    """Get a single location by ID."""
    # TODO: Query workspace.locations by ID
    return LocationResponse(
        id=location_id,
        name="Sample Location",
        lat=0.0,
        lng=0.0
    )

@app.post("/location-sets", response_model=LocationSetResponse, status_code=201)
async def create_location_set(set_data: LocationSetCreate):
    """Create a new location set."""
    # TODO: Store in workspace.location_sets table
    return LocationSetResponse(
        id=str(uuid.uuid4()),
        name=set_data.name,
        description=set_data.description,
        location_count=0
    )

@app.get("/location-sets/{set_id}", response_model=LocationSetResponse)
async def get_location_set(set_id: str):
    """Get a location set by ID."""
    # TODO: Query workspace.location_sets by ID
    return LocationSetResponse(
        id=set_id,
        name="Sample Location Set",
        location_count=0
    )

@app.post("/matrices", response_model=MatrixResponse, status_code=201)
async def create_matrix(matrix: MatrixRequest):
    """Generate a road distance/duration matrix using OSRM."""
    try:
        # Query OSRM for distance/duration matrix
        origins_str = ";".join(matrix.origins)
        destinations_str = ";".join(matrix.destinations)
        url = f"{OSRM_BASE}/route/v1/driving/{origins_str};{destinations_str}"

        async with httpx.AsyncClient() as client:
            response = await client.get(url, timeout=30.0)
            response.raise_for_status()
            data = response.json()

        # Parse OSRM response into matrix format
        durations = []
        distances = []

        if "routes" in data and data["routes"]:
            route = data["routes"][0]
            duration_vals = route["duration"]  # in seconds
            distance_vals = route["distance"]  # in meters

            # Convert to minutes and km, build matrix
            num_origins = len(matrix.origins)
            num_destinations = len(matrix.destinations)

            dur_matrix = []
            dist_matrix = []

            for i in range(num_origins):
                dur_row = []
                dist_row = []
                for j in range(num_destinations):
                    idx = i * num_destinations + j
                    dur_row.append(round(duration_vals[idx] / 60, 2))  # seconds to minutes
                    dist_row.append(round(distance_vals[idx] / 1000, 2))  # meters to km
                dur_matrix.append(dur_row)
                dist_matrix.append(dist_row)
        else:
            # Return empty matrix if no routes found
            dur_matrix = [[0.0 for _ in range(num_destinations)] for _ in range(num_origins)]
            dist_matrix = [[0.0 for _ in range(num_destinations)] for _ in range(num_origins)]

        return MatrixResponse(
            origins=matrix.origins,
            destinations=matrix.destinations,
            duration_matrix=dur_matrix,
            distance_matrix=dist_matrix
        )

    except httpx.HTTPError as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"OSRM service error: {str(e)}"
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Matrix generation failed: {str(e)}"
        )

@app.get("/matrices/{matrix_id}", response_model=MatrixResponse)
async def get_matrix(matrix_id: str):
    """Get a generated matrix by ID."""
    # TODO: Query workspace.matrices by ID
    return MatrixResponse(
        id=matrix_id,
        origins=[],
        destinations=[],
        duration_matrix=[],
        distance_matrix=[]
    )

@app.post("/isolines", response_model=dict)
async def generate_isoline(request: IsolineRequest):
    """Generate an isoline (reachable area) polygon for a given point and range."""
    try:
        url = f"{OSRM_BASE}/route/v1/driving/{request.lng},{request.lat}"

        async with httpx.AsyncClient() as client:
            response = await client.get(url, params={"range": request.range_km * 1000}, timeout=30.0)
            response.raise_for_status()
            data = response.json()

        return {
            "polygon": data.get("annotations", {}).get("route_summary", {}),
            "center": {"lat": request.lat, "lng": request.lng},
            "range_km": request.range_km
        }

    except httpx.HTTPError as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"OSRM service error: {str(e)}"
        )
