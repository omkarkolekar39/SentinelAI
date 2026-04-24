from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd

from core.config import DRIFT_DIR, settings
from schemas import DriftReport
from utils.runtime import save_json_atomic


class DriftService:
    def evaluate(self, reference_frame: pd.DataFrame | None, latest_scores: list[dict[str, Any]]) -> DriftReport:
        if reference_frame is None or not latest_scores:
            return DriftReport(
                drift_detected=False,
                drift_score=0.0,
                feature_shifts={},
                retraining_recommended=False,
            )

        current_frame = pd.DataFrame([row["features"] for row in latest_scores])
        feature_shifts: dict[str, float] = {}
        for column in current_frame.columns:
            baseline = reference_frame[column].to_numpy(dtype=float)
            latest = current_frame[column].to_numpy(dtype=float)
            baseline_mean = float(np.mean(baseline))
            baseline_std = float(np.std(baseline) + 1e-9)
            latest_mean = float(np.mean(latest))
            feature_shifts[column] = round(abs(latest_mean - baseline_mean) / baseline_std, 4)

        drift_score = round(float(np.mean(list(feature_shifts.values()) or [0.0])), 4)
        report = DriftReport(
            drift_detected=drift_score >= settings.drift_alert_threshold,
            drift_score=drift_score,
            feature_shifts=feature_shifts,
            retraining_recommended=drift_score >= settings.drift_alert_threshold,
        )
        save_json_atomic(DRIFT_DIR / "latest_report.json", report.model_dump())
        return report
