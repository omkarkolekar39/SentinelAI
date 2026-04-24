from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path


def _env_bool(name: str, default: bool) -> bool:
    value = os.getenv(name)
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


BACKEND_DIR = Path(__file__).resolve().parents[1]
RUNTIME_DIR = Path(__file__).resolve().parent / "runtime"
ARTIFACT_DIR = RUNTIME_DIR / "models"
FEATURE_STORE_DIR = RUNTIME_DIR / "feature_store"
CACHE_DIR = RUNTIME_DIR / "cache"
DRIFT_DIR = RUNTIME_DIR / "drift"
PRIMARY_DB_PATH = BACKEND_DIR / "one.db"


@dataclass(frozen=True)
class Settings:
    app_name: str = os.getenv("APP_NAME", "SentinelAI Fraud Detect")
    api_prefix: str = os.getenv("API_PREFIX", "/api/v1")
    secret_key: str = os.getenv("SECRET_KEY", "change-me")
    algorithm: str = os.getenv("ALGORITHM", "HS256")
    access_token_expire_minutes: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "120"))
    database_url: str = os.getenv("DATABASE_URL", f"sqlite:///{PRIMARY_DB_PATH.as_posix()}")
    cors_origins: tuple[str, ...] = tuple(
        origin.strip()
        for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
        if origin.strip()
    )
    ae_hidden_dim: int = int(os.getenv("AE_HIDDEN_DIM", "32"))
    ae_epochs: int = int(os.getenv("AE_EPOCHS", "40"))
    ae_batch_size: int = int(os.getenv("AE_BATCH_SIZE", "128"))
    ae_learning_rate: float = float(os.getenv("AE_LEARNING_RATE", "0.001"))
    ae_patience: int = int(os.getenv("AE_PATIENCE", "5"))
    ae_gradient_clip: float = float(os.getenv("AE_GRADIENT_CLIP", "1.0"))
    ae_seed: int = int(os.getenv("AE_SEED", "42"))
    high_risk_threshold: float = float(os.getenv("HIGH_RISK_THRESHOLD", "0.75"))
    medium_risk_threshold: float = float(os.getenv("MEDIUM_RISK_THRESHOLD", "0.45"))
    isolation_contamination: float = float(os.getenv("ISOLATION_CONTAMINATION", "0.07"))
    use_gpu: bool = _env_bool("USE_GPU", True)
    enable_mlflow: bool = _env_bool("ENABLE_MLFLOW", True)
    mlflow_tracking_uri: str = os.getenv("MLFLOW_TRACKING_URI", "")
    enable_redis: bool = _env_bool("ENABLE_REDIS", True)
    redis_url: str = os.getenv("REDIS_URL", "redis://localhost:6379/0")
    enable_kafka: bool = _env_bool("ENABLE_KAFKA", True)
    kafka_bootstrap_servers: str = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092")
    kafka_topic: str = os.getenv("KAFKA_TOPIC", "fraud-alerts")
    enable_feature_store: bool = _env_bool("ENABLE_FEATURE_STORE", True)
    drift_alert_threshold: float = float(os.getenv("DRIFT_ALERT_THRESHOLD", "0.22"))


for directory in (RUNTIME_DIR, ARTIFACT_DIR, FEATURE_STORE_DIR, CACHE_DIR, DRIFT_DIR):
    directory.mkdir(parents=True, exist_ok=True)


settings = Settings()
