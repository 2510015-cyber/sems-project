from fastapi import APIRouter
from app.api.v1.endpoints import health, auth, exam, monitoring

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(exam.router, prefix="/exam", tags=["exam"])
api_router.include_router(monitoring.router, prefix="/monitoring", tags=["monitoring"])
api_router.include_router(health.router, tags=["health"])
