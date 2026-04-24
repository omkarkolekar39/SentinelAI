from __future__ import annotations

import asyncio

from schemas import JobStatus
from utils.runtime import utc_now


class BackgroundJobService:
    def __init__(self) -> None:
        self.jobs: dict[str, JobStatus] = {}
        self.lock = asyncio.Lock()

    async def create(self, detail: str) -> JobStatus:
        job_id = f"job-{utc_now().strftime('%Y%m%d%H%M%S%f')}"
        job = JobStatus(job_id=job_id, status="queued", created_at=utc_now().isoformat(), detail=detail)
        async with self.lock:
            self.jobs[job_id] = job
        return job

    async def set_status(self, job_id: str, status: str, detail: str) -> None:
        async with self.lock:
            job = self.jobs[job_id]
            self.jobs[job_id] = JobStatus(job_id=job.job_id, status=status, created_at=job.created_at, detail=detail)

    async def list(self) -> list[JobStatus]:
        async with self.lock:
            return list(self.jobs.values())
