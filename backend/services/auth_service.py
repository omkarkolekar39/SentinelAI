from __future__ import annotations

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from database.models import User


def seed_users(db: Session, password_hasher) -> None:
    if db.scalar(select(func.count(User.id))) > 0:
        return
    db.add(
        User(
            username="admin",
            password_hash=password_hasher("admin123"),
            role="admin",
            requested_role="admin",
            is_approved=True,
            approval_status="approved",
        )
    )
    db.commit()


def register_user(db: Session, username: str, password_hash: str, role: str) -> User:
    existing = db.scalar(select(User).where(User.username == username))
    if existing:
        raise HTTPException(status_code=409, detail="Username already exists.")
    if role == "admin" and db.scalar(select(func.count(User.id)).where(User.role == "admin")):
        raise HTTPException(status_code=409, detail="Only one admin account is allowed.")

    active_role = "viewer" if role == "analyst" else role
    is_approved = True
    approval_status = "pending" if role == "analyst" else "approved"
    user = User(
        username=username,
        password_hash=password_hash,
        role=active_role,
        requested_role=role,
        is_approved=is_approved,
        approval_status=approval_status,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def list_pending_users(db: Session) -> list[User]:
    query = (
        select(User)
        .where(User.requested_role == "analyst", User.approval_status == "pending")
        .order_by(User.created_at.asc())
    )
    return list(db.scalars(query))


def decide_user(db: Session, user_id: int, action: str) -> User:
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    if user.requested_role != "analyst" or user.approval_status != "pending":
        raise HTTPException(status_code=400, detail="Only pending analyst accounts can be reviewed.")

    if action == "approve":
        user.is_approved = True
        user.approval_status = "approved"
        user.role = "analyst"
        user.requested_role = "analyst"
    else:
        user.is_approved = True
        user.approval_status = "rejected"
        user.role = "viewer"
        user.requested_role = "viewer"
    db.commit()
    db.refresh(user)
    return user


def change_password(db: Session, user: User, password_hash: str) -> User:
    user.password_hash = password_hash
    db.commit()
    db.refresh(user)
    return user
