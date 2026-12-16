
from app.config import ROUTENINJA_INTERNAL_SERVICE_CREDENTIAL

import secrets
from uuid import UUID

from fastapi import Header, HTTPException, status


def get_current_user_id(
    x_user_id: str = Header(..., alias="X-User-Id"),
    internal_credential: str = Header(
        ...,
        alias="X-Internal-Service-Credential"
    ),
) -> str:

    expected_credential = ROUTENINJA_INTERNAL_SERVICE_CREDENTIAL

    if not expected_credential:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal service authentication is not configured."
        )

    if not secrets.compare_digest(
        internal_credential,
        expected_credential
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid internal service credential."
        )

    try:
        user_id = str(UUID(x_user_id))
    except (ValueError, AttributeError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user ID."
        )

    return user_id
