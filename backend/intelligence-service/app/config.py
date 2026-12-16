import os
from dotenv import load_dotenv

load_dotenv()

APP_NAME = "RouteNinja Intelligence Service"
APP_DESCRIPTION = "Route Intelligence and Decision Support API"
APP_VERSION = "1.0.0"

DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = int(os.getenv("DB_PORT", "5432"))
DB_NAME = os.getenv("DB_NAME", "routeninja")
DB_USER = os.getenv("DB_USER", "postgres")
DB_PASSWORD = os.getenv("DB_PASSWORD")

if not DB_PASSWORD:
    raise RuntimeError(
        "DB_PASSWORD is missing from the .env file"
    )

ROUTENINJA_INTERNAL_SERVICE_CREDENTIAL = os.getenv(
    "ROUTENINJA_INTERNAL_SERVICE_CREDENTIAL"
)