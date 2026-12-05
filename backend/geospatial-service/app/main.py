from fastapi import FastAPI
from app.api.health import router as health_router
from app.api.locations.routes import router as location_router
from app.api.geocoding import router as geocoding_router
from app.api.routing import router as routing_router
from app.api.matrix import router as matrix_router

app = FastAPI(
    title="RouteNinja Geospatial Service",
    description="Location, geocoding and routing service",
    version="1.0.0"
)


@app.get("/")
def home():
    return {
        "message": "RouteNinja Geospatial Service is running!"
    }


app.include_router(health_router)
app.include_router(location_router)
app.include_router(geocoding_router)
app.include_router(routing_router)
app.include_router(matrix_router)
