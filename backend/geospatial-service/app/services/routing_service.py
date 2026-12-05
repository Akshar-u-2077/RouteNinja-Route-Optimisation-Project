import httpx

OSRM_BASE_URL = "https://router.project-osrm.org/route/v1/driving"


async def get_road_route(
    start_latitude: float,
    start_longitude: float,
    end_latitude: float,
    end_longitude: float
):
    coordinates = (
        f"{start_longitude},{start_latitude};"
        f"{end_longitude},{end_latitude}"
    )

    url = f"{OSRM_BASE_URL}/{coordinates}"

    params = {
        "overview": "full",
        "geometries": "geojson"
    }

    async with httpx.AsyncClient(timeout=20.0) as client:
        response = await client.get(url, params=params)
        response.raise_for_status()
        data = response.json()

    if data.get("code") != "Ok" or not data.get("routes"):
        return None

    route = data["routes"][0]

    return {
        "distance_km": round(route["distance"] / 1000, 2),
        "duration_minutes": round(route["duration"] / 60, 2),
        "geometry": route["geometry"]
    }