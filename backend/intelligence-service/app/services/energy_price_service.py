# Temporary estimated energy prices.
# These are fallback values, not live market prices.

ESTIMATED_ENERGY_PRICES = {
    "petrol": {
        "price": 105.0,
        "unit": "litre"
    },
    "diesel": {
        "price": 95.0,
        "unit": "litre"
    },
    "cng": {
        "price": 85.0,
        "unit": "kg"
    },
    "electric": {
        "price": 8.0,
        "unit": "kWh"
    }
}


def get_estimated_energy_price(energy_type: str):
    """
    Return a predefined estimated price for the selected energy type.
    """

    energy_type = energy_type.lower()

    if energy_type not in ESTIMATED_ENERGY_PRICES:
        raise ValueError("Unsupported energy type")

    return {
        "energy_type": energy_type,
        "price_inr_per_unit": ESTIMATED_ENERGY_PRICES[energy_type]["price"],
        "unit": ESTIMATED_ENERGY_PRICES[energy_type]["unit"],
        "source": "predefined_estimate",
        "is_estimated": True,
        "last_updated": None
    }