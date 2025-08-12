from __future__ import annotations
from fastapi import APIRouter, Request, HTTPException, Depends, Header, Query
from fastapi.responses import StreamingResponse
import asyncio
from jose import jwt
from app.core.config import settings
from sqlalchemy.ext.asyncio import AsyncSession
import sqlalchemy as sa
from app.db.session import get_session
from app.db.models.project import Project
from app.services.events import event_bus

router = APIRouter()

async def validate_project_access(project_id: str, token: str | None, db: AsyncSession) -> Project:
    if not token:
        raise HTTPException(status_code=401, detail="Missing token")
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")
    uid = payload.get("sub")
    if not uid:
        raise HTTPException(status_code=401, detail="Invalid token payload")
    res = await db.execute(sa.select(Project).where(Project.id == project_id, Project.user_id == uid))
    project = res.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@router.get("/projects/{project_id}/events")
async def project_events(request: Request, project_id: str, token: str = Query(None), authorization: str | None = Header(default=None), db: AsyncSession = Depends(get_session)):
    bearer = None
    if authorization and authorization.startswith("Bearer "):
        bearer = authorization.split(" ", 1)[1]
    tok = token or bearer
    await validate_project_access(project_id, tok, db)

    queue = await event_bus.subscribe(project_id)

    async def event_stream():
        yield ": connected\n\n"
        try:
          while True:
            if await request.is_disconnected():
                break
            try:
                evt = await asyncio.wait_for(queue.get(), timeout=15.0)
                from json import dumps
                yield f"data: {dumps(evt)}\n\n"
            except asyncio.TimeoutError:
                yield "event: ping\ndata: {}\n\n"
        finally:
            await event_bus.unsubscribe(project_id, queue)

    return StreamingResponse(event_stream(), media_type="text/event-stream")