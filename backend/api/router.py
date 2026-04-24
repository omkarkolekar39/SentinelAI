from fastapi import APIRouter

from api.v1 import auth_router, cases_router, dashboard_router, graph_router, pipeline_router, simulation_router
from core.config import settings


api_router = APIRouter(prefix=settings.api_prefix)
api_router.include_router(auth_router)
api_router.include_router(pipeline_router)
api_router.include_router(dashboard_router)
api_router.include_router(cases_router)
api_router.include_router(graph_router)
api_router.include_router(simulation_router)
