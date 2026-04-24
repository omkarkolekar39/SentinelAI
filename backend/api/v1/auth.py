from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from core.dependencies import get_audit_service, get_notification_service
from core.security import create_access_token, get_current_user, hash_password, require_roles, verify_password
from database.models import User
from database.session import get_db
from schemas import ChangePasswordRequest, LoginRequest, RegisterRequest, TokenResponse, UserDecisionRequest, UserOut
from services import change_password, decide_user, list_pending_users, register_user
from services.audit_service import AuditService
from services.notification_service import NotificationService
from utils.runtime import utc_now


router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserOut)
async def register(
    payload: RegisterRequest,
    db: Session = Depends(get_db),
    notification_service: NotificationService = Depends(get_notification_service),
) -> UserOut:
    user = register_user(db, payload.username, hash_password(payload.password), payload.role)
    if payload.role == "analyst":
        notification_service.create(
            db,
            title="Analyst access request",
            message=f"{user.username} requested analyst access and is waiting for admin approval.",
            role_scope="admin",
        )
        notification_service.create(
            db,
            title="Analyst request received",
            message="Your analyst access request has been sent to the admin. You can continue using the Viewer workspace until it is approved.",
            username=user.username,
        )
    return UserOut.model_validate(user, from_attributes=True)


@router.post("/login", response_model=TokenResponse)
async def login(
    payload: LoginRequest,
    request: Request,
    db: Session = Depends(get_db),
    audit_service: AuditService = Depends(get_audit_service),
) -> TokenResponse:
    user = db.scalar(select(User).where(User.username == payload.username))
    if not user:
        raise HTTPException(status_code=404, detail="No such user. Create an account first.")
    if not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid password.")
    if not user.is_approved:
        raise HTTPException(status_code=403, detail="User is not approved.")
    user.last_login_at = utc_now()
    db.commit()
    token = create_access_token(user.username, user.role)
    audit_service.log(db, user.username, "login", "auth", request.client.host if request.client else "unknown", "Successful login")
    return TokenResponse(
        access_token=token,
        role=user.role,
        requested_role=user.requested_role,
        username=user.username,
        approval_status=user.approval_status,
    )


@router.get("/me", response_model=UserOut)
async def me(user: Annotated[User, Depends(get_current_user)]) -> UserOut:
    return UserOut.model_validate(user, from_attributes=True)


@router.post("/change-password")
async def update_password(
    payload: ChangePasswordRequest,
    request: Request,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Session = Depends(get_db),
    audit_service: AuditService = Depends(get_audit_service),
) -> dict[str, str]:
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    if payload.current_password == payload.new_password:
        raise HTTPException(status_code=400, detail="New password must be different from the current password.")

    change_password(db, current_user, hash_password(payload.new_password))
    audit_service.log(
        db,
        current_user.username,
        "change_password",
        "auth",
        request.client.host if request.client else "unknown",
        "Password updated successfully",
    )
    return {"message": "Password updated successfully."}


@router.get("/users/pending", response_model=list[UserOut])
async def pending_users(
    _: Annotated[User, Depends(require_roles("admin"))],
    db: Session = Depends(get_db),
) -> list[UserOut]:
    return [UserOut.model_validate(user, from_attributes=True) for user in list_pending_users(db)]


@router.post("/users/{user_id}/decision", response_model=UserOut)
async def user_decision(
    user_id: int,
    payload: UserDecisionRequest,
    request: Request,
    current_user: Annotated[User, Depends(require_roles("admin"))],
    db: Session = Depends(get_db),
    notification_service: NotificationService = Depends(get_notification_service),
    audit_service: AuditService = Depends(get_audit_service),
) -> UserOut:
    user = decide_user(db, user_id, payload.action)
    notification_service.create(
        db,
        title="Account access reviewed",
        message=(
            "Admin has approved your request for Analyst role. Your workspace has been upgraded to Analyst access."
            if payload.action == "approve"
            else "Admin has declined your Analyst request. Your account remains active as a Viewer."
        ),
        username=user.username,
    )
    audit_service.log(
        db,
        current_user.username,
        f"{payload.action}_user",
        f"user:{user.username}",
        request.client.host if request.client else "unknown",
    )
    return UserOut.model_validate(user, from_attributes=True)
