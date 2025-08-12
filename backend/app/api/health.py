from fastapi import APIRouter
import httpx
from app.core.config import settings

router = APIRouter()

@router.get("/health")
async def health():
    ok_bridge = False
    try:
        async with httpx.AsyncClient(timeout=5) as c:
            r = await c.get(f"{settings.AO_BRIDGE_URL}/health")
            ok_bridge = r.status_code in (200,)
    except Exception:
        ok_bridge = False
    return {"ok": True, "bridge": ok_bridge}