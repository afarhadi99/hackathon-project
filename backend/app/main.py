from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api.v1.routers import api_router
from app.api.health import router as health_router
from app.api.metrics import router as metrics_router
import time

app = FastAPI(title=settings.PROJECT_NAME)

origins = [o.strip() for o in settings.FRONTEND_ORIGINS.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    allow_credentials=True,
)

RATE_LIMIT = 100
WINDOW = 10.0
_requests: dict[str, list[float]] = {}

@app.middleware("http")
async def rate_limit_and_size(request: Request, call_next):
    cl = request.headers.get("content-length")
    if cl and cl.isdigit() and int(cl) > settings.MAX_UPLOAD_BYTES:
        return Response("Payload Too Large", status_code=413)
    ip = request.client.host if request.client else "unknown"
    now = time.time()
    arr = [t for t in _requests.get(ip, []) if now - t < WINDOW]
    if len(arr) >= RATE_LIMIT:
        return Response("Too Many Requests", status_code=429)
    arr.append(now)
    _requests[ip] = arr
    return await call_next(request)

app.include_router(health_router, prefix="/api")
app.include_router(metrics_router, prefix="/api")
app.include_router(api_router, prefix=settings.API_V1_PREFIX)