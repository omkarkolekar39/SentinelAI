from __future__ import annotations

import time

from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse

from api.router import api_router
from core.config import settings
from core.dependencies import get_metrics_registry, get_realtime_hub
from core.security import hash_password
from database.session import SessionLocal, init_db
from services.auth_service import seed_users


app = FastAPI(title=settings.app_name, version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins) or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(api_router)


@app.middleware("http")
async def metrics_middleware(request: Request, call_next):
    metrics = get_metrics_registry()
    started = time.perf_counter()
    response = await call_next(request)
    elapsed = time.perf_counter() - started
    metrics.inc("fraud_http_requests_total")
    metrics.observe("fraud_http_request_duration_seconds", elapsed)
    return response


@app.on_event("startup")
def startup() -> None:
    init_db()
    db = SessionLocal()
    try:
        seed_users(db, hash_password)
    finally:
        db.close()


@app.exception_handler(ValueError)
async def value_error_handler(_: Request, exc: ValueError):
    return PlainTextResponse(str(exc), status_code=400)


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "service": settings.app_name}


@app.get("/metrics", response_class=PlainTextResponse)
async def observability_metrics() -> PlainTextResponse:
    metrics = get_metrics_registry()
    return PlainTextResponse(metrics.render(), media_type="text/plain; version=0.0.4")


@app.websocket("/ws/alerts")
async def alerts(socket: WebSocket):
    realtime_hub = get_realtime_hub()
    await realtime_hub.connect(socket)
    try:
        while True:
            await socket.receive_text()
    except WebSocketDisconnect:
        realtime_hub.disconnect(socket)
