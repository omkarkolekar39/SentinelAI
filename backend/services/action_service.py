from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from database.models import ActionRecord


class ActionService:
    def execute(self, db: Session, username: str, account_id: str, action_type: str, notes: str) -> ActionRecord:
        action = ActionRecord(
            username=username,
            account_id=account_id,
            action_type=action_type,
            status="completed",
            notes=notes,
        )
        db.add(action)
        db.commit()
        db.refresh(action)
        return action

    def history_for_account(self, db: Session, account_id: str) -> list[ActionRecord]:
        query = select(ActionRecord).where(ActionRecord.account_id == account_id).order_by(ActionRecord.created_at.desc())
        return list(db.scalars(query))

    def list_recent(self, db: Session, limit: int = 50) -> list[ActionRecord]:
        query = select(ActionRecord).order_by(ActionRecord.created_at.desc()).limit(limit)
        return list(db.scalars(query))
