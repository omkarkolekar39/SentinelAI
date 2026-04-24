from __future__ import annotations

import json
import threading
from collections import defaultdict
from typing import Any

from core.config import CACHE_DIR, FEATURE_STORE_DIR, settings
from streaming.producers import KafkaAlertPublisher
from utils.runtime import load_json, save_json_atomic

try:
    import mlflow
except Exception:  # pragma: no cover
    mlflow = None

try:
    import redis
except Exception:  # pragma: no cover
    redis = None


class MetricsRegistry:
    def __init__(self) -> None:
        self.counters = defaultdict(int)
        self.gauges: dict[str, float] = {}
        self.observations = defaultdict(list)

    def inc(self, name: str, amount: int = 1) -> None:
        self.counters[name] += amount

    def gauge(self, name: str, value: float) -> None:
        self.gauges[name] = value

    def observe(self, name: str, value: float) -> None:
        self.observations[name].append(float(value))

    def render(self) -> str:
        lines: list[str] = []
        for name, value in sorted(self.counters.items()):
            lines.append(f"# TYPE {name} counter")
            lines.append(f"{name} {value}")
        for name, value in sorted(self.gauges.items()):
            lines.append(f"# TYPE {name} gauge")
            lines.append(f"{name} {value}")
        for name, values in sorted(self.observations.items()):
            if not values:
                continue
            average = sum(values) / len(values)
            lines.append(f"# TYPE {name}_avg gauge")
            lines.append(f"{name}_avg {average}")
        return "\n".join(lines) + "\n"


class RedisCache:
    def __init__(self) -> None:
        self.local_cache_path = CACHE_DIR / "predictions.json"
        self.local_cache = load_json(self.local_cache_path, {})
        self._lock = threading.RLock()
        self.client = None
        if settings.enable_redis and redis is not None:
            try:
                self.client = redis.from_url(settings.redis_url, decode_responses=True)
                self.client.ping()
            except Exception:
                self.client = None

    def get(self, key: str) -> Any | None:
        if self.client:
            raw = self.client.get(key)
            return json.loads(raw) if raw else None
        return self.local_cache.get(key)

    def set(self, key: str, value: Any) -> None:
        if self.client:
            self.client.set(key, json.dumps(value, default=str))
            return
        with self._lock:
            self.local_cache[key] = value
            save_json_atomic(self.local_cache_path, self.local_cache)


class FeatureStoreAdapter:
    def __init__(self) -> None:
        self.path = FEATURE_STORE_DIR / "online_store.json"
        self.store = load_json(self.path, {})
        self._lock = threading.RLock()

    def upsert(self, account_id: str, features: dict[str, Any]) -> None:
        self.upsert_many({account_id: features})

    def upsert_many(self, updates: dict[str, dict[str, Any]]) -> None:
        if not updates:
            return
        with self._lock:
            self.store.update(updates)
            save_json_atomic(self.path, self.store)

    def get(self, account_id: str) -> dict[str, Any] | None:
        with self._lock:
            return self.store.get(account_id)


class MLflowAdapter:
    def __init__(self) -> None:
        self.enabled = bool(settings.enable_mlflow and mlflow is not None)
        if self.enabled and settings.mlflow_tracking_uri:
            mlflow.set_tracking_uri(settings.mlflow_tracking_uri)

    def log_training_run(self, run_name: str, params: dict[str, Any], metrics: dict[str, float]) -> None:
        if not self.enabled:
            return
        with mlflow.start_run(run_name=run_name):
            mlflow.log_params(params)
            mlflow.log_metrics(metrics)
