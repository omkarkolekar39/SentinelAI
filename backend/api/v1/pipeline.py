from __future__ import annotations

import asyncio
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, File, HTTPException, Request, UploadFile
from sqlalchemy.orm import Session

from core.dependencies import (
    get_audit_service,
    get_dataset_service,
    get_job_service,
    get_notification_service,
    get_pipeline_service,
    get_realtime_hub,
)
from core.security import require_roles
from database.models import User
from database.session import get_db
from schemas import DatasetPreviewResponse, JobStatus, ScoreRequest, ScoreResponse, UploadResponse
from services.audit_service import AuditService
from services.dataset_service import DatasetService
from services.notification_service import NotificationService
from services.pipeline_service import FraudPipelineService
from websocket.manager import RealtimeHub


router = APIRouter(prefix="/pipeline", tags=["pipeline"])


async def _background_retrain(job_id: str, payload: bytes, pipeline: FraudPipelineService, jobs_service) -> None:
    await jobs_service.set_status(job_id, "running", "Training fraud models")
    try:
        pipeline.latest_training_job = job_id
        await asyncio.to_thread(
            pipeline.train_or_score_csv,
            payload,
            force_retrain=True,
            include_explanations=True,
        )
        await jobs_service.set_status(job_id, "completed", "Training complete")
    except Exception as exc:  # pragma: no cover
        await jobs_service.set_status(job_id, "failed", str(exc))


@router.post("/upload", response_model=UploadResponse)
async def upload_dataset(
    request: Request,
    file: UploadFile | None = File(default=None),
    force_retrain: bool = False,
    include_explanations: bool = True,
    high_threshold: float | None = None,
    medium_threshold: float | None = None,
    filename: str = "uploaded_dataset.csv",
    current_user: Annotated[User, Depends(require_roles("admin", "analyst", "viewer"))] = None,
    db: Session = Depends(get_db),
    pipeline: FraudPipelineService = Depends(get_pipeline_service),
    dataset_service: DatasetService = Depends(get_dataset_service),
    notification_service: NotificationService = Depends(get_notification_service),
    audit_service: AuditService = Depends(get_audit_service),
    realtime_hub: RealtimeHub = Depends(get_realtime_hub),
) -> UploadResponse:
    payload = await file.read() if file is not None else await request.body()
    resolved_filename = (file.filename or filename) if file is not None else filename
    if not payload:
        raise HTTPException(status_code=400, detail="Request body must contain CSV data.")
    result = await asyncio.to_thread(
        pipeline.train_or_score_csv,
        payload,
        force_retrain,
        include_explanations,
        high_threshold,
        medium_threshold,
    )
    for alert in result["top_alerts"]:
        notification_service.create(
            db,
            title="High-risk fraud alert",
            message=f"Account {alert['account_id']} reached {alert['risk_score']:.2f} risk.",
            username=current_user.username,
        )
        await realtime_hub.broadcast({"type": "fraud_alert", "payload": alert})
    audit_service.log(
        db,
        current_user.username,
        "upload_dataset",
        result["dataset_id"],
        request.client.host if request.client else "unknown",
        f"Rows processed: {result['rows_processed']}",
    )
    dataset_service.persist_run(
        db,
        dataset_id=result["dataset_id"],
        uploader=current_user.username,
        filename=resolved_filename,
        model_version=result["model_version"],
        total_records=result["total_records"],
        rows_processed=result["rows_processed"],
        thresholds=result["thresholds"],
        detected_columns=result["detected_columns"],
        feature_columns=result["feature_columns"],
        scoring_summary=result["scoring_summary"],
        records=pipeline.latest_scores,
    )
    return UploadResponse(**result)


@router.post("/append", response_model=UploadResponse)
async def append_dataset_rows(
    request: Request,
    file: UploadFile | None = File(default=None),
    include_explanations: bool = True,
    high_threshold: float | None = None,
    medium_threshold: float | None = None,
    current_user: Annotated[User, Depends(require_roles("admin", "analyst", "viewer"))] = None,
    db: Session = Depends(get_db),
    pipeline: FraudPipelineService = Depends(get_pipeline_service),
    dataset_service: DatasetService = Depends(get_dataset_service),
    notification_service: NotificationService = Depends(get_notification_service),
    audit_service: AuditService = Depends(get_audit_service),
    realtime_hub: RealtimeHub = Depends(get_realtime_hub),
) -> UploadResponse:
    payload = await file.read() if file is not None else await request.body()
    if not payload:
        raise HTTPException(status_code=400, detail="Request body must contain CSV data.")

    result = await asyncio.to_thread(
        pipeline.append_rows_csv,
        payload,
        include_explanations,
        high_threshold,
        medium_threshold,
    )

    dataset_service.append_records(
        db,
        dataset_id=result["dataset_id"],
        total_records=result["total_records"],
        scoring_summary=result["scoring_summary"],
        records=result["appended_records"],
    )

    for alert in result["top_alerts"]:
        notification_service.create(
            db,
            title="High-risk fraud alert",
            message=f"Account {alert['account_id']} reached {alert['risk_score']:.2f} risk.",
            username=current_user.username,
        )
        await realtime_hub.broadcast({"type": "fraud_alert", "payload": alert})

    if result["rows_processed"]:
        audit_service.log(
            db,
            current_user.username,
            "append_dataset_rows",
            result["dataset_id"],
            request.client.host if request.client else "unknown",
            f"New rows analysed: {result['rows_processed']}",
        )
        await realtime_hub.broadcast(
            {
                "type": "dataset_sync",
                "payload": {
                    "dataset_id": result["dataset_id"],
                    "rows_processed": result["rows_processed"],
                },
            }
        )

    return UploadResponse(**{key: value for key, value in result.items() if key != "appended_records"})


@router.post("/preview", response_model=DatasetPreviewResponse)
async def preview_dataset(
    file: UploadFile = File(...),
    _: Annotated[User, Depends(require_roles("admin", "analyst", "viewer"))] = None,
    pipeline: FraudPipelineService = Depends(get_pipeline_service),
) -> DatasetPreviewResponse:
    payload = await file.read()
    if not payload:
        raise HTTPException(status_code=400, detail="Upload a CSV file to preview the dataset.")
    return DatasetPreviewResponse(**pipeline.preview_csv(payload, file.filename or "uploaded_dataset.csv"))


@router.post("/retrain", response_model=JobStatus)
async def retrain_dataset(
    background_tasks: BackgroundTasks,
    request: Request,
    file: UploadFile | None = File(default=None),
    _: Annotated[User, Depends(require_roles("admin", "analyst"))] = None,
    pipeline: FraudPipelineService = Depends(get_pipeline_service),
    jobs_service=Depends(get_job_service),
) -> JobStatus:
    payload = await file.read() if file is not None else await request.body()
    if not payload:
        raise HTTPException(status_code=400, detail="Request body must contain CSV data.")
    job = await jobs_service.create("Queued model retraining")
    background_tasks.add_task(_background_retrain, job.job_id, payload, pipeline, jobs_service)
    return job


@router.post("/score", response_model=ScoreResponse)
async def score(
    payload: ScoreRequest,
    _: Annotated[User, Depends(require_roles("admin", "analyst", "viewer"))],
    pipeline: FraudPipelineService = Depends(get_pipeline_service),
) -> ScoreResponse:
    return ScoreResponse(
        **pipeline.score_records(
            payload.records,
            payload.include_explanations,
            high_threshold=payload.high_threshold,
            medium_threshold=payload.medium_threshold,
        )
    )


@router.get("/latest-results")
async def latest_results(
    _: Annotated[User, Depends(require_roles("admin", "analyst", "viewer"))],
    pipeline: FraudPipelineService = Depends(get_pipeline_service),
) -> dict:
    return {
        "dataset_id": pipeline.latest_dataset_id,
        "model_version": pipeline.latest_model_version,
        "feature_columns": pipeline.latest_feature_columns,
        "thresholds": pipeline.latest_thresholds,
        "records": pipeline.latest_scores,
    }


@router.get("/history")
async def dataset_history(
    _: Annotated[User, Depends(require_roles("admin", "analyst", "viewer"))],
    db: Session = Depends(get_db),
    dataset_service: DatasetService = Depends(get_dataset_service),
) -> list[dict]:
    return dataset_service.list_runs(db)


@router.get("/history/{dataset_id}")
async def dataset_history_detail(
    dataset_id: str,
    _: Annotated[User, Depends(require_roles("admin", "analyst", "viewer"))],
    db: Session = Depends(get_db),
    dataset_service: DatasetService = Depends(get_dataset_service),
) -> dict:
    run = dataset_service.get_run(db, dataset_id)
    if run is None:
        raise HTTPException(status_code=404, detail="Dataset history entry not found.")
    return {
        "run": run,
        "records": dataset_service.get_dataset_records(db, dataset_id),
    }
