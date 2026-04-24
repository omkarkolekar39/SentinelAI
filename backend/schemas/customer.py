from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

from schemas.action import ActionResponse
from schemas.notification import NotificationOut


RiskCategory = Literal["High Risk", "Medium Risk", "Low Risk"]


class FeatureContribution(BaseModel):
    feature: str
    contribution: float
    value: float


class Customer360(BaseModel):
    account_id: str
    current_risk_score: float | None
    current_risk_category: RiskCategory | None
    ae_loss: float | None
    if_score: float | None
    features: dict[str, float] = Field(default_factory=dict)
    explanation: list[FeatureContribution] = Field(default_factory=list)
    action_history: list[ActionResponse] = Field(default_factory=list)
    notifications: list[NotificationOut] = Field(default_factory=list)
