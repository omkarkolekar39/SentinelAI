from __future__ import annotations

from collections import Counter

import numpy as np

from schemas import DashboardCharts, DashboardSummary, DriftReport


class DashboardService:
    def summary(
        self,
        latest_scores: list[dict],
        latest_model_version: str | None,
        latest_training_job: str | None,
        drift_report: DriftReport,
        thresholds: dict[str, float],
    ) -> DashboardSummary:
        total = len(latest_scores)
        anomalies = sum(1 for row in latest_scores if row["is_anomaly"])
        high_risk = sum(1 for row in latest_scores if row["risk_category"] == "High Risk")
        medium_risk = sum(1 for row in latest_scores if row["risk_category"] == "Medium Risk")
        low_risk = sum(1 for row in latest_scores if row["risk_category"] == "Low Risk")
        average = round(float(np.mean([row["risk_score"] for row in latest_scores])), 4) if latest_scores else 0.0
        return DashboardSummary(
            total_transactions=total,
            anomalies_detected=anomalies,
            high_risk_accounts=high_risk,
            medium_risk_accounts=medium_risk,
            low_risk_accounts=low_risk,
            average_risk_score=average,
            active_model_version=latest_model_version,
            drift_detected=drift_report.drift_detected,
            latest_training_job=latest_training_job,
            high_threshold=thresholds["high"],
            medium_threshold=thresholds["medium"],
        )

    def charts(self, latest_scores: list[dict]) -> DashboardCharts:
        distribution = Counter(row["risk_category"] for row in latest_scores)
        timeline = [
            {
                "transaction_id": row["transaction_id"],
                "account_id": row["account_id"],
                "risk_score": row["risk_score"],
                "risk_category": row["risk_category"],
            }
            for row in latest_scores[:30]
        ]
        autoencoder_series = [
            {
                "transaction_id": row["transaction_id"],
                "account_id": row["account_id"],
                "value": row["ae_loss"],
                "risk_category": row["risk_category"],
            }
            for row in latest_scores[:30]
        ]
        isolation_forest_series = [
            {
                "transaction_id": row["transaction_id"],
                "account_id": row["account_id"],
                "value": row["if_score"],
                "risk_category": row["risk_category"],
            }
            for row in latest_scores[:30]
        ]
        diagnostics = {
            "mean_ae_loss": round(float(np.mean([row["ae_loss"] for row in latest_scores])), 6) if latest_scores else 0.0,
            "mean_if_score": round(float(np.mean([row["if_score"] for row in latest_scores])), 6) if latest_scores else 0.0,
            "max_risk_score": round(float(np.max([row["risk_score"] for row in latest_scores])), 4) if latest_scores else 0.0,
        }
        return DashboardCharts(
            risk_distribution=dict(distribution),
            risk_timeline=timeline,
            autoencoder_series=autoencoder_series,
            isolation_forest_series=isolation_forest_series,
            diagnostics=diagnostics,
        )
