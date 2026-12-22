"""Mock services for testing when external APIs are unreachable."""

def mock_nominatim_lookup(query: str):
    return {
        "lat": "12.9716",
        "lon": "77.5946",
        "display_name": f"{query}, Bangalore, Karnataka, India",
        "osm_id": 123456,
        "osm_type": "node",
        "importance": 0.8
    }

def mock_osrm_route_geometry(locations: list):
    return {
        "coordinates": [[loc["longitude"], loc["latitude"]] for loc in locations],
        "distance_m": 5000.0,
        "duration_s": 600.0
    }

def mock_osrm_matrix(locations: list):
    n = len(locations)
    return {
        "distances": [[float(i * 1000) for _ in range(n)] for i in range(n)],
        "durations": [[float(i * 120) for _ in range(n)] for i in range(n)],
    }
