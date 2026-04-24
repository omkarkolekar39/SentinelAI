from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from core.dependencies import (
    get_audit_service,
    get_dashboard_service,
    get_dataset_service,
    get_drift_service,
    get_feature_store_adapter,
    get_job_service,
    get_notification_service,
    get_pipeline_service,
    get_realtime_hub,
)
from core.security import get_current_user, require_roles
from database.models import User
from database.session import get_db
from schemas import (
    AuditOut,
    DashboardCharts,
    DashboardSummary,
    DriftReport,
    FeatureManifest,
    JobStatus,
    ModelInfo,
    NotificationBulkActionResult,
    NotificationOut,
)
from services.audit_service import AuditService
from services.dashboard_service import DashboardService
from services.dataset_service import DatasetService
from services.drift_service import DriftService
from services.notification_service import NotificationService
from services.pipeline_service import FraudPipelineService


router = APIRouter(tags=["dashboard"])


@router.get("/features/manifest", response_model=FeatureManifest)
async def feature_manifest() -> FeatureManifest:
    return FeatureManifest(
        title="SentinelAI Fraud Detect Feature Manifest",
        categories={
            "ai_layer": [
                "Autoencoder anomaly detection",
                "Isolation Forest outlier detection",
                "Hybrid risk engine",
                "Explainability hooks",
                "Drift detection",
            ],
            "application_layer": [
                "FastAPI APIs",
                "JWT auth and RBAC",
                "Customer 360 intelligence",
                "Notifications and actions",
                "WebSocket alerts",
            ],
            "system_layer": [
                "MLflow-ready registry",
                "Redis-backed cache fallback",
                "Kafka-backed alert stream fallback",
                "Feature store adapter",
                "Prometheus-style metrics endpoint",
            ],
        },
    )


@router.get("/dashboard/summary", response_model=DashboardSummary)
async def dashboard_summary(
    _: Annotated[User, Depends(require_roles("admin", "analyst", "viewer"))],
    pipeline: FraudPipelineService = Depends(get_pipeline_service),
    drift_service: DriftService = Depends(get_drift_service),
    dashboard_service: DashboardService = Depends(get_dashboard_service),
) -> DashboardSummary:
    drift_report = drift_service.evaluate(pipeline.reference_frame, pipeline.latest_scores)
    return dashboard_service.summary(
        latest_scores=pipeline.latest_scores,
        latest_model_version=pipeline.latest_model_version,
        latest_training_job=pipeline.latest_training_job,
        drift_report=drift_report,
        thresholds=pipeline.latest_thresholds,
    )


@router.get("/dashboard/charts", response_model=DashboardCharts)
async def dashboard_charts(
    _: Annotated[User, Depends(require_roles("admin", "analyst", "viewer"))],
    pipeline: FraudPipelineService = Depends(get_pipeline_service),
    dashboard_service: DashboardService = Depends(get_dashboard_service),
) -> DashboardCharts:
    return dashboard_service.charts(pipeline.latest_scores)


@router.get("/models", response_model=list[ModelInfo])
async def models(
    _: Annotated[User, Depends(require_roles("admin", "analyst", "viewer"))],
    pipeline: FraudPipelineService = Depends(get_pipeline_service),
) -> list[ModelInfo]:
    return [ModelInfo(**item) for item in pipeline.list_models()]


@router.get("/notifications", response_model=list[NotificationOut])
async def notifications(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Session = Depends(get_db),
    notification_service: NotificationService = Depends(get_notification_service),
) -> list[NotificationOut]:
    items = notification_service.list_for_user(db, current_user)
    return [NotificationOut(id=item.id, title=item.title, message=item.message, created_at=item.created_at, is_read=item.is_read) for item in items]


@router.post("/notifications/mark-all-read", response_model=NotificationBulkActionResult)
async def mark_all_notifications_read(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Session = Depends(get_db),
    notification_service: NotificationService = Depends(get_notification_service),
) -> NotificationBulkActionResult:
    return NotificationBulkActionResult(count=notification_service.mark_all_as_read(db, current_user))


@router.delete("/notifications", response_model=NotificationBulkActionResult)
async def delete_notifications(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Session = Depends(get_db),
    notification_service: NotificationService = Depends(get_notification_service),
) -> NotificationBulkActionResult:
    return NotificationBulkActionResult(count=notification_service.delete_all_for_user(db, current_user))


@router.get("/audit", response_model=list[AuditOut])
async def audit_logs(
    _: Annotated[User, Depends(require_roles("admin", "analyst"))],
    db: Session = Depends(get_db),
    audit_service: AuditService = Depends(get_audit_service),
) -> list[AuditOut]:
    items = audit_service.list_logs(db)
    return [
        AuditOut(
            id=item.id,
            username=item.username,
            action=item.action,
            resource=item.resource,
            ip_address=item.ip_address,
            details=item.details,
            created_at=item.created_at,
        )
        for item in items
    ]


@router.get("/audit/summary")
async def audit_summary(
    _: Annotated[User, Depends(require_roles("admin", "analyst"))],
    db: Session = Depends(get_db),
    audit_service: AuditService = Depends(get_audit_service),
) -> dict:
    return audit_service.summary(db)


@router.get("/drift/check", response_model=DriftReport)
async def drift_check(
    _: Annotated[User, Depends(require_roles("admin", "analyst", "viewer"))],
    pipeline: FraudPipelineService = Depends(get_pipeline_service),
    drift_service: DriftService = Depends(get_drift_service),
) -> DriftReport:
    return drift_service.evaluate(pipeline.reference_frame, pipeline.latest_scores)


@router.get("/jobs", response_model=list[JobStatus])
async def jobs(
    _: Annotated[User, Depends(require_roles("admin", "analyst"))],
    jobs_service=Depends(get_job_service),
) -> list[JobStatus]:
    return await jobs_service.list()


@router.get("/feature-store/{account_id}")
async def feature_store_lookup(
    account_id: str,
    _: Annotated[User, Depends(require_roles("admin", "analyst", "viewer"))],
    feature_store=Depends(get_feature_store_adapter),
) -> dict:
    return {"account_id": account_id, "features": feature_store.get(account_id) or {}}


@router.get("/dashboard/risk-directory")
async def risk_directory(
    _: Annotated[User, Depends(require_roles("admin", "analyst", "viewer"))],
    pipeline: FraudPipelineService = Depends(get_pipeline_service),
) -> dict:
    grouped = {
        "high_risk": [],
        "medium_risk": [],
        "low_risk": [],
    }
    for row in pipeline.latest_scores:
        if row["risk_category"] == "High Risk":
            grouped["high_risk"].append(row)
        elif row["risk_category"] == "Medium Risk":
            grouped["medium_risk"].append(row)
        else:
            grouped["low_risk"].append(row)
    return grouped


@router.get("/dashboard/live-monitoring")
async def live_monitoring(
    _: Annotated[User, Depends(require_roles("admin", "analyst", "viewer"))],
    pipeline: FraudPipelineService = Depends(get_pipeline_service),
) -> dict:
    return pipeline.live_monitoring_snapshot()


@router.get("/dashboard/alerts-center")
async def alerts_center(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Session = Depends(get_db),
    pipeline: FraudPipelineService = Depends(get_pipeline_service),
    notification_service: NotificationService = Depends(get_notification_service),
) -> dict:
    notifications = notification_service.list_for_user(db, current_user, limit=20)
    return {
        "dataset_id": pipeline.latest_dataset_id,
        "high_risk_alerts": [row for row in pipeline.latest_scores if row["risk_category"] == "High Risk"][:15],
        "notifications": [
            {
                "id": item.id,
                "title": item.title,
                "message": item.message,
                "created_at": item.created_at,
                "is_read": item.is_read,
            }
            for item in notifications
        ],
    }


@router.get("/dashboard/system-health")
async def system_health(
    _: Annotated[User, Depends(require_roles("admin", "analyst", "viewer"))],
    db: Session = Depends(get_db),
    pipeline: FraudPipelineService = Depends(get_pipeline_service),
    dataset_service: DatasetService = Depends(get_dataset_service),
    realtime_hub=Depends(get_realtime_hub),
) -> dict:
    return dataset_service.system_health(db, len(realtime_hub.connections), pipeline.latest_dataset_id)


@router.get("/dashboard/reports/executive")
async def executive_report(
    _: Annotated[User, Depends(require_roles("admin", "analyst", "viewer"))],
    db: Session = Depends(get_db),
    dataset_service: DatasetService = Depends(get_dataset_service),
) -> dict:
    return dataset_service.executive_report(db)
