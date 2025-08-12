from fastapi import APIRouter
from .endpoints import auth, projects, sources, tasks, newsletters, callbacks, events, subscribers, uploads

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(projects.router, prefix="/projects", tags=["projects"])
api_router.include_router(sources.router, prefix="/projects", tags=["sources"])
api_router.include_router(tasks.router, prefix="/tasks", tags=["tasks"])
api_router.include_router(newsletters.router, prefix="/projects", tags=["newsletters"])
api_router.include_router(subscribers.router, prefix="/projects", tags=["subscribers"])
api_router.include_router(callbacks.router, prefix="", tags=["callbacks"])
api_router.include_router(events.router, prefix="", tags=["events"])
api_router.include_router(uploads.router, prefix="/api/v1", tags=["uploads"])