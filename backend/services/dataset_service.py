from __future__ import annotations

import json

from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from database.models import DatasetRun, TransactionRecord


class DatasetService:
    def persist_run(
        self,
        db: Session,
        *,
        dataset_id: str,
        uploader: str,
        filename: str,
        model_version: str,
        total_records: int,
        rows_processed: int,
        thresholds: dict,
        detected_columns: list[str],
        feature_columns: list[str],
        scoring_summary: dict,
        records: list[dict],
    ) -> None:
        run = DatasetRun(
            dataset_id=dataset_id,
            uploader=uploader,
            filename=filename,
            model_version=model_version,
            total_records=total_records,
            rows_processed=rows_processed,
            high_threshold=float(thresholds["high"]),
            medium_threshold=float(thresholds["medium"]),
            detected_columns_json=json.dumps(detected_columns),
            feature_columns_json=json.dumps(feature_columns),
            scoring_summary_json=json.dumps(scoring_summary),
        )
        db.add(run)
        for record in records:
            db.add(
                TransactionRecord(
                    dataset_id=dataset_id,
                    account_id=record["account_id"],
                    transaction_id=record["transaction_id"],
                    risk_score=float(record["risk_score"]),
                    risk_category=record["risk_category"],
                    ae_loss=float(record["ae_loss"]),
                    if_score=float(record["if_score"]),
                    is_anomaly=bool(record["is_anomaly"]),
                    features_json=json.dumps(record.get("features", {})),
                    explanation_json=json.dumps(record.get("explanation", [])),
                )
            )
        db.commit()

    def list_runs(self, db: Session, limit: int = 30) -> list[dict]:
        query = select(DatasetRun).order_by(desc(DatasetRun.created_at)).limit(limit)
        return [self._serialize_run(item) for item in db.scalars(query)]

    def append_records(
        self,
        db: Session,
        *,
        dataset_id: str,
        total_records: int,
        scoring_summary: dict,
        records: list[dict],
    ) -> None:
        if not records:
            return

        run = db.scalar(select(DatasetRun).where(DatasetRun.dataset_id == dataset_id))
        if run is None:
            return

        for record in records:
            db.add(
                TransactionRecord(
                    dataset_id=dataset_id,
                    account_id=record["account_id"],
                    transaction_id=record["transaction_id"],
                    risk_score=float(record["risk_score"]),
                    risk_category=record["risk_category"],
                    ae_loss=float(record["ae_loss"]),
                    if_score=float(record["if_score"]),
                    is_anomaly=bool(record["is_anomaly"]),
                    features_json=json.dumps(record.get("features", {})),
                    explanation_json=json.dumps(record.get("explanation", [])),
                )
            )

        run.total_records = int(total_records)
        run.rows_processed = int(total_records)
        run.scoring_summary_json = json.dumps(scoring_summary)
        db.commit()

    def get_run(self, db: Session, dataset_id: str) -> dict | None:
        item = db.scalar(select(DatasetRun).where(DatasetRun.dataset_id == dataset_id))
        return self._serialize_run(item) if item else None

    def get_dataset_records(self, db: Session, dataset_id: str, limit: int = 200) -> list[dict]:
        query = (
            select(TransactionRecord)
            .where(TransactionRecord.dataset_id == dataset_id)
            .order_by(desc(TransactionRecord.risk_score))
            .limit(limit)
        )
        return [self._serialize_record(item) for item in db.scalars(query)]

    def account_history(self, db: Session, account_id: str, limit: int = 100) -> list[dict]:
        query = (
            select(TransactionRecord)
            .where(TransactionRecord.account_id == account_id)
            .order_by(desc(TransactionRecord.created_at))
            .limit(limit)
        )
        return [self._serialize_record(item) for item in db.scalars(query)]

    def system_health(self, db: Session, active_connections: int, latest_dataset_id: str | None) -> dict:
        return {
            "status": "healthy",
            "database": "connected",
            "latest_dataset_id": latest_dataset_id,
            "dataset_runs": db.query(DatasetRun).count(),
            "stored_transactions": db.query(TransactionRecord).count(),
            "active_realtime_connections": active_connections,
        }

    def executive_report(self, db: Session) -> dict:
        latest = db.scalar(select(DatasetRun).order_by(desc(DatasetRun.created_at)).limit(1))
        if latest is None:
            return {
                "latest_dataset": None,
                "high_risk_accounts": 0,
                "medium_risk_accounts": 0,
                "low_risk_accounts": 0,
                "top_accounts": [],
            }

        records = self.get_dataset_records(db, latest.dataset_id, limit=20)
        high_risk_accounts = sum(1 for item in records if item["risk_category"] == "High Risk")
        medium_risk_accounts = sum(1 for item in records if item["risk_category"] == "Medium Risk")
        low_risk_accounts = sum(1 for item in records if item["risk_category"] == "Low Risk")
        return {
            "latest_dataset": self._serialize_run(latest),
            "high_risk_accounts": high_risk_accounts,
            "medium_risk_accounts": medium_risk_accounts,
            "low_risk_accounts": low_risk_accounts,
            "top_accounts": records[:10],
        }

    def _serialize_run(self, item: DatasetRun) -> dict:
        return {
            "dataset_id": item.dataset_id,
            "uploader": item.uploader,
            "filename": item.filename,
            "model_version": item.model_version,
            "total_records": item.total_records,
            "rows_processed": item.rows_processed,
            "thresholds": {"high": item.high_threshold, "medium": item.medium_threshold},
            "detected_columns": json.loads(item.detected_columns_json or "[]"),
            "feature_columns": json.loads(item.feature_columns_json or "[]"),
            "scoring_summary": json.loads(item.scoring_summary_json or "{}"),
            "created_at": item.created_at,
        }

    def _serialize_record(self, item: TransactionRecord) -> dict:
        return {
            "dataset_id": item.dataset_id,
            "account_id": item.account_id,
            "transaction_id": item.transaction_id,
            "risk_score": item.risk_score,
            "risk_category": item.risk_category,
            "ae_loss": item.ae_loss,
            "if_score": item.if_score,
            "is_anomaly": item.is_anomaly,
            "features": json.loads(item.features_json or "{}"),
            "explanation": json.loads(item.explanation_json or "[]"),
            "created_at": item.created_at,
        }
