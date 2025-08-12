from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
import sqlalchemy as sa
from uuid import UUID
from app.db.session import get_session
from app.db.models.project import Project
from app.db.models.agent_task import AgentTask
from app.db.models.source import Source
from app.db.models.processed_content import ProcessedContent
from app.services.events import event_bus

router = APIRouter()

class AgentEvent(BaseModel):
    project_id: UUID
    event: str
    task_id: str | None = None
    source_id: str | None = None
    status: str | None = None
    data: str | None = None

@router.post("/agent/callback")
async def agent_callback(evt: AgentEvent, db: AsyncSession = Depends(get_session)):
    proj = (await db.execute(sa.select(Project).where(Project.id == evt.project_id))).scalar_one_or_none()
    if not proj:
        raise HTTPException(404, "Project not found")
    if evt.event == "TASK_UPDATE":
        if evt.task_id:
            task = (await db.execute(sa.select(AgentTask).where(AgentTask.id == evt.task_id))).scalar_one_or_none()
            if task and evt.status:
                task.status = evt.status
        if evt.source_id:
            src = (await db.execute(sa.select(Source).where(Source.id == evt.source_id))).scalar_one_or_none()
            if src and evt.status:
                src.status = "PROCESSED" if evt.status == "COMPLETED" else ("PROCESSING" if evt.status == "IN_PROGRESS" else src.status)
        if evt.source_id and evt.data and (evt.status == "COMPLETED"):
            pc = ProcessedContent(source_id=evt.source_id, content_type="SUMMARY", data=evt.data)
            db.add(pc)
        await db.commit()
        await event_bus.publish(str(proj.id), {
            "type": "TASK_UPDATE",
            "task_id": evt.task_id,
            "source_id": evt.source_id,
            "status": evt.status,
        })
        return {"ok": True}
    elif evt.event == "NEWSLETTER_READY":
        await event_bus.publish(str(proj.id), {
            "type": "NEWSLETTER_READY",
            "html": evt.data or ""
        })
        return {"ok": True}
    else:
        return {"ok": False, "reason": "Unknown event"}