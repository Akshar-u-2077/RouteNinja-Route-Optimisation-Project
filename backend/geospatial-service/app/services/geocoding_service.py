import httpx


NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"


async def geocode_address(address: str):

    params = {
        "q": address,
        "format": "json",
        "limit": 5
    }

    headers = {
        "User-Agent": "RouteNinja/1.0 (B.Tech Minor Project)"
    }

    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.get(
            NOMINATIM_URL,
            params=params,
            headers=headers
        )

        response.raise_for_status()
        results = response.json()

    return [
        {
            "display_name": result["display_name"],
            "latitude": float(result["lat"]),
            "longitude": float(result["lon"])
        }
        for result in results
    ]