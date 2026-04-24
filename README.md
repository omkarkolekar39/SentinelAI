# SentinelAI

SentinelAI is a fraud detection platform with a Python FastAPI backend and a React/Vite frontend. The project includes risk scoring, customer analytics, alerting, action workflows, and admin approval functionality.

## Features

- FastAPI backend for fraud detection APIs
- React/Vite frontend for dashboards, action center, and admin approval flows
- CSV ingestion and dataset analytics
- Hybrid anomaly scoring using Autoencoder + Isolation Forest
- 1-100 risk scoring with traffic-light risk categories
- Customer 360 views and transaction detail insights
- Notifications, audit logs, and action tracking
- WebSocket-based real-time fraud alerting
- Background workers for retraining and streaming support
- Optional integrations for Redis, Kafka, MLflow, and feature store workflows
- Modular backend architecture with `api`, `services`, `ml`, `database`, `streaming`, and `websocket`

## Project Structure

- `backend/` - FastAPI backend application
  - `api/` - API route definitions and request handlers
  - `services/` - business logic and service layer
  - `ml/` - machine learning models and inference logic
  - `database/` - SQLAlchemy models and session management
  - `streaming/` - producer/consumer streaming helpers
  - `websocket/` - real-time socket manager
  - `workers/` - background task runner and Celery app setup

- `frontend/` - React application built with Vite
  - `src/` - app components, pages, API clients, hooks, and context providers
  - `public/` - static assets
  - `package.json` - frontend dependency and script definitions

- `deployment/` - deployment scaffolding and Docker compose example

## Prerequisites

- Python 3.11+ or compatible version
- Node.js 18+ and npm
- Git (optional)

## Backend Setup

1. Open a terminal and navigate to `backend/`:
   ```powershell
   cd D:\SentinelAI\backend
   ```

2. Create a Python virtual environment (if not already present):
   ```powershell
   python -m venv venv
   ```

3. Activate the virtual environment:
   ```powershell
   .\venv\Scripts\Activate.ps1
   ```

4. Install Python dependencies:
   ```powershell
   pip install -r requirements.txt
   ```

5. Run the backend server:
   ```powershell
   .\venv\Scripts\python -m uvicorn main:app --reload
   ```

## Frontend Setup

1. Open a terminal and navigate to `frontend/`:
   ```powershell
   cd D:\SentinelAI\frontend
   ```

2. Install frontend dependencies:
   ```powershell
   npm install
   ```

3. Start the development server:
   ```powershell
   npm run dev
   ```

4. Build the frontend for production:
   ```powershell
   npm run build
   ```

5. Preview the production build locally:
   ```powershell
   npm run preview
   ```

## Notes

- The backend uses `backend/requirements.txt` for Python packages.
- The frontend uses `frontend/package.json` for npm dependencies and scripts.
- The deployment folder contains a minimal `docker-compose.yml` scaffold.
- If you removed `backend/venv` or `frontend/node_modules`, re-run the setup commands above.

