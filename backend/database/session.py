from __future__ import annotations

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from core.config import settings


class Base(DeclarativeBase):
    pass


engine = create_engine(
    settings.database_url,
    future=True,
    connect_args={"check_same_thread": False} if settings.database_url.startswith("sqlite") else {},
)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    from database.models import ActionRecord, AuditLog, DatasetRun, Notification, TransactionRecord, User  # noqa: F401

    Base.metadata.create_all(bind=engine)
    _ensure_compatibility_columns()


def _ensure_compatibility_columns() -> None:
    inspector = inspect(engine)
    if "users" not in inspector.get_table_names():
        return

    columns = {column["name"] for column in inspector.get_columns("users")}
    with engine.begin() as connection:
        if "requested_role" not in columns:
            connection.execute(text("ALTER TABLE users ADD COLUMN requested_role VARCHAR(32) DEFAULT 'viewer'"))
        if "approval_status" not in columns:
            connection.execute(text("ALTER TABLE users ADD COLUMN approval_status VARCHAR(32) DEFAULT 'approved'"))
        connection.execute(
            text(
                """
                UPDATE users
                SET requested_role = CASE
                    WHEN requested_role IS NULL OR requested_role = '' THEN
                        CASE
                            WHEN role = 'admin' THEN 'admin'
                            WHEN role = 'analyst' THEN 'analyst'
                            ELSE 'viewer'
                        END
                    ELSE requested_role
                END
                """
            )
        )
        connection.execute(
            text(
                """
                UPDATE users
                SET approval_status = CASE
                    WHEN approval_status IS NULL OR approval_status = '' THEN
                        CASE
                            WHEN role = 'analyst' AND is_approved = 0 THEN 'pending'
                            ELSE 'approved'
                        END
                    ELSE approval_status
                END
                """
            )
        )
        connection.execute(
            text(
                """
                UPDATE users
                SET
                    role = CASE
                        WHEN requested_role = 'analyst' AND approval_status = 'pending' THEN 'viewer'
                        WHEN approval_status = 'rejected' THEN 'viewer'
                        ELSE role
                    END,
                    is_approved = CASE
                        WHEN requested_role = 'analyst' AND approval_status IN ('pending', 'rejected') THEN 1
                        ELSE is_approved
                    END
                """
            )
        )
