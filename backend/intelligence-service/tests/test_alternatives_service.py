
from uuid import uuid4

from app.services.alternatives_service import (
    save_alternatives,
    get_user_alternatives,
    delete_user_alternatives,
)


def test_alternatives_database_crud():
    user_id = str(uuid4())
    another_user_id = str(uuid4())

    candidates = [
        {
            "candidate_id": "candidate_1",
            "algorithm": "nearest_neighbor",
            "route": ["DEPOT", "A", "B", "DEPOT"],
            "total_distance_km": 12.5,
            "total_duration_min": 30.0,
            "operating_cost_inr": 100.0,
        }
    ]

    saved_record_id = None

    try:
        # 1. Test saving
        saved = save_alternatives(
            user_id=user_id,
            preference="shortest_distance",
            candidates=candidates,
        )

        saved_record_id = saved["id"]

        assert saved["user_id"] == user_id
        assert saved["preference"] == "shortest_distance"
        assert saved["id"] is not None

        # 2. Test retrieving the user's records
        records = get_user_alternatives(user_id)

        assert len(records) >= 1

        matching_record = next(
            record for record in records
            if record["id"] == saved_record_id
        )

        assert matching_record["candidates"] == candidates

        # 3. Test user isolation
        other_user_records = get_user_alternatives(
            another_user_id
        )

        assert all(
            record["id"] != saved_record_id
            for record in other_user_records
        )

        # 4. Test deletion by an unauthorized user
        unauthorized_delete = delete_user_alternatives(
            saved_record_id,
            another_user_id,
        )

        assert unauthorized_delete is False

        # Confirm the original user's record still exists
        remaining_records = get_user_alternatives(user_id)

        assert any(
            record["id"] == saved_record_id
            for record in remaining_records
        )

        # 5. Test deletion by the record owner
        authorized_delete = delete_user_alternatives(
            saved_record_id,
            user_id,
        )

        assert authorized_delete is True

        # Confirm deletion
        final_records = get_user_alternatives(user_id)

        assert all(
            record["id"] != saved_record_id
            for record in final_records
        )

    finally:
        # Cleanup in case an assertion fails
        if saved_record_id is not None:
            delete_user_alternatives(
                saved_record_id,
                user_id,
            )
