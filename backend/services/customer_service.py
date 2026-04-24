from __future__ import annotations

from sqlalchemy.orm import Session

from database.models import User
from schemas import ActionResponse, Customer360, NotificationOut
from services.action_service import ActionService
from services.notification_service import NotificationService


class Customer360Service:
    def build(
        self,
        db: Session,
        account_id: str,
        latest_scores: list[dict],
        action_service: ActionService,
        notification_service: NotificationService,
        user: User,
    ) -> Customer360:
        score = next((row for row in latest_scores if row["account_id"] == account_id), None)
        actions = [
            ActionResponse(
                id=item.id,
                account_id=item.account_id,
                action_type=item.action_type,
                status=item.status,
                notes=item.notes,
                created_at=item.created_at,
            )
            for item in action_service.history_for_account(db, account_id)
        ]
        notifications = [
            NotificationOut(
                id=item.id,
                title=item.title,
                message=item.message,
                created_at=item.created_at,
                is_read=item.is_read,
            )
            for item in notification_service.list_for_user(db, user)
        ]
        return Customer360(
            account_id=account_id,
            current_risk_score=score["risk_score"] if score else None,
            current_risk_category=score["risk_category"] if score else None,
            ae_loss=score["ae_loss"] if score else None,
            if_score=score["if_score"] if score else None,
            features=score["features"] if score else {},
            explanation=score["explanation"] if score else [],
            action_history=actions,
            notifications=notifications[:10],
        )
