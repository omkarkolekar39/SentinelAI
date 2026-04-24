from __future__ import annotations

from core.integrations import FeatureStoreAdapter, KafkaAlertPublisher, MLflowAdapter, MetricsRegistry, RedisCache
from services.action_service import ActionService
from services.audit_service import AuditService
from services.customer_service import Customer360Service
from services.dashboard_service import DashboardService
from services.dataset_service import DatasetService
from services.drift_service import DriftService
from services.job_service import BackgroundJobService
from services.notification_service import NotificationService
from services.pipeline_service import FraudPipelineService
from websocket.manager import RealtimeHub


metrics_registry = MetricsRegistry()
cache = RedisCache()
feature_store_adapter = FeatureStoreAdapter()
kafka_publisher = KafkaAlertPublisher()
mlflow_adapter = MLflowAdapter()
pipeline_service = FraudPipelineService(
    metrics=metrics_registry,
    cache=cache,
    feature_store=feature_store_adapter,
    kafka=kafka_publisher,
    mlflow_adapter=mlflow_adapter,
)
audit_service = AuditService()
notification_service = NotificationService()
action_service = ActionService()
drift_service = DriftService()
dashboard_service = DashboardService()
customer_service = Customer360Service()
dataset_service = DatasetService()
job_service = BackgroundJobService()
realtime_hub = RealtimeHub()


def get_metrics_registry() -> MetricsRegistry:
    return metrics_registry


def get_feature_store_adapter() -> FeatureStoreAdapter:
    return feature_store_adapter


def get_pipeline_service() -> FraudPipelineService:
    return pipeline_service


def get_audit_service() -> AuditService:
    return audit_service


def get_notification_service() -> NotificationService:
    return notification_service


def get_action_service() -> ActionService:
    return action_service


def get_drift_service() -> DriftService:
    return drift_service


def get_dashboard_service() -> DashboardService:
    return dashboard_service


def get_customer_service() -> Customer360Service:
    return customer_service


def get_dataset_service() -> DatasetService:
    return dataset_service


def get_job_service() -> BackgroundJobService:
    return job_service


def get_realtime_hub() -> RealtimeHub:
    return realtime_hub
