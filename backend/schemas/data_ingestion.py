from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field

from schemas.customer import FeatureContribution, RiskCategory


class ScoreRecord(BaseModel):
    account_id: str
    transaction_id: str
    risk_score: float
    risk_category: RiskCategory
    ae_loss: float
    if_score: float
    is_anomaly: bool
    features: dict[str, float]
    explanation_source: str
    explanation: list[FeatureContribution] = Field(default_factory=list)


class UploadResponse(BaseModel):
    dataset_id: str
    model_version: str
    total_records: int
    rows_processed: int
    detected_columns: list[str]
    feature_columns: list[str]
    reused_model: bool
    thresholds: dict[str, float]
    scoring_summary: dict[str, Any]
    top_alerts: list[ScoreRecord]


class DatasetPreviewResponse(BaseModel):
    filename: str
    total_records: int
    total_columns: int
    detected_columns: list[str]
    preview_rows: list[dict[str, Any]]


class ScoreRequest(BaseModel):
    records: list[dict[str, Any]]
    include_explanations: bool = True
    high_threshold: float | None = None
    medium_threshold: float | None = None
