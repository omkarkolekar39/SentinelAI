# Fraud Detect AI Backend

This backend provides the FastAPI engine for SentinelAI with:

- CSV ingestion and whole-dataset analytics
- 1-100 risk scoring with traffic-light categorization
- Autoencoder + Isolation Forest hybrid scoring
- Customer 360 views, notifications, actions, and audit logs
- Admin approval flow for analyst access
- Optional Redis, Kafka, MLflow, and feature-store integrations
- WebSocket fraud alerts and background retraining hooks

## Run

```powershell
cd D:\SentinelAI\backend
.\venv\Scripts\python -m uvicorn main:app --reload
```

## Notes

- Runtime artifacts are stored under `backend/core/runtime/`.
- CSV upload endpoints accept raw `text/csv` request bodies.
- The structured backend folders under `api`, `services`, `ml`, `database`, `schemas`, `streaming`, `workers`, and `websocket` are part of the project architecture, while the current working runtime implementation is still centered in `backend/core/app`.
