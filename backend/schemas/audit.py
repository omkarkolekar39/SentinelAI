from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel


class AuditOut(BaseModel):
    id: int
    username: str
    action: str
    resource: str
    ip_address: str
    details: str
    created_at: datetime
