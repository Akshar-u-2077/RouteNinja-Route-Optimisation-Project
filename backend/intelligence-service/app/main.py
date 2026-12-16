import logging
from fastapi.responses import JSONResponse
from fastapi import FastAPI, Request
from app.api.health import router as health_router
from app.api.explanations import router as explanations_router
from app.api.alternatives import router as alternatives_router
from app.api.comparisons import router as comparisons_router
from app.api.vehicle_analysis import router as vehicle_analysis_router
from app.api.simulator import router as simulator_router

app = FastAPI(
    title="RouteNinja Intelligence Service",
    description="Route Intelligence and Decision Support API",
    version="1.0.0"
)

logger = logging.getLogger(__name__)


@app.exception_handler(Exception)
async def global_exception_handler(
    request: Request,
    exc: Exception
):
    logger.exception(
        "Unhandled error on %s %s",
        request.method,
        request.url.path
    )

    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "message": "An unexpected internal server error occurred."
        }
    )


@app.get("/")
def root():
    return {
        "message": "Welcome to RouteNinja Intelligence Service",
        "module": "Module 3"
    }


app.include_router(health_router)
app.include_router(explanations_router)
app.include_router(alternatives_router)
app.include_router(comparisons_router)
app.include_router(vehicle_analysis_router)
app.include_router(simulator_router)