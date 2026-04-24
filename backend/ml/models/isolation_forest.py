from __future__ import annotations

from dataclasses import dataclass

import numpy as np
from sklearn.ensemble import IsolationForest


@dataclass(frozen=True)
class IsolationForestConfig:
    contamination: float
    seed: int


def fit_isolation_forest(features: np.ndarray, config: IsolationForestConfig) -> IsolationForest:
    model = IsolationForest(contamination=config.contamination, random_state=config.seed)
    model.fit(features)
    return model


def score_isolation_forest(model: IsolationForest, features: np.ndarray) -> np.ndarray:
    return -model.score_samples(features)
