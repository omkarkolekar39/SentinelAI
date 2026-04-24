from __future__ import annotations

from collections import Counter
from typing import Annotated

from fastapi import APIRouter, Depends

from core.dependencies import get_pipeline_service
from core.security import require_roles
from database.models import User
from services.pipeline_service import FraudPipelineService


router = APIRouter(prefix="/graph", tags=["graph"])


@router.get("/network-summary")
async def network_summary(
    _: Annotated[User, Depends(require_roles("admin", "analyst", "viewer"))],
    pipeline: FraudPipelineService = Depends(get_pipeline_service),
) -> dict:
    records = pipeline.latest_scores
    if not records:
        return {
            "nodes": [],
            "edges": [],
            "clusters": [],
            "summary": {"accounts": 0, "transactions": 0, "high_risk_accounts": 0},
        }

    nodes = []
    edges = []
    cluster_counter: Counter[str] = Counter()
    for row in records[:80]:
        category = row["risk_category"]
        cluster_counter[category] += 1
        nodes.append(
            {
                "id": row["account_id"],
                "label": row["account_id"],
                "group": category,
                "risk_score": row["risk_score"],
            }
        )
        edges.append(
            {
                "source": row["account_id"],
                "target": row["transaction_id"],
                "weight": row["risk_score"],
            }
        )

    clusters = [
        {"name": name, "count": count}
        for name, count in sorted(cluster_counter.items(), key=lambda item: item[1], reverse=True)
    ]
    return {
        "nodes": nodes,
        "edges": edges,
        "clusters": clusters,
        "summary": {
            "accounts": len({row["account_id"] for row in records}),
            "transactions": len(records),
            "high_risk_accounts": sum(1 for row in records if row["risk_category"] == "High Risk"),
        },
    }
