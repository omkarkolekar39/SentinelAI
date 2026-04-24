from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field


class SimulationRequest(BaseModel):
    account_id: str
    adjustments: dict[str, float] = Field(default_factory=dict)


class SimulationResponse(BaseModel):
    account_id: str
    base_risk_score: float | None
    simulated_risk_score: float
    base_risk_category: str | None
    simulated_risk_category: str
    changed_features: dict[str, dict[str, Any]]
