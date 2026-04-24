from __future__ import annotations

from pydantic import BaseModel

from schemas.data_ingestion import ScoreRecord


class ScoreResponse(BaseModel):
    model_version: str
    records: list[ScoreRecord]
