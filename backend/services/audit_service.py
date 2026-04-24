from __future__ import annotations

from sqlalchemy import select
from sqlalchemy import func
from sqlalchemy.orm import Session

from database.models import AuditLog, DatasetRun, TransactionRecord, User


class AuditService:
    def log(self, db: Session, username: str, action: str, resource: str, ip_address: str, details: str = "") -> None:
        db.add(
            AuditLog(
                username=username,
                action=action,
                resource=resource,
                ip_address=ip_address or "unknown",
                details=details,
            )
        )
        db.commit()

    def list_logs(self, db: Session, limit: int = 100) -> list[AuditLog]:
        return list(db.scalars(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit)))

    def summary(self, db: Session) -> dict[str, int | str | None]:
        latest_audit_time = db.scalar(select(func.max(AuditLog.created_at)))
        return {
            "total_users": int(db.scalar(select(func.count()).select_from(User)) or 0),
            "approved_users": int(db.scalar(select(func.count()).select_from(User).where(User.is_approved.is_(True))) or 0),
            "pending_users": int(
                db.scalar(select(func.count()).select_from(User).where(User.approval_status != "approved")) or 0
            ),
            "total_audit_logs": int(db.scalar(select(func.count()).select_from(AuditLog)) or 0),
            "total_dataset_runs": int(db.scalar(select(func.count()).select_from(DatasetRun)) or 0),
            "total_scored_users": int(db.scalar(select(func.count()).select_from(TransactionRecord)) or 0),
            "latest_activity_at": latest_audit_time.isoformat() if latest_audit_time else None,
        }
