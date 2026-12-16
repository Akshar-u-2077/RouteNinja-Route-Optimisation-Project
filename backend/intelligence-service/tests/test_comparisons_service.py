
from uuid import uuid4

from app.services.comparisons_service import (
    save_comparison,
    get_user_comparisons,
    delete_user_comparison,
)


def test_comparison_database_crud():
    user_id = str(uuid4())
    another_user_id = str(uuid4())

    manual_route = ["DEPOT", "A", "B", "DEPOT"]
    optimized_route = ["DEPOT", "B", "A", "DEPOT"]

    manual_metrics = {
        "total_distance_km": 15.0,
        "total_duration_min": 40.0,
    }

    optimized_metrics = {
        "total_distance_km": 12.0,
        "total_duration_min": 32.0,
    }

    comparison_result = {
        "distance_saving_km": 3.0,
        "duration_saving_min": 8.0,
    }

    priorities = ["distance", "duration"]

    saved_record_id = None

    try:
        # 1. Test saving
        saved = save_comparison(
            user_id=user_id,
            manual_route=manual_route,
            optimized_route=optimized_route,
            manual_metrics=manual_metrics,
            optimized_metrics=optimized_metrics,
            comparison_result=comparison_result,
            selected_priorities=priorities,
        )

        saved_record_id = saved["id"]

        assert saved["user_id"] == user_id
        assert saved["id"] is not None

        # 2. Test retrieving
        records = get_user_comparisons(user_id)

        matching_record = next(
            record for record in records
            if record["id"] == saved_record_id
        )

        assert matching_record["manual_route"] == manual_route
        assert matching_record["optimized_route"] == optimized_route
        assert matching_record["manual_metrics"] == manual_metrics
        assert matching_record["optimized_metrics"] == optimized_metrics
        assert matching_record["comparison_result"] == comparison_result
        assert matching_record["selected_priorities"] == priorities

        # 3. Test user isolation
        other_user_records = get_user_comparisons(another_user_id)

        assert all(
            record["id"] != saved_record_id
            for record in other_user_records
        )

        # 4. Test unauthorized deletion
        unauthorized_delete = delete_user_comparison(
            saved_record_id,
            another_user_id,
        )

        assert unauthorized_delete is False

        # Confirm record still exists
        assert any(
            record["id"] == saved_record_id
            for record in get_user_comparisons(user_id)
        )

        # 5. Test owner deletion
        authorized_delete = delete_user_comparison(
            saved_record_id,
            user_id,
        )

        assert authorized_delete is True

        # Confirm record is deleted
        assert all(
            record["id"] != saved_record_id
            for record in get_user_comparisons(user_id)
        )

    finally:
        # Clean up if an earlier assertion fails
        if saved_record_id is not None:
            delete_user_comparison(saved_record_id, user_id)
