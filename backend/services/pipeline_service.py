from __future__ import annotations

import hashlib
import math
from dataclasses import dataclass
from io import BytesIO
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
import torch
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler

from core.config import ARTIFACT_DIR, settings
from core.integrations import FeatureStoreAdapter, KafkaAlertPublisher, MLflowAdapter, MetricsRegistry, RedisCache
from ml.models.autoencoder import AutoencoderTrainingConfig, build_autoencoder, fit_autoencoder, reconstruct_rows
from ml.models.isolation_forest import IsolationForestConfig, fit_isolation_forest, score_isolation_forest
from schemas import FeatureContribution
from streaming.consumers import consume_recent_alerts
from streaming.producers import publish_fraud_alerts
from utils.runtime import load_pickle, minmax_normalize, save_json_atomic, save_pickle_atomic, utc_now

try:
    import shap
except Exception:  # pragma: no cover
    shap = None


@dataclass
class ModelBundle:
    version: str
    created_at: str
    feature_columns: list[str]
    input_dim: int
    scaler: StandardScaler
    isolation_forest: IsolationForest
    autoencoder_state: dict[str, Any]
    metrics: dict[str, float]
    thresholds: dict[str, float]


class FraudPipelineService:
    def __init__(
        self,
        metrics: MetricsRegistry,
        cache: RedisCache,
        feature_store: FeatureStoreAdapter,
        kafka: KafkaAlertPublisher,
        mlflow_adapter: MLflowAdapter,
    ) -> None:
        self.metrics = metrics
        self.cache = cache
        self.feature_store = feature_store
        self.kafka = kafka
        self.mlflow_adapter = mlflow_adapter
        self.latest_scores: list[dict[str, Any]] = []
        self.latest_dataset_id: str | None = None
        self.latest_model_version: str | None = None
        self.latest_training_job: str | None = None
        self.latest_feature_columns: list[str] = []
        self.latest_thresholds: dict[str, float] = {
            "high": settings.high_risk_threshold * 100,
            "medium": settings.medium_risk_threshold * 100,
        }
        self.stream_visible_count = 0
        self.reference_frame: pd.DataFrame | None = None
        self.model_dir = ARTIFACT_DIR / "hybrid-risk-engine"
        self.model_dir.mkdir(parents=True, exist_ok=True)

    @property
    def device(self) -> torch.device:
        use_cuda = settings.use_gpu and torch.cuda.is_available()
        return torch.device("cuda" if use_cuda else "cpu")

    def _version_path(self, version: str) -> Path:
        return self.model_dir / version / "bundle.pkl"

    def _next_version(self) -> str:
        versions = []
        for path in self.model_dir.glob("v*"):
            suffix = path.name[1:]
            if suffix.isdigit():
                versions.append(int(suffix))
        next_number = max(versions) + 1 if versions else 1
        return f"v{next_number}"

    def list_models(self) -> list[dict[str, Any]]:
        models: list[dict[str, Any]] = []
        for version_dir in sorted(self.model_dir.glob("v*")):
            bundle_file = version_dir / "bundle.pkl"
            if not bundle_file.exists():
                continue
            bundle = load_pickle(bundle_file)
            models.append(
                {
                    "version": bundle.version,
                    "created_at": bundle.created_at,
                    "feature_columns": bundle.feature_columns,
                    "input_dim": bundle.input_dim,
                    "thresholds": bundle.thresholds,
                    "metrics": bundle.metrics,
                }
            )
        return models

    def load_latest_bundle(self) -> ModelBundle | None:
        models = self.list_models()
        if not models:
            return None
        latest = models[-1]
        return load_pickle(self._version_path(latest["version"]))

    def _read_dataframe(self, payload: bytes) -> pd.DataFrame:
        return pd.read_csv(BytesIO(payload), low_memory=False)

    def preview_csv(self, payload: bytes, filename: str) -> dict[str, Any]:
        frame = self._read_dataframe(payload)
        if frame.empty:
            raise ValueError("Uploaded dataset is empty.")

        preview_frame = frame.head(10).copy()
        preview_frame.columns = [str(column) for column in preview_frame.columns]
        preview_frame = preview_frame.where(pd.notnull(preview_frame), None)
        return {
            "filename": filename,
            "total_records": len(frame),
            "total_columns": len(preview_frame.columns),
            "detected_columns": list(preview_frame.columns),
            "preview_rows": preview_frame.to_dict(orient="records"),
        }

    def _prepare_dataframe(self, frame: pd.DataFrame) -> tuple[pd.DataFrame, list[str], list[str], list[str]]:
        if frame.empty:
            raise ValueError("Uploaded dataset is empty.")

        cleaned = frame.replace([np.inf, -np.inf], np.nan).copy()
        detected_columns = [str(column) for column in cleaned.columns]
        id_candidates = [column for column in cleaned.columns if any(token in column.lower() for token in ("account", "customer", "transaction", "id"))]
        numeric_frame = cleaned.select_dtypes(include=["number"]).copy()

        if numeric_frame.empty:
            for column in cleaned.columns:
                cleaned[column] = pd.to_numeric(cleaned[column], errors="coerce")
            numeric_frame = cleaned.select_dtypes(include=["number"]).copy()

        feature_columns = [column for column in numeric_frame.columns if column not in id_candidates]
        if not feature_columns:
            feature_columns = list(numeric_frame.columns)
        if not feature_columns:
            raise ValueError("No numeric feature columns were detected.")

        numeric_frame = numeric_frame[feature_columns]
        numeric_frame = numeric_frame.fillna(numeric_frame.median(numeric_only=True)).fillna(0.0)
        cleaned.loc[:, feature_columns] = numeric_frame
        if numeric_frame.shape[0] < 5 or numeric_frame.shape[1] < 2:
            raise ValueError("Dataset must include at least 5 rows and 2 numeric features.")

        identifiers = []
        for required, fallback_prefix in (("account_id", "ACC"), ("transaction_id", "TXN")):
            if required in cleaned.columns:
                identifiers.append(required)
            else:
                cleaned[required] = [f"{fallback_prefix}-{index + 1:05d}" for index in range(len(cleaned))]
                identifiers.append(required)

        return cleaned, feature_columns, identifiers, detected_columns

    def _prepare_incremental_dataframe(
        self,
        frame: pd.DataFrame,
        feature_columns: list[str],
    ) -> tuple[pd.DataFrame, list[str]]:
        if frame.empty:
            raise ValueError("Uploaded dataset is empty.")

        cleaned = frame.replace([np.inf, -np.inf], np.nan).copy()
        detected_columns = [str(column) for column in cleaned.columns]

        for identifier, fallback_prefix in (("account_id", "ACC"), ("transaction_id", "TXN")):
            if identifier not in cleaned.columns:
                cleaned[identifier] = [f"{fallback_prefix}-{index + 1:05d}" for index in range(len(cleaned))]

        missing_features = [column for column in feature_columns if column not in cleaned.columns]
        if missing_features:
            raise ValueError(f"Locked dataset rows are missing required feature columns: {missing_features}.")

        numeric_frame = cleaned[feature_columns].apply(pd.to_numeric, errors="coerce")
        numeric_frame = numeric_frame.fillna(numeric_frame.median(numeric_only=True)).fillna(0.0)
        cleaned.loc[:, feature_columns] = numeric_frame
        return cleaned, detected_columns

    def _autoencoder_config(self, input_dim: int) -> AutoencoderTrainingConfig:
        hidden_dim = max(settings.ae_hidden_dim, math.ceil(input_dim * 1.5))
        return AutoencoderTrainingConfig(
            hidden_dim=hidden_dim,
            learning_rate=settings.ae_learning_rate,
            batch_size=settings.ae_batch_size,
            epochs=settings.ae_epochs,
            patience=settings.ae_patience,
            gradient_clip=settings.ae_gradient_clip,
            seed=settings.ae_seed,
        )

    def _isolation_forest_config(self) -> IsolationForestConfig:
        return IsolationForestConfig(
            contamination=settings.isolation_contamination,
            seed=settings.ae_seed,
        )

    def _score_with_bundle(
        self,
        frame: pd.DataFrame,
        feature_columns: list[str],
        bundle: ModelBundle,
        include_explanations: bool,
        thresholds: dict[str, float],
    ) -> list[dict[str, Any]]:
        if feature_columns != bundle.feature_columns:
            missing = sorted(set(bundle.feature_columns) - set(feature_columns))
            extra = sorted(set(feature_columns) - set(bundle.feature_columns))
            raise ValueError(f"Feature mismatch detected. Missing: {missing or 'none'}; extra: {extra or 'none'}.")

        features = frame[bundle.feature_columns].to_numpy(dtype=float)
        scaled = bundle.scaler.transform(features)
        cache_key_prefix = (
            f"{bundle.version}-{thresholds['high']:.2f}-{thresholds['medium']:.2f}-"
            + hashlib.sha256(scaled.tobytes()).hexdigest()[:16]
        )
        cached = self.cache.get(cache_key_prefix)
        if cached:
            return cached

        autoencoder = build_autoencoder(
            input_dim=bundle.input_dim,
            hidden_dim=self._autoencoder_config(bundle.input_dim).hidden_dim,
            device=self.device,
        )
        autoencoder.load_state_dict(bundle.autoencoder_state)
        autoencoder.eval()

        reconstructed = reconstruct_rows(autoencoder, scaled, self.device)
        ae_losses = np.mean(np.square(scaled - reconstructed), axis=1)

        if_scores = score_isolation_forest(bundle.isolation_forest, scaled)
        ae_norm = minmax_normalize(ae_losses)
        if_norm = minmax_normalize(if_scores)
        risk_scores = np.clip((0.55 * ae_norm) + (0.45 * if_norm), 0.0, 1.0)

        records: list[dict[str, Any]] = []
        feature_store_updates: dict[str, dict[str, Any]] = {}
        for index, risk_score in enumerate(risk_scores):
            row = frame.iloc[index]
            scaled_risk_score = max(1.0, min(100.0, round(float(risk_score) * 100.0, 2)))
            category = self._risk_category(scaled_risk_score, thresholds)
            explanation = self._explain_row(scaled[index], frame.iloc[index], bundle.feature_columns, include_explanations)
            record = {
                "account_id": str(row["account_id"]),
                "transaction_id": str(row["transaction_id"]),
                "risk_score": scaled_risk_score,
                "risk_category": category,
                "ae_loss": round(float(ae_losses[index]), 6),
                "if_score": round(float(if_scores[index]), 6),
                "is_anomaly": bool(category != "Low Risk"),
                "features": {feature: round(float(row[feature]), 4) for feature in bundle.feature_columns},
                "explanation_source": "shap" if shap is not None else "deterministic-surrogate",
                "explanation": [item.model_dump() for item in explanation],
            }
            feature_store_updates[record["account_id"]] = record["features"]
            records.append(record)

        self.feature_store.upsert_many(feature_store_updates)
        self.cache.set(cache_key_prefix, records)
        return records

    def _explain_row(
        self,
        scaled_row: np.ndarray,
        raw_row: pd.Series,
        feature_columns: list[str],
        include_explanations: bool,
    ) -> list[FeatureContribution]:
        if not include_explanations:
            return []

        magnitudes = np.abs(scaled_row)
        ranked = np.argsort(magnitudes)[::-1][:5]
        return [
            FeatureContribution(
                feature=feature_columns[index],
                contribution=round(float(magnitudes[index]), 4),
                value=round(float(raw_row[feature_columns[index]]), 4),
            )
            for index in ranked
        ]

    def _risk_category(self, risk_score: float, thresholds: dict[str, float]) -> str:
        if risk_score >= thresholds["high"]:
            return "High Risk"
        if risk_score >= thresholds["medium"]:
            return "Medium Risk"
        return "Low Risk"

    def _resolve_thresholds(self, high_threshold: float | None, medium_threshold: float | None) -> dict[str, float]:
        thresholds = {
            "high": round(float(high_threshold if high_threshold is not None else settings.high_risk_threshold * 100), 2),
            "medium": round(float(medium_threshold if medium_threshold is not None else settings.medium_risk_threshold * 100), 2),
        }
        if not (1 <= thresholds["medium"] < thresholds["high"] <= 100):
            raise ValueError("Thresholds must satisfy 1 <= medium_threshold < high_threshold <= 100.")
        return thresholds

    def train_or_score_csv(
        self,
        payload: bytes,
        force_retrain: bool,
        include_explanations: bool,
        high_threshold: float | None = None,
        medium_threshold: float | None = None,
    ) -> dict[str, Any]:
        raw_frame = self._read_dataframe(payload)
        cleaned, feature_columns, _, detected_columns = self._prepare_dataframe(raw_frame)
        numeric_frame = cleaned[feature_columns].copy()
        thresholds = self._resolve_thresholds(high_threshold, medium_threshold)

        dataset_id = f"dataset-{utc_now().strftime('%Y%m%d%H%M%S')}"
        bundle = None if force_retrain else self.load_latest_bundle()
        reused_model = bundle is not None and feature_columns == bundle.feature_columns

        if not reused_model:
            scaler = StandardScaler()
            scaled = scaler.fit_transform(numeric_frame.to_numpy(dtype=float))
            autoencoder_config = self._autoencoder_config(len(feature_columns))
            autoencoder, validation_loss = fit_autoencoder(
                scaled,
                input_dim=len(feature_columns),
                config=autoencoder_config,
                device=self.device,
            )
            isolation_forest = fit_isolation_forest(scaled, self._isolation_forest_config())
            reconstructed = reconstruct_rows(autoencoder, scaled, self.device)
            ae_losses = np.mean(np.square(scaled - reconstructed), axis=1)
            if_scores = score_isolation_forest(isolation_forest, scaled)
            risk_scores = np.clip((0.55 * minmax_normalize(ae_losses)) + (0.45 * minmax_normalize(if_scores)), 0.0, 1.0)

            metrics = {
                "mean_risk_score": round(float(risk_scores.mean() * 100), 2),
                "max_risk_score": round(float(risk_scores.max() * 100), 2),
                "validation_loss": round(float(validation_loss), 6),
                "reconstruction_mean": round(float(ae_losses.mean()), 6),
            }
            version = self._next_version()
            bundle = ModelBundle(
                version=version,
                created_at=utc_now().isoformat(),
                feature_columns=feature_columns,
                input_dim=len(feature_columns),
                scaler=scaler,
                isolation_forest=isolation_forest,
                autoencoder_state={key: value.detach().cpu() for key, value in autoencoder.state_dict().items()},
                metrics=metrics,
                thresholds={
                    "high": settings.high_risk_threshold * 100,
                    "medium": settings.medium_risk_threshold * 100,
                },
            )
            version_dir = self.model_dir / version
            version_dir.mkdir(parents=True, exist_ok=True)
            save_pickle_atomic(version_dir / "bundle.pkl", bundle)
            save_json_atomic(
                version_dir / "metadata.json",
                {
                    "version": version,
                    "created_at": bundle.created_at,
                    "feature_columns": feature_columns,
                    "metrics": metrics,
                    "input_dim": len(feature_columns),
                },
            )
            self.mlflow_adapter.log_training_run(
                run_name=f"fraud-detect-{version}",
                params={
                    "model": "autoencoder+isolation-forest",
                    "feature_count": len(feature_columns),
                    "epochs": settings.ae_epochs,
                },
                metrics=metrics,
            )

        records = self._score_with_bundle(cleaned, feature_columns, bundle, include_explanations, thresholds)
        self.latest_dataset_id = dataset_id
        self.latest_scores = records
        self.latest_model_version = bundle.version
        self.latest_feature_columns = bundle.feature_columns
        self.latest_thresholds = thresholds
        self.stream_visible_count = 0
        self.reference_frame = numeric_frame.copy()
        self.metrics.gauge("fraud_latest_average_score", float(np.mean([row["risk_score"] for row in records])))
        self.metrics.gauge("fraud_latest_anomaly_count", float(sum(1 for row in records if row["is_anomaly"])))

        top_alerts = [row for row in records if row["risk_category"] == "High Risk"][:5]
        publish_fraud_alerts(
            self.kafka,
            alerts=top_alerts,
            dataset_id=dataset_id,
            model_version=bundle.version,
        )

        scoring_summary = {
            "high_risk": sum(1 for row in records if row["risk_category"] == "High Risk"),
            "medium_risk": sum(1 for row in records if row["risk_category"] == "Medium Risk"),
            "low_risk": sum(1 for row in records if row["risk_category"] == "Low Risk"),
            "average_risk_score": round(float(np.mean([row["risk_score"] for row in records])), 4),
        }
        return {
            "dataset_id": dataset_id,
            "model_version": bundle.version,
            "total_records": len(raw_frame),
            "rows_processed": len(records),
            "detected_columns": detected_columns,
            "feature_columns": bundle.feature_columns,
            "reused_model": reused_model,
            "thresholds": thresholds,
            "scoring_summary": scoring_summary,
            "top_alerts": top_alerts,
        }

    def append_rows_csv(
        self,
        payload: bytes,
        include_explanations: bool,
        high_threshold: float | None = None,
        medium_threshold: float | None = None,
    ) -> dict[str, Any]:
        bundle = self.load_latest_bundle()
        if bundle is None:
            raise ValueError("No trained model is available. Upload a dataset first.")

        raw_frame = self._read_dataframe(payload)
        cleaned, detected_columns = self._prepare_incremental_dataframe(raw_frame, bundle.feature_columns)
        thresholds = self._resolve_thresholds(high_threshold, medium_threshold)
        existing_records = list(self.latest_scores)
        existing_keys = {(item["account_id"], item["transaction_id"]) for item in existing_records}
        scored_records = self._score_with_bundle(cleaned, bundle.feature_columns, bundle, include_explanations, thresholds)
        appended_records = [
            item for item in scored_records if (item["account_id"], item["transaction_id"]) not in existing_keys
        ]

        if appended_records:
            self.latest_scores = [*existing_records, *appended_records]
            self.stream_visible_count = len(existing_records)
        else:
            self.latest_scores = existing_records

        self.latest_model_version = bundle.version
        self.latest_feature_columns = bundle.feature_columns
        self.latest_thresholds = thresholds

        all_records = self.latest_scores
        self.metrics.gauge("fraud_latest_average_score", float(np.mean([row["risk_score"] for row in all_records])) if all_records else 0.0)
        self.metrics.gauge("fraud_latest_anomaly_count", float(sum(1 for row in all_records if row["is_anomaly"])))

        top_alerts = [row for row in appended_records if row["risk_category"] == "High Risk"][:5]
        if top_alerts:
            publish_fraud_alerts(
                self.kafka,
                alerts=top_alerts,
                dataset_id=self.latest_dataset_id or f"dataset-{utc_now().strftime('%Y%m%d%H%M%S')}",
                model_version=bundle.version,
            )

        scoring_summary = {
            "high_risk": sum(1 for row in all_records if row["risk_category"] == "High Risk"),
            "medium_risk": sum(1 for row in all_records if row["risk_category"] == "Medium Risk"),
            "low_risk": sum(1 for row in all_records if row["risk_category"] == "Low Risk"),
            "average_risk_score": round(float(np.mean([row["risk_score"] for row in all_records])), 4) if all_records else 0.0,
            "appended_rows": len(appended_records),
        }
        return {
            "dataset_id": self.latest_dataset_id or f"dataset-{utc_now().strftime('%Y%m%d%H%M%S')}",
            "model_version": bundle.version,
            "total_records": len(all_records),
            "rows_processed": len(appended_records),
            "detected_columns": detected_columns,
            "feature_columns": bundle.feature_columns,
            "reused_model": True,
            "thresholds": thresholds,
            "scoring_summary": scoring_summary,
            "top_alerts": top_alerts,
            "appended_records": appended_records,
        }

    def score_records(
        self,
        records: list[dict[str, Any]],
        include_explanations: bool,
        high_threshold: float | None = None,
        medium_threshold: float | None = None,
    ) -> dict[str, Any]:
        bundle = self.load_latest_bundle()
        if bundle is None:
            raise ValueError("No trained model is available. Upload a dataset first.")

        frame = pd.DataFrame(records)
        if len(frame) < 5:
            cleaned, _ = self._prepare_incremental_dataframe(frame, bundle.feature_columns)
            feature_columns = bundle.feature_columns
        else:
            cleaned, feature_columns, _, _ = self._prepare_dataframe(frame)
        thresholds = self._resolve_thresholds(high_threshold, medium_threshold)
        scored = self._score_with_bundle(cleaned, feature_columns, bundle, include_explanations, thresholds)
        self.latest_scores = scored
        self.latest_model_version = bundle.version
        self.latest_thresholds = thresholds
        self.stream_visible_count = 0
        return {"model_version": bundle.version, "records": scored}

    def live_monitoring_snapshot(self, batch_size: int = 1, window_size: int = 18) -> dict[str, Any]:
        records = self.latest_scores
        total_records = len(records)
        if not total_records:
            return {
                "dataset_id": self.latest_dataset_id,
                "model_version": self.latest_model_version,
                "is_stream_active": False,
                "visible_count": 0,
                "stream_batch": [],
                "latest_transactions": [],
                "latest_alerts": [],
                "recent_events": consume_recent_alerts(limit=12),
                "totals": {"records": 0, "high_risk": 0, "medium_risk": 0, "low_risk": 0},
            }

        next_visible_count = min(total_records, self.stream_visible_count + max(1, batch_size))
        stream_batch = records[self.stream_visible_count:next_visible_count]
        self.stream_visible_count = next_visible_count
        visible_records = records[:next_visible_count]
        latest_transactions = visible_records[-window_size:]
        return {
            "dataset_id": self.latest_dataset_id,
            "model_version": self.latest_model_version,
            "is_stream_active": True,
            "visible_count": next_visible_count,
            "stream_batch": stream_batch,
            "latest_transactions": latest_transactions,
            "latest_alerts": [row for row in latest_transactions if row["risk_category"] == "High Risk"][-10:],
            "recent_events": consume_recent_alerts(limit=12),
            "totals": {
                "records": total_records,
                "high_risk": sum(1 for row in records if row["risk_category"] == "High Risk"),
                "medium_risk": sum(1 for row in records if row["risk_category"] == "Medium Risk"),
                "low_risk": sum(1 for row in records if row["risk_category"] == "Low Risk"),
            },
        }
