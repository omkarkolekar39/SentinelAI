from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


UserRole = Literal["admin", "analyst", "viewer"]
ApprovalStatus = Literal["approved", "pending", "rejected"]


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: UserRole
    requested_role: UserRole
    username: str
    approval_status: ApprovalStatus


class LoginRequest(BaseModel):
    username: str
    password: str


class RegisterRequest(BaseModel):
    username: str
    password: str = Field(min_length=8)
    role: UserRole


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8)


class UserOut(BaseModel):
    id: int
    username: str
    role: UserRole
    requested_role: UserRole
    is_approved: bool
    approval_status: ApprovalStatus
    created_at: datetime


class UserDecisionRequest(BaseModel):
    action: Literal["approve", "reject"]
