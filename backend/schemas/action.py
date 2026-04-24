from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel


class ActionRequest(BaseModel):
    account_id: str
    action_type: str
    notes: str = ""


class ActionResponse(BaseModel):
    id: int
    account_id: str
    action_type: str
    status: str
    notes: str
    created_at: datetime
