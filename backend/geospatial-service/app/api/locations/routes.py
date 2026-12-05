from fastapi import APIRouter
from pydantic import BaseModel
from uuid import uuid4

router = APIRouter(
    prefix="/locations",
    tags=["Locations"]
)


# Temporary location storage
locations = []


# Structure of a delivery location
from pydantic import BaseModel, Field, field_validator


class Location(BaseModel):
    name: str = Field(min_length=1)
    address: str = Field(min_length=1)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)

    @field_validator("name", "address")
    @classmethod
    def validate_not_empty(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("This field cannot be empty")

        return value


# Add a new delivery location
@router.post("/")
def add_location(location: Location):

    new_location = {
        "id": str(uuid4()),
        **location.model_dump()
    }

    locations.append(new_location)

    return {
        "message": "Location added successfully",
        "location": new_location
    }


# Get all delivery locations
@router.get("/")
def get_locations():

    return {
        "total": len(locations),
        "locations": locations
    }