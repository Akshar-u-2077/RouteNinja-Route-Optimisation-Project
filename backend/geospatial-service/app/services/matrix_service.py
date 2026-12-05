
import httpx

OSRM_TABLE_URL = "https://router.project-osrm.org/table/v1/driving"


async def get_distance_duration_matrix(locations: list[dict]):
    # Convert coordinates into OSRM format:
    # longitude,latitude;longitude,latitude

    coordinates = ";".join(
        f"{location['longitude']},{location['latitude']}"
        for location in locations
    )

    url = f"{OSRM_TABLE_URL}/{coordinates}"

    params = {
        "annotations": "distance,duration"
    }

    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.get(url, params=params)
        response.raise_for_status()
        data = response.json()

    if data.get("code") != "Ok":
        raise ValueError("Unable to generate distance matrix")

    # Convert metres into kilometres
    distance_matrix_km = [
        [
            round(distance / 1000, 2) if distance is not None else None
            for distance in row
        ]
        for row in data["distances"]
    ]

    # Convert seconds into minutes
    duration_matrix_minutes = [
        [
            round(duration / 60, 2) if duration is not None else None
            for duration in row
        ]
        for row in data["durations"]
    ]

    return {
        "distance_matrix_km": distance_matrix_km,
        "duration_matrix_minutes": duration_matrix_minutes
    }
