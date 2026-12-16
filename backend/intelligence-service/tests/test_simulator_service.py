
from uuid import uuid4

from app.services.simulator_service import (
    save_simulation,
    get_user_simulations,
    delete_user_simulation,
)


def test_simulation_database_crud():
    user_id = str(uuid4())
    another_user_id = str(uuid4())

    original_route = ["DEPOT", "A", "B", "DEPOT"]

    scenario = {
        "action": "add_location",
        "location_id": "C",
    }

    simulated_route = ["DEPOT", "A", "B", "C", "DEPOT"]

    comparison_result = {
        "distance_saving_km": -2.5,
        "duration_saving_min": -5.0,
    }

    saved_record_id = None

    try:
        # 1. Test saving
        saved = save_simulation(
            user_id=user_id,
            original_route=original_route,
            scenario=scenario,
            simulated_route=simulated_route,
            comparison_result=comparison_result,
        )

        saved_record_id = saved["id"]

        assert saved["user_id"] == user_id
        assert saved["id"] is not None

        # 2. Test retrieving
        records = get_user_simulations(user_id)

        matching_record = next(
            record for record in records
            if record["id"] == saved_record_id
        )

        assert matching_record["original_route"] == original_route
        assert matching_record["scenario"] == scenario
        assert matching_record["simulated_route"] == simulated_route
        assert matching_record["comparison_result"] == comparison_result

        # 3. Test user isolation
        other_user_records = get_user_simulations(another_user_id)

        assert all(
            record["id"] != saved_record_id
            for record in other_user_records
        )

        # 4. Test unauthorized deletion
        unauthorized_delete = delete_user_simulation(
            saved_record_id,
            another_user_id,
        )

        assert unauthorized_delete is False

        # Confirm record still exists
        assert any(
            record["id"] == saved_record_id
            for record in get_user_simulations(user_id)
        )

        # 5. Test owner deletion
        authorized_delete = delete_user_simulation(
            saved_record_id,
            user_id,
        )

        assert authorized_delete is True

        # Confirm record is deleted
        assert all(
            record["id"] != saved_record_id
            for record in get_user_simulations(user_id)
        )

    finally:
        # Cleanup if an earlier assertion fails
        if saved_record_id is not None:
            delete_user_simulation(saved_record_id, user_id)
