from __future__ import annotations

from sqlalchemy import delete, or_, select, update
from sqlalchemy.orm import Session

from database.models import Notification, User


class NotificationService:
    def create(self, db: Session, title: str, message: str, username: str | None = None, role_scope: str | None = None) -> Notification:
        notification = Notification(username=username, role_scope=role_scope, title=title, message=message)
        db.add(notification)
        db.commit()
        db.refresh(notification)
        return notification

    def _scoped_query(self, user: User):
        scopes = [Notification.username == user.username]
        if user.role:
            scopes.append(Notification.role_scope == user.role)
        return or_(*scopes)

    def list_for_user(self, db: Session, user: User, limit: int = 50) -> list[Notification]:
        query = (
            select(Notification)
            .where(self._scoped_query(user))
            .order_by(Notification.created_at.desc())
            .limit(limit)
        )
        return list(db.scalars(query))

    def mark_all_as_read(self, db: Session, user: User) -> int:
        result = db.execute(
            update(Notification)
            .where(self._scoped_query(user), Notification.is_read.is_(False))
            .values(is_read=True)
        )
        db.commit()
        return int(result.rowcount or 0)

    def delete_all_for_user(self, db: Session, user: User) -> int:
        result = db.execute(delete(Notification).where(self._scoped_query(user)))
        db.commit()
        return int(result.rowcount or 0)
