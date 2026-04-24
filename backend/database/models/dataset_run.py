from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, Float, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from database.session import Base
from utils.runtime import utc_now


class DatasetRun(Base):
    __tablename__ = "dataset_runs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    dataset_id: Mapped[str] = mapped_column(String(80), unique=True, index=True)
    uploader: Mapped[str] = mapped_column(String(80), index=True)
    filename: Mapped[str] = mapped_column(String(255), default="uploaded_dataset.csv")
    model_version: Mapped[str] = mapped_column(String(40))
    total_records: Mapped[int] = mapped_column(Integer)
    rows_processed: Mapped[int] = mapped_column(Integer)
    high_threshold: Mapped[float] = mapped_column(Float)
    medium_threshold: Mapped[float] = mapped_column(Float)
    detected_columns_json: Mapped[str] = mapped_column(Text, default="[]")
    feature_columns_json: Mapped[str] = mapped_column(Text, default="[]")
    scoring_summary_json: Mapped[str] = mapped_column(Text, default="{}")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, index=True)
