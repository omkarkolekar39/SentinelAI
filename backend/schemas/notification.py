from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel


class NotificationOut(BaseModel):
    id: int
    title: str
    message: str
    created_at: datetime
    is_read: bool


class NotificationBulkActionResult(BaseModel):
    count: int
