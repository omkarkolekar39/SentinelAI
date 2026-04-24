from __future__ import annotations

from typing import Any

from core.config import CACHE_DIR
from utils.runtime import load_json


def consume_recent_alerts(limit: int = 25) -> list[dict[str, Any]]:
    events = load_json(CACHE_DIR / "stream_alerts.json", [])
    if not isinstance(events, list):
        return []
    return list(events[-limit:])
