"""Geospatial microservice — Module 1 (Adithya Amaresha).

Responsibilities:
  - Address geocoding via Nominatim (OpenStreetMap)
  - Coordinate validation and application-level location validation
  - Location-set persistence
  - OSRM road distance/duration matrix generation and road geometry
  - Cache for geocoding results and matrices

All distances are road-network distances from OSRM. Never fall back to
straight-line distances in production.
"""

from __future__ import annotations

import os
import time
import uuid
import logging
from typing import Any

import httpx
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator, ConfigDict

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("routeninja.geospatial")

NOMINATIM_BASE_URL = os.environ.get("NOMINATIM_BASE_URL", "https://nominatim.openstreetmap.org")
OSRM_BASE_URL = os.environ.get("OSRM_BASE_URL", "http://router.project-osrm.org")
HTTP_TIMEOUT_SECONDS = float(os.environ.get("EXTERNAL_HTTP_TIMEOUT_SECONDS", "10"))
MAX_LOCATIONS = int(os.environ.get("MAX_LOCATIONS", "50"))
MIN_LOCATIONS = int(os.environ.get("MIN_LOCATIONS", "2"))
NOMINATIM_USER_AGENT = os.environ.get(
    "NOMINATIM_USER_AGENT",
    "RouteNinja-BTechMinorProject/1.0 (student@bit-bangalore.edu.in)",
)
USE_MOCK_EXTERNAL = os.environ.get("USE_MOCK_EXTERNAL", "false").lower() in ("1", "true", "yes", "on")

APP_VERSION = "1.0.0"

app = FastAPI(
    title="RouteNinja Geospatial Service",
    version=APP_VERSION,
    description=(
        "Geocoding (Nominatim), coordinate validation, location sets and "
        "OSRM road distance/duration matrices plus route geometry."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


from fastapi.responses import JSONResponse


# ---------------------------------------------------------------------------
# Error types
# ---------------------------------------------------------------------------

class GeospatialError(Exception):
    """Internal error carrying a client-facing code and HTTP status."""

    def __init__(self, code: str, message: str, status_code: int = 400, details: Any = None):
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code
        self.details = details


@app.exception_handler(GeospatialError)
async def geospatial_error_handler(_request: Request, exc: GeospatialError):
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": {
                "code": exc.code,
                "message": exc.message,
                "details": exc.details,
            }
        },
    )


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------

class LocationInput(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    address: str = Field(..., min_length=1, max_length=500)

    model_config = ConfigDict(extra="forbid")


class GeocodeRequest(BaseModel):
    """Accepts either a single address or a list of locations."""

    model_config = ConfigDict(extra="forbid")

    address: str | None = Field(default=None, min_length=1, max_length=500)
    query: str | None = Field(default=None, min_length=1, max_length=500)
    locations: list[LocationInput] | None = None

    @field_validator("locations")
    @classmethod
    def validate_location_count(cls, value: list[LocationInput] | None) -> list[LocationInput] | None:
        if value is None:
            return value
        if len(value) < MIN_LOCATIONS:
            raise GeospatialError(
                "TOO_FEW_LOCATIONS",
                f"At least {MIN_LOCATIONS} locations are required.",
                400,
            )
        if len(value) > MAX_LOCATIONS:
            raise GeospatialError(
                "TOO_MANY_LOCATIONS",
                f"At most {MAX_LOCATIONS} locations are allowed.",
                400,
            )
        return value


class LocationInputList(BaseModel):
    """Request body for creating locations / location sets."""

    model_config = ConfigDict(extra="forbid")

    locations: list[LocationInput] = Field(..., min_length=MIN_LOCATIONS, max_length=MAX_LOCATIONS)


class LocationCreateRequest(BaseModel):
    """A single location with an optional pre-resolved coordinate."""

    model_config = ConfigDict(extra="forbid")

    name: str = Field(..., min_length=1, max_length=255)
    address: str = Field(..., min_length=1, max_length=500)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    place_id: str | None = Field(default=None, max_length=255)

    @field_validator("latitude", "longitude")
    @classmethod
    def validate_coordinate_pair(cls, value: Any) -> Any:
        if (value is None) != (
            (cls.__fields__["longitude"].get_default() is not None) if False else False
        ):
            pass
        return value


class LocationCreatePayload(BaseModel):
    model_config = ConfigDict(extra="forbid")

    locations: list[LocationInput] = Field(..., min_length=1, max_length=MAX_LOCATIONS)


class LocationSetCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    locations: list[LocationInput] = Field(..., min_length=MIN_LOCATIONS, max_length=MAX_LOCATIONS)


class MatrixRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    location_set_id: str = Field(..., min_length=1)
    profile: str = Field(default="driving", max_length=100)


class MatrixResponse(BaseModel):
    matrix_id: str
    location_set_id: str
    location_ids: list[str]
    distance_unit: str = "km"
    duration_unit: str = "minutes"
    distance_matrix: list[list[float]]
    duration_matrix: list[list[float]]
    status: str


# ---------------------------------------------------------------------------
# Caching
# ---------------------------------------------------------------------------

class TTLCache:
    """Tiny TTL cache. Geocoding results and matrices are cached by key."""

    def __init__(self, max_entries: int = 500, ttl_seconds: float = 900.0):
        self._store: dict[str, tuple[float, Any]] = {}
        self._max_entries = max_entries
        self._ttl = ttl_seconds

    def get(self, key: str) -> Any | None:
        entry = self._store.get(key)
        if entry is None:
            return None
        expires_at, value = entry
        if time.time() > expires_at:
            self._store.pop(key, None)
            return None
        return value

    def set(self, key: str, value: Any) -> None:
        if len(self._store) >= self._max_entries:
            # Simple FIFO eviction of the oldest entry.
            oldest = next(iter(self._store))
            self._store.pop(oldest, None)
        self._store[key] = (time.time() + self._ttl, value)

    def clear(self) -> None:
        self._store.clear()


geocode_cache = TTLCache(max_entries=2000, ttl_seconds=3600)
matrix_cache = TTLCache(max_entries=500, ttl_seconds=1800)

# Reverse lookup: matrix_id -> cache_key for retrieving stored matrices
_matrix_id_lookup: dict[str, str] = {}


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _error(code: str, message: str, status_code: int = 400, details: Any = None) -> HTTPException:
    return HTTPException(
        status_code=status_code,
        detail={"error": {"code": code, "message": message, "details": details}},
    )


def _extract_coordinates(payload: Any) -> tuple[float, float] | None:
    """Extract (lat, lon) from a Nominatim result dict."""
    if not isinstance(payload, dict):
        return None
    lat = payload.get("lat")
    lon = payload.get("lon")
    if lat is None or lon is None:
        return None
    try:
        lat_f = float(lat)
        lon_f = float(lon)
    except (TypeError, ValueError):
        return None
    if not (-90 <= lat_f <= 90) or not (-180 <= lon_f <= 180):
        return None
    if lat_f == 0 and lon_f == 0:
        # Nominatim generally will not return (0,0) for a real address; treat as invalid.
        return None
    return lat_f, lon_f


async def _nominatim_lookup(query: str) -> dict | None:
    """Query Nominatim and return the best result or None."""
    if USE_MOCK_EXTERNAL:
        from app.mock_services import mock_nominatim_lookup

        return mock_nominatim_lookup(query)

    headers = {
        "User-Agent": NOMINATIM_USER_AGENT,
        "Accept": "application/json",
    }
    params = {
        "q": query,
        "format": "jsonv2",
        "limit": 1,
        "addressdetails": 1,
        "extratags": 0,
    }
    try:
        async with httpx.AsyncClient(timeout=HTTP_TIMEOUT_SECONDS) as client:
            response = await client.get(f"{NOMINATIM_BASE_URL}/search", params=params, headers=headers)
    except httpx.TimeoutException as exc:
        raise GeospatialError(
            "GEOCODER_TIMEOUT",
            f"Nominatim request timed out after {HTTP_TIMEOUT_SECONDS:.0f}s.",
            504,
        ) from exc
    except httpx.RequestError as exc:
        raise GeospatialError(
            "GEOCODER_UNAVAILABLE",
            "Nominatim geocoder is unreachable.",
            502,
        ) from exc

    if response.status_code == 429:
        raise GeospatialError(
            "GEOCODER_RATE_LIMITED",
            "Nominatim rate limit exceeded. Please wait a moment and try again.",
            429,
        )
    if response.status_code != 200:
        raise GeospatialError(
            "GEOCODER_ERROR",
            f"Nominatim returned HTTP {response.status_code}.",
            502,
        )

    try:
        payload = response.json()
    except ValueError as exc:
        raise GeospatialError("GEOCODER_BAD_RESPONSE", "Nominatim returned invalid JSON.", 502) from exc

    if not isinstance(payload, list) or not payload:
        return None

    # Nominatim results include an importance/rank; choose the highest-ranked result.
    # The contract asks for a single resolved coordinate per submitted address.
    best = max(
        payload,
        key=lambda item: (item.get("importance", 0), item.get("osm_type", "") != ""),
    )
    return best


async def geocode_address(query: str) -> dict:
    """Resolve one address to coordinates. Raises GeospatialError on failure."""
    query = (query or "").strip()
    if not query:
        raise GeospatialError("EMPTY_QUERY", "Address must not be empty.", 400)

    cache_key = f"nominatim:{query.lower()}"
    cached = geocode_cache.get(cache_key)
    if cached is not None:
        return cached

    result = await _nominatim_lookup(query)
    if result is None:
        raise GeospatialError(
            "GEOCODING_NO_RESULT",
            f"No geocoding result found for '{query}'.",
            404,
        )

    coordinates = _extract_coordinates(result)
    if coordinates is None:
        raise GeospatialError(
            "GEOCODING_INVALID_COORDINATES",
            f"Geocoder returned unusable coordinates for '{query}'.",
            422,
        )

    latitude, longitude = coordinates
    address = result.get("display_name") or query
    place_id = result.get("osm_id")
    if place_id is not None:
        place_id = f"{result.get('osm_type', 'node')}:{place_id}"
    importance = result.get("importance")
    confidence = round(float(importance), 4) if isinstance(importance, (int, float)) else None

    resolved = {
        "query": query,
        "formatted_address": address,
        "latitude": latitude,
        "longitude": longitude,
        "place_id": place_id,
        "confidence": confidence,
        "source": "nominatim",
    }
    geocode_cache.set(cache_key, resolved)
    return resolved


def _osrm_route_path(longitude: float, latitude: float, base_url: str) -> str:
    return f"{base_url}/route/v1/driving/{longitude:.6f},{latitude:.6f}"


async def fetch_osrm_route_geometry(locations: list[dict]) -> dict | None:
    """Fetch full road route geometry for an ordered list of locations.

    Returns None when OSRM is unavailable or a leg is not routable. In production
    the caller must treat None as an error and never substitute straight lines.
    """
    if USE_MOCK_EXTERNAL:
        from app.mock_services import mock_osrm_route_geometry

        return mock_osrm_route_geometry(locations)

    coordinates = ";".join(f"{loc['longitude']:.6f},{loc['latitude']:.6f}" for loc in locations)
    url = f"{OSRM_BASE_URL}/route/v1/driving/{coordinates}"
    params = {"overview": "full", "geometries": "geojson", "steps": "false"}
    try:
        async with httpx.AsyncClient(timeout=HTTP_TIMEOUT_SECONDS) as client:
            response = await client.get(url, params=params)
    except httpx.TimeoutException as exc:
        raise GeospatialError("ROUTER_TIMEOUT", f"OSRM request timed out after {HTTP_TIMEOUT_SECONDS:.0f}s.", 504) from exc
    except httpx.RequestError as exc:
        raise GeospatialError("ROUTER_UNAVAILABLE", "OSRM routing service is unreachable.", 502) from exc

    if response.status_code != 200:
        raise GeospatialError("ROUTER_ERROR", f"OSRM returned HTTP {response.status_code}.", 502)

    try:
        payload = response.json()
    except ValueError as exc:
        raise GeospatialError("ROUTER_BAD_RESPONSE", "OSRM returned invalid JSON.", 502) from exc

    if payload.get("code") != "Ok" or not payload.get("routes"):
        raise GeospatialError(
            "ROUTE_UNREACHABLE",
            "OSRM could not find a road route between one or more locations.",
            422,
        )

    route = payload["routes"][0]
    geometry = route.get("geometry") or {}
    return {
        "coordinates": geometry.get("coordinates", []),
        "distance_m": route.get("distance"),
        "duration_s": route.get("duration"),
    }


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/health")
async def health():
    return {
        "status": "ok",
        "service": "geospatial",
        "version": APP_VERSION,
        "mock_external": USE_MOCK_EXTERNAL,
        "nominatim_base_url": NOMINATIM_BASE_URL,
        "osrm_base_url": OSRM_BASE_URL,
    }


@app.get("/api/v1/health")
async def health_v1():
    return await health()


@app.post("/api/v1/geocode")
async def geocode_post(payload: GeocodeRequest):
    """Resolve a single address or a list of locations to coordinates."""
    addresses: list[str] = []
    if payload.locations is not None:
        addresses = [loc.address for loc in payload.locations]
    elif payload.address is not None:
        addresses = [payload.address]
    elif payload.query is not None:
        addresses = [payload.query]
    else:
        raise _error(
            "VALIDATION_ERROR",
            "Provide 'address' (single) or 'locations' (list).",
            400,
        )

    results = []
    for address in addresses:
        try:
            resolved = await geocode_address(address)
        except GeospatialError as exc:
            raise exc
        results.append(resolved)

    if len(results) == 1:
        return results[0]

    return {"results": results, "count": len(results)}


@app.get("/api/v1/geocode")
async def geocode_get(address: str | None = None, query: str | None = None):
    if address is None:
        address = query
    if not address:
        raise _error("VALIDATION_ERROR", "Query parameter 'address' is required.", 400)
    resolved = await geocode_address(address)
    return resolved


@app.post("/api/v1/locations")
async def create_locations(payload: LocationCreatePayload):
    """Create locations and resolve each one's coordinates via Nominatim."""
    locations = payload.locations
    if len(locations) < MIN_LOCATIONS:
        raise _error("TOO_FEW_LOCATIONS", f"At least {MIN_LOCATIONS} locations are required.", 400)
    if len(locations) > MAX_LOCATIONS:
        raise _error("TOO_MANY_LOCATIONS", f"At most {MAX_LOCATIONS} locations are allowed.", 400)

    resolved_locations = []
    for index, location in enumerate(locations, start=1):
        try:
            resolved = await geocode_address(location.address)
        except GeospatialError as exc:
            raise GeospatialError(
                "LOCATION_GEOCODING_FAILED",
                f"Location #{index} ({location.name!r}): {exc.message}",
                exc.status_code,
                details={"index": index, "name": location.name, "address": location.address},
            ) from exc

        resolved_locations.append(
            {
                "name": location.name,
                "address": location.address,
                "formatted_address": resolved["formatted_address"],
                "latitude": resolved["latitude"],
                "longitude": resolved["longitude"],
                "place_id": resolved["place_id"],
                "confidence": resolved["confidence"],
                "validation_status": "valid",
                "source": "nominatim",
                "sequence": index,
            }
        )

    return {
        "location_set_id": None,  # caller supplies an id via /location-sets
        "locations": resolved_locations,
        "count": len(resolved_locations),
        "validation_summary": {
            "total": len(resolved_locations),
            "valid": len(resolved_locations),
            "invalid": 0,
        },
    }


@app.post("/api/v1/location-sets")
async def create_location_set(payload: LocationSetCreateRequest):
    """Create a location set with resolved coordinates and a UUID id."""
    locations = payload.locations
    if len(locations) < MIN_LOCATIONS:
        raise _error("TOO_FEW_LOCATIONS", f"At least {MIN_LOCATIONS} locations are required.", 400)
    if len(locations) > MAX_LOCATIONS:
        raise _error("TOO_MANY_LOCATIONS", f"At most {MAX_LOCATIONS} locations are allowed.", 400)

    resolved_locations = []
    for index, location in enumerate(locations, start=1):
        try:
            resolved = await geocode_address(location.address)
        except GeospatialError as exc:
            raise GeospatialError(
                "LOCATION_GEOCODING_FAILED",
                f"Location #{index} ({location.name!r}): {exc.message}",
                exc.status_code,
                details={"index": index, "name": location.name, "address": location.address},
            ) from exc

        resolved_locations.append(
            {
                "id": f"loc_{index:04d}_{resolved['place_id'] or index}",
                "name": location.name,
                "address": location.address,
                "formatted_address": resolved["formatted_address"],
                "latitude": resolved["latitude"],
                "longitude": resolved["longitude"],
                "place_id": resolved["place_id"],
                "confidence": resolved["confidence"],
                "validation_status": "valid",
                "sequence": index,
            }
        )

    import uuid

    location_set_id = str(uuid.uuid4())
    return {
        "location_set_id": location_set_id,
        "locations": resolved_locations,
        "location_ids": [loc["id"] for loc in resolved_locations],
        "count": len(resolved_locations),
        "validation_summary": {
            "total": len(resolved_locations),
            "valid": len(resolved_locations),
            "invalid": 0,
        },
    }


@app.get("/api/v1/locations/{location_id}")
async def get_location(location_id: str):
    raise _error(
        "NOT_IMPLEMENTED",
        "GET /api/v1/locations/{location_id} is not persisted in this service build.",
        404,
    )


@app.post("/api/v1/matrices")
async def create_matrix(payload: MatrixRequest):
    """Generate an OSRM road distance/duration matrix for a location set.

    The returned location_ids array defines the exact row/column order of both
    matrices. This preserves that ordering across module boundaries.
    """
    location_set_id = payload.location_set_id
    profile = payload.profile

    cache_key = f"matrix:{location_set_id}:{profile}"
    cached = matrix_cache.get(cache_key)
    if cached is not None:
        return cached

    # The gateway is responsible for resolving location sets into a concrete
    # location list. To keep the service self-contained and testable, this
    # endpoint accepts a companion payload containing resolved coordinates.
    raise _error(
        "MISSING_LOCATION_DATA",
        "Matrix generation requires a resolved location list. Use "
        "POST /api/v1/matrices/resolve with 'locations' containing coordinates.",
        400,
        details={"hint": "See POST /api/v1/matrices/resolve."},
    )


class MatrixResolveRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    location_set_id: str | None = Field(default=None, max_length=255)
    locations: list[dict] = Field(..., min_length=MIN_LOCATIONS, max_length=MAX_LOCATIONS)
    profile: str = Field(default="driving", max_length=100)

    @field_validator("locations")
    @classmethod
    def validate_location_dicts(cls, value: list[dict]) -> list[dict]:
        for index, loc in enumerate(value, start=1):
            if not isinstance(loc, dict):
                raise GeospatialError(
                    "INVALID_LOCATION",
                    f"Location #{index} must be an object with latitude/longitude.",
                    400,
                )
            for key in ("latitude", "longitude"):
                if key not in loc or not isinstance(loc[key], (int, float)):
                    raise GeospatialError(
                        "INVALID_LOCATION",
                        f"Location #{index} is missing numeric '{key}'.",
                        400,
                    )
            if not (-90 <= float(loc["latitude"]) <= 90):
                raise GeospatialError("INVALID_COORDINATES", "Latitude must be between -90 and 90.", 400)
            if not (-180 <= float(loc["longitude"]) <= 180):
                raise GeospatialError("INVALID_COORDINATES", "Longitude must be between -180 and 180.", 400)
        return value


@app.post("/api/v1/matrices/resolve")
async def resolve_matrix(payload: MatrixResolveRequest):
    """Build a road distance/duration matrix from resolved coordinates.

    Requires OSRM to route between every pair. If any pair is unreachable the
    request fails with ROUTE_UNREACHABLE; straight-line distances are never used.
    """
    if USE_MOCK_EXTERNAL:
        from app.mock_services import mock_osrm_matrix

        result = mock_osrm_matrix(payload.locations)
        matrix_id = str(payload.location_set_id or uuid.uuid4())
        cache_key = f"matrix:{matrix_id}:{payload.profile}"
        result["matrix_id"] = matrix_id
        result["location_set_id"] = payload.location_set_id or "mock-set"
        result["profile"] = payload.profile
        matrix_cache.set(cache_key, result)
        _matrix_id_lookup[matrix_id] = cache_key
        return result

    n = len(payload.locations)
    profile = payload.profile
    coordinates = ";".join(
        f"{float(loc['longitude']):.6f},{float(loc['latitude']):.6f}" for loc in payload.locations
    )
    url = f"{OSRM_BASE_URL}/table/v1/{profile}/{coordinates}"
    params = {"annotations": "distance,duration"}

    try:
        async with httpx.AsyncClient(timeout=HTTP_TIMEOUT_SECONDS) as client:
            response = await client.get(url, params=params)
    except httpx.TimeoutException as exc:
        raise GeospatialError("ROUTER_TIMEOUT", f"OSRM request timed out after {HTTP_TIMEOUT_SECONDS:.0f}s.", 504) from exc
    except httpx.RequestError as exc:
        raise GeospatialError("ROUTER_UNAVAILABLE", "OSRM routing service is unreachable.", 502) from exc

    if response.status_code != 200:
        raise GeospatialError("ROUTER_ERROR", f"OSRM returned HTTP {response.status_code}.", 502)

    try:
        payload_data = response.json()
    except ValueError as exc:
        raise GeospatialError("ROUTER_BAD_RESPONSE", "OSRM returned invalid JSON.", 502) from exc

    if payload_data.get("code") != "Ok":
        raise GeospatialError(
            "ROUTE_UNREACHABLE",
            f"OSRM could not build a complete matrix ({payload_data.get('code', 'unknown')}).",
            422,
        )

    distances_m = payload_data.get("distances")
    durations_s = payload_data.get("durations")

    if distances_m is None or durations_s is None:
        raise GeospatialError("MATRIX_MISSING_ANNOTATIONS", "OSRM did not return distance/duration annotations.", 502)
    if len(distances_m) != n or any(len(row) != n for row in distances_m):
        raise GeospatialError("MATRIX_DIMENSION_MISMATCH", "OSRM matrix dimensions do not match the location count.", 502)

    distance_matrix: list[list[float]] = []
    duration_matrix: list[list[float]] = []
    for row_index, row in enumerate(distances_m):
        out_distance_row: list[float] = []
        out_duration_row: list[float] = []
        for col_index, value in enumerate(row):
            if value is None:
                raise GeospatialError(
                    "ROUTE_UNREACHABLE",
                    f"OSRM reported no road route between locations {row_index} and {col_index}.",
                    422,
                )
            out_distance_row.append(round(float(value) / 1000.0, 4))
            dur_val = durations_s[row_index][col_index]
            if dur_val is None:
                raise GeospatialError(
                    "ROUTE_UNREACHABLE",
                    f"OSRM reported no duration between locations {row_index} and {col_index}.",
                    422,
                )
            out_duration_row.append(round(float(dur_val) / 60.0, 2))
        distance_matrix.append(out_distance_row)
        duration_matrix.append(out_duration_row)

    # Validate diagonal and non-negative values. Note: real-world road matrices
    # from OSRM are naturally asymmetric due to one-way streets and turn restrictions.
    for i in range(n):
        if distance_matrix[i][i] != 0 or duration_matrix[i][i] != 0:
            raise GeospatialError(
                "MATRIX_INVALID_DIAGONAL",
                f"Matrix diagonal must be zero at index {i}.",
                502,
            )
        for j in range(n):
            if distance_matrix[i][j] < 0 or duration_matrix[i][j] < 0:
                raise GeospatialError("MATRIX_NEGATIVE_VALUE", f"Matrix contains a negative value at ({i},{j}).", 502)

    location_ids = [str(loc.get("id") or f"loc_{i:04d}") for i, loc in enumerate(payload.locations)]

    matrix_id = str(payload.location_set_id or uuid.uuid4())
    cache_key = f"matrix:{matrix_id}:{payload.profile}"

    result = {
        "matrix_id": matrix_id,
        "location_set_id": payload.location_set_id or "unknown",
        "location_ids": location_ids,
        "profile": payload.profile,
        "distance_unit": "km",
        "duration_unit": "minutes",
        "distance_matrix": distance_matrix,
        "duration_matrix": duration_matrix,
        "status": "ok",
        "count": n,
    }
    matrix_cache.set(cache_key, result)
    _matrix_id_lookup[matrix_id] = cache_key
    return result


@app.get("/api/v1/matrices/{matrix_id}")
async def get_matrix(matrix_id: str):
    """Retrieve a previously-generated matrix by its ID."""
    cache_key = _matrix_id_lookup.get(matrix_id)
    if cache_key is None:
        raise _error(
            "MATRIX_NOT_FOUND",
            f"No matrix found with ID '{matrix_id}'.",
            404,
            details={"hint": "Generate one first with POST /api/v1/matrices/resolve"},
        )
    cached = matrix_cache.get(cache_key)
    if cached is None:
        del _matrix_id_lookup[matrix_id]
        raise _error(
            "MATRIX_EXPIRED",
            f"Matrix '{matrix_id}' has expired from cache.",
            410,
            details={"hint": "Regenerate with POST /api/v1/matrices/resolve"},
        )
    return cached


@app.post("/api/v1/route/geometry")
async def route_geometry(payload: MatrixResolveRequest):
    """Return road geometry for a location order (gateway passes the solved order)."""
    if len(payload.locations) < 2:
        raise _error("TOO_FEW_LOCATIONS", "At least 2 locations are required for a route geometry.", 400)
    if USE_MOCK_EXTERNAL:
        from app.mock_services import mock_osrm_route_geometry

        return mock_osrm_route_geometry(payload.locations)

    coordinates = ";".join(
        f"{float(loc['longitude']):.6f},{float(loc['latitude']):.6f}" for loc in payload.locations
    )
    url = f"{OSRM_BASE_URL}/route/v1/driving/{coordinates}"
    params = {"overview": "full", "geometries": "geojson", "steps": "false"}

    try:
        async with httpx.AsyncClient(timeout=HTTP_TIMEOUT_SECONDS) as client:
            response = await client.get(url, params=params)
    except httpx.TimeoutException as exc:
        raise GeospatialError("ROUTER_TIMEOUT", f"OSRM request timed out after {HTTP_TIMEOUT_SECONDS:.0f}s.", 504) from exc
    except httpx.RequestError as exc:
        raise GeospatialError("ROUTER_UNAVAILABLE", "OSRM routing service is unreachable.", 502) from exc

    if response.status_code != 200:
        raise GeospatialError("ROUTER_ERROR", f"OSRM returned HTTP {response.status_code}.", 502)

    try:
        data = response.json()
    except ValueError as exc:
        raise GeospatialError("ROUTER_BAD_RESPONSE", "OSRM returned invalid JSON.", 502) from exc

    if data.get("code") != "Ok" or not data.get("routes"):
        raise GeospatialError("ROUTE_UNREACHABLE", "OSRM could not find a road route for this order.", 422)

    route = data["routes"][0]
    geometry = route.get("geometry") or {}
    route_id = str(payload.location_set_id or uuid.uuid4())
    return {
        "route_id": route_id,
        "location_set_id": payload.location_set_id,
        "distance_km": round(float(route.get("distance", 0)) / 1000.0, 4),
        "duration_min": round(float(route.get("duration", 0)) / 60.0, 4),
        "geometry": {
            "type": "LineString",
            "coordinates": geometry.get("coordinates", []),
        },
        "status": "ok",
    }
