from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from core.dependencies import (
    get_action_service,
    get_audit_service,
    get_customer_service,
    get_dataset_service,
    get_notification_service,
    get_pipeline_service,
)
from core.security import require_roles
from database.models import User
from database.session import get_db
from schemas import ActionRequest, ActionResponse, Customer360
from services.action_service import ActionService
from services.audit_service import AuditService
from services.customer_service import Customer360Service
from services.dataset_service import DatasetService
from services.notification_service import NotificationService
from services.pipeline_service import FraudPipelineService


router = APIRouter(tags=["cases"])


@router.get("/customers/{account_id}", response_model=Customer360)
async def customer_360(
    account_id: str,
    current_user: Annotated[User, Depends(require_roles("admin", "analyst", "viewer"))],
    db: Session = Depends(get_db),
    pipeline: FraudPipelineService = Depends(get_pipeline_service),
    customer_service: Customer360Service = Depends(get_customer_service),
    action_service: ActionService = Depends(get_action_service),
    notification_service: NotificationService = Depends(get_notification_service),
) -> Customer360:
    return customer_service.build(db, account_id, pipeline.latest_scores, action_service, notification_service, current_user)


@router.post("/actions/execute", response_model=ActionResponse)
async def execute_action(
    payload: ActionRequest,
    request: Request,
    current_user: Annotated[User, Depends(require_roles("admin", "analyst"))],
    db: Session = Depends(get_db),
    action_service: ActionService = Depends(get_action_service),
    notification_service: NotificationService = Depends(get_notification_service),
    audit_service: AuditService = Depends(get_audit_service),
) -> ActionResponse:
    action = action_service.execute(db, current_user.username, payload.account_id, payload.action_type, payload.notes)
    notification_service.create(
        db,
        title="Fraud action executed",
        message=f"{payload.action_type} executed for account {payload.account_id}",
        username=current_user.username,
    )
    audit_service.log(
        db,
        current_user.username,
        "execute_action",
        payload.account_id,
        request.client.host if request.client else "unknown",
        payload.action_type,
    )
    return ActionResponse(
        id=action.id,
        account_id=action.account_id,
        action_type=action.action_type,
        status=action.status,
        notes=action.notes,
        created_at=action.created_at,
    )


@router.get("/actions/history", response_model=list[ActionResponse])
async def action_history(
    _: Annotated[User, Depends(require_roles("admin", "analyst", "viewer"))],
    db: Session = Depends(get_db),
    action_service: ActionService = Depends(get_action_service),
) -> list[ActionResponse]:
    return [
        ActionResponse(
            id=item.id,
            account_id=item.account_id,
            action_type=item.action_type,
            status=item.status,
            notes=item.notes,
            created_at=item.created_at,
        )
        for item in action_service.list_recent(db)
    ]


@router.get("/customers/{account_id}/history")
async def customer_history(
    account_id: str,
    _: Annotated[User, Depends(require_roles("admin", "analyst", "viewer"))],
    db: Session = Depends(get_db),
    dataset_service: DatasetService = Depends(get_dataset_service),
) -> dict:
    return {
        "account_id": account_id,
        "history": dataset_service.account_history(db, account_id),
    }
