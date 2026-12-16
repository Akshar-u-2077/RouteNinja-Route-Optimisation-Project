
import json
from uuid import UUID

from sqlalchemy import text

from app.database import SessionLocal


def save_comparison(
    user_id: str,
    manual_route: list,
    optimized_route: list,
    manual_metrics: dict,
    optimized_metrics: dict,
    comparison_result: dict,
    selected_priorities: list,
) -> dict:
    """Save a human-versus-algorithm comparison."""

    user_uuid = UUID(user_id)
    db = SessionLocal()

    try:
        result = db.execute(
            text("""
                INSERT INTO intelligence.route_comparisons (
                    user_id,
                    manual_route,
                    optimized_route,
                    manual_metrics,
                    optimized_metrics,
                    comparison_result,
                    selected_priorities
                )
                VALUES (
                    :user_id,
                    CAST(:manual_route AS JSONB),
                    CAST(:optimized_route AS JSONB),
                    CAST(:manual_metrics AS JSONB),
                    CAST(:optimized_metrics AS JSONB),
                    CAST(:comparison_result AS JSONB),
                    CAST(:selected_priorities AS JSONB)
                )
                RETURNING id, created_at
            """),
            {
                "user_id": str(user_uuid),
                "manual_route": json.dumps(manual_route),
                "optimized_route": json.dumps(optimized_route),
                "manual_metrics": json.dumps(manual_metrics),
                "optimized_metrics": json.dumps(optimized_metrics),
                "comparison_result": json.dumps(comparison_result),
                "selected_priorities": json.dumps(selected_priorities),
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


def get_user_comparisons(user_id: str) -> list:
    """Retrieve comparison records belonging to one user."""

    user_uuid = UUID(user_id)
    db = SessionLocal()

    try:
        result = db.execute(
            text("""
                SELECT
                    id,
                    manual_route,
                    optimized_route,
                    manual_metrics,
                    optimized_metrics,
                    comparison_result,
                    selected_priorities,
                    created_at
                FROM intelligence.route_comparisons
                WHERE user_id = :user_id
                ORDER BY created_at DESC
            """),
            {"user_id": str(user_uuid)},
        )

        return [
            {
                "id": str(record["id"]),
                "manual_route": record["manual_route"],
                "optimized_route": record["optimized_route"],
                "manual_metrics": record["manual_metrics"],
                "optimized_metrics": record["optimized_metrics"],
                "comparison_result": record["comparison_result"],
                "selected_priorities": record["selected_priorities"],
                "created_at": record["created_at"],
            }
            for record in result.mappings().all()
        ]

    finally:
        db.close()


def delete_user_comparison(
    record_id: str,
    user_id: str,
) -> bool:
    """Delete a comparison only if it belongs to the given user."""

    record_uuid = UUID(record_id)
    user_uuid = UUID(user_id)
    db = SessionLocal()

    try:
        result = db.execute(
            text("""
                DELETE FROM intelligence.route_comparisons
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
