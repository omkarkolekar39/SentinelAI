from __future__ import annotations

from typing import Any

from pydantic import BaseModel


class ModelInfo(BaseModel):
    version: str
    created_at: str
    feature_columns: list[str]
    input_dim: int
    thresholds: dict[str, float]
    metrics: dict[str, float]


class DashboardSummary(BaseModel):
    total_transactions: int
    anomalies_detected: int
    high_risk_accounts: int
    medium_risk_accounts: int
    low_risk_accounts: int
    average_risk_score: float
    active_model_version: str | None
    drift_detected: bool
    latest_training_job: str | None
    high_threshold: float
    medium_threshold: float


class DashboardCharts(BaseModel):
    risk_distribution: dict[str, int]
    risk_timeline: list[dict[str, Any]]
    autoencoder_series: list[dict[str, Any]]
    isolation_forest_series: list[dict[str, Any]]
    diagnostics: dict[str, float]


class DriftReport(BaseModel):
    drift_detected: bool
    drift_score: float
    feature_shifts: dict[str, float]
    retraining_recommended: bool


class JobStatus(BaseModel):
    job_id: str
    status: str
    created_at: str
    detail: str


class FeatureManifest(BaseModel):
    title: str
    categories: dict[str, list[str]]
