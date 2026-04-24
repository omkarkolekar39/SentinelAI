from __future__ import annotations

import json
from typing import Any

from core.config import CACHE_DIR, settings
from utils.runtime import load_json, save_json_atomic

try:
    from kafka import KafkaProducer
except Exception:  # pragma: no cover
    KafkaProducer = None


class KafkaAlertPublisher:
    def __init__(self) -> None:
        self.events_path = CACHE_DIR / "stream_alerts.json"
        self.buffer = load_json(self.events_path, [])
        self.producer = None
        if settings.enable_kafka and KafkaProducer is not None:
            try:
                self.producer = KafkaProducer(
                    bootstrap_servers=settings.kafka_bootstrap_servers,
                    value_serializer=lambda payload: json.dumps(payload).encode("utf-8"),
                )
            except Exception:
                self.producer = None

    def publish(self, event: dict[str, Any]) -> None:
        if self.producer:
            self.producer.send(settings.kafka_topic, event)
            self.producer.flush()
            return
        self.buffer.append(event)
        save_json_atomic(self.events_path, self.buffer[-250:])


def publish_fraud_alerts(
    publisher: KafkaAlertPublisher,
    *,
    alerts: list[dict[str, Any]],
    dataset_id: str,
    model_version: str | None,
) -> None:
    for alert in alerts:
        publisher.publish(
            {
                "event": "fraud_alert",
                "dataset_id": dataset_id,
                "model_version": model_version,
                "payload": alert,
            }
        )
