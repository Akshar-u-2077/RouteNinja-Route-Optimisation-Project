
import json
from uuid import UUID

from sqlalchemy import text

from app.database import SessionLocal


def save_simulation(
    user_id: str,
    original_route: list,
    scenario: dict,
    simulated_route: list,
    comparison_result: dict | None = None,
) -> dict:
    """Save a user's explicitly requested simulation."""

    user_uuid = UUID(user_id)
    db = SessionLocal()

    try:
        result = db.execute(
            text("""
                INSERT INTO intelligence.simulation_runs (
                    user_id,
                    original_route,
                    scenario,
                    simulated_route,
                    comparison_result
                )
                VALUES (
                    :user_id,
                    CAST(:original_route AS JSONB),
                    CAST(:scenario AS JSONB),
                    CAST(:simulated_route AS JSONB),
                    CAST(:comparison_result AS JSONB)
                )
                RETURNING id, created_at
            """),
            {
                "user_id": str(user_uuid),
                "original_route": json.dumps(original_route),
                "scenario": json.dumps(scenario),
                "simulated_route": json.dumps(simulated_route),
                "comparison_result": (
                    json.dumps(comparison_result)
                    if comparison_result is not None
                    else None
                ),
            },
        )

        record = result.mappings().one()
        db.commit()

        return {
            "id": str(record["id"]),
            "user_id": str(user_uuid),
            "created_at": record["created_at"],
        }

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


def get_user_simulations(user_id: str) -> list:
    """Retrieve simulation history belonging to one user."""

    user_uuid = UUID(user_id)
    db = SessionLocal()

    try:
        result = db.execute(
            text("""
                SELECT
                    id,
                    original_route,
                    scenario,
                    simulated_route,
                    comparison_result,
                    created_at
                FROM intelligence.simulation_runs
                WHERE user_id = :user_id
                ORDER BY created_at DESC
            """),
            {"user_id": str(user_uuid)},
        )

        return [
            {
                "id": str(record["id"]),
                "original_route": record["original_route"],
                "scenario": record["scenario"],
                "simulated_route": record["simulated_route"],
                "comparison_result": record["comparison_result"],
                "created_at": record["created_at"],
            }
            for record in result.mappings().all()
        ]

    finally:
        db.close()


def delete_user_simulation(
    record_id: str,
    user_id: str,
) -> bool:
    """Delete a simulation only if it belongs to the given user."""

    record_uuid = UUID(record_id)
    user_uuid = UUID(user_id)
    db = SessionLocal()

    try:
        result = db.execute(
            text("""
                DELETE FROM intelligence.simulation_runs
                WHERE id = :record_id
                  AND user_id = :user_id
            """),
            {
                "record_id": str(record_uuid),
                "user_id": str(user_uuid),
            },
        )

        db.commit()
        return result.rowcount > 0

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()
