from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException

from core.dependencies import get_pipeline_service
from core.security import require_roles
from database.models import User
from schemas import SimulationRequest, SimulationResponse
from services.pipeline_service import FraudPipelineService


router = APIRouter(prefix="/simulation", tags=["simulation"])


@router.post("/what-if", response_model=SimulationResponse)
async def what_if_analysis(
    payload: SimulationRequest,
    _: Annotated[User, Depends(require_roles("admin", "analyst", "viewer"))],
    pipeline: FraudPipelineService = Depends(get_pipeline_service),
) -> SimulationResponse:
    record = next((row for row in pipeline.latest_scores if row["account_id"] == payload.account_id), None)
    if not record:
        raise HTTPException(status_code=404, detail="Account not found in latest scored dataset.")

    base_features = dict(record["features"])
    changed_features = {}
    weighted_shift = 0.0
    for name, delta in payload.adjustments.items():
        before = float(base_features.get(name, 0.0))
        after = before + float(delta)
        base_features[name] = after
        weighted_shift += abs(float(delta))
        changed_features[name] = {
            "before": round(before, 4),
            "delta": round(float(delta), 4),
            "after": round(after, 4),
        }

    simulated_risk_score = max(1.0, min(100.0, round(float(record["risk_score"]) + (weighted_shift * 1.5), 2)))
    thresholds = pipeline.latest_thresholds
    simulated_risk_category = pipeline._risk_category(simulated_risk_score, thresholds)
    return SimulationResponse(
        account_id=payload.account_id,
        base_risk_score=record["risk_score"],
        simulated_risk_score=simulated_risk_score,
        base_risk_category=record["risk_category"],
        simulated_risk_category=simulated_risk_category,
        changed_features=changed_features,
    )
