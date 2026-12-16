
import json
from uuid import UUID

from sqlalchemy import text

from app.database import SessionLocal


def save_alternatives(
    user_id: str,
    preference: str,
    candidates: list,
) -> dict:
    """Save a user's route alternatives analysis."""

    user_uuid = UUID(user_id)

    db = SessionLocal()

    try:
        result = db.execute(
            text("""
                INSERT INTO intelligence.route_alternatives
                    (user_id, preference, candidates)
                VALUES
                    (:user_id, :preference, CAST(:candidates AS JSONB))
                RETURNING id, created_at
            """),
            {
                "user_id": str(user_uuid),
                "preference": preference,
                "candidates": json.dumps(candidates),
            },
        )

        record = result.mappings().one()
        db.commit()

        return {
            "id": str(record["id"]),
            "user_id": str(user_uuid),
            "preference": preference,
            "created_at": record["created_at"],
        }

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


def get_user_alternatives(user_id: str) -> list:
    """Retrieve all route alternatives belonging to a user."""

    user_uuid = UUID(user_id)

    db = SessionLocal()

    try:
        result = db.execute(
            text("""
                SELECT
                    id,
                    preference,
                    candidates,
                    selected_candidate_id,
                    created_at
                FROM intelligence.route_alternatives
                WHERE user_id = :user_id
                ORDER BY created_at DESC
            """),
            {"user_id": str(user_uuid)},
        )

        records = result.mappings().all()

        return [
            {
                "id": str(record["id"]),
                "preference": record["preference"],
                "candidates": record["candidates"],
                "selected_candidate_id": record["selected_candidate_id"],
                "created_at": record["created_at"],
            }
            for record in records
        ]

    finally:
        db.close()


def delete_user_alternatives(
    record_id: str,
    user_id: str,
) -> bool:
    """Delete a saved alternatives record owned by the given user."""

    record_uuid = UUID(record_id)
    user_uuid = UUID(user_id)

    db = SessionLocal()

    try:
        result = db.execute(
            text("""
                DELETE FROM intelligence.route_alternatives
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
