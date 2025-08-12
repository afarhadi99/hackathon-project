from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
import sqlalchemy as sa
from app.db.session import get_session
from app.db.models.user import User
from app.db.models.project import Project
from app.db.models.source import Source
from app.db.models.agent_task import AgentTask
from app.schemas.source import SourceURLCreate
from app.schemas.task import TaskOut
from app.services.ao_service import ao_service
from app.services.storage_service import upload_bytes_to_gateway, sha256_hex
from .projects import current_user
from app.core.config import settings
from urllib.parse import urlparse

router = APIRouter()

def _is_valid_http_url(u: str) -> bool:
    try:
        p = urlparse(u)
        return p.scheme in ("http", "https") and bool(p.netloc)
    except Exception:
        return False

def _allowed(ct: str) -> bool:
    allowed = [s.strip() for s in settings.ALLOWED_UPLOAD_CONTENT_TYPES.split(",") if s.strip()]
    return any([ct == a or (a.endswith("/*") and ct.startswith(a.split("/")[0] + "/")) for a in allowed])

@router.get("/{project_id}/sources")
async def list_sources(project_id: str, db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    project = (await db.execute(sa.select(Project).where(Project.id == project_id, Project.user_id == user.id))).scalar_one_or_none()
    if not project:
        raise HTTPException(404, "Project not found")
    res = await db.execute(sa.select(Source).where(Source.project_id == project.id).order_by(Source.created_at.desc()))
    return res.scalars().all()

@router.post("/{project_id}/sources/url", response_model=TaskOut)
async def add_source_url(project_id: str, body: SourceURLCreate, db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    project = (await db.execute(sa.select(Project).where(Project.id == project_id, Project.user_id == user.id))).scalar_one_or_none()
    if not project: raise HTTPException(404, "Project not found")
    if not _is_valid_http_url(str(body.url)): raise HTTPException(422, "URL must start with http(s) and be valid")
    # Dedup URL
    existing = (await db.execute(sa.select(Source).where(Source.project_id == project.id, Source.source_type == "URL", Source.original_location == str(body.url)))).scalar_one_or_none()
    if existing:
        task = AgentTask(project_id=project.id, source_id=existing.id, task_type="PROCESS_SOURCE", status="PENDING")
        db.add(task); await db.commit(); await db.refresh(task)
        await ao_service.send(project.ao_agent_process_id, "ProcessSource", tags={
            "SourceTX": existing.arweave_tx_id, "SourceType": "URL", "SourceId": str(existing.id), "TaskId": str(task.id)
        })
        return task
    source = Source(project_id=project.id, source_type="URL", original_location=str(body.url), arweave_tx_id=str(body.url), status="UPLOADED")
    db.add(source); await db.commit(); await db.refresh(source)
    task = AgentTask(project_id=project.id, source_id=source.id, task_type="PROCESS_SOURCE", status="PENDING")
    db.add(task); await db.commit(); await db.refresh(task)
    await ao_service.send(project.ao_agent_process_id, "ProcessSource", tags={
        "SourceTX": source.arweave_tx_id, "SourceType": "URL", "SourceId": str(source.id), "TaskId": str(task.id)
    })
    return task

@router.post("/{project_id}/sources/file", response_model=TaskOut)
async def add_source_file(project_id: str, file: UploadFile = File(...), db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    project = (await db.execute(sa.select(Project).where(Project.id == project_id, Project.user_id == user.id))).scalar_one_or_none()
    if not project: raise HTTPException(404, "Project not found")
    data = await file.read()
    if len(data) > settings.MAX_UPLOAD_BYTES: raise HTTPException(413, f"File too large (>{settings.MAX_UPLOAD_BYTES} bytes)")
    if not file.content_type or not _allowed(file.content_type): raise HTTPException(415, f"Unsupported content type: {file.content_type}")
    digest = sha256_hex(data)
    existing = (await db.execute(sa.select(Source).where(Source.project_id == project.id, Source.file_sha256 == digest))).scalar_one_or_none()
    if existing:
        task = AgentTask(project_id=project.id, source_id=existing.id, task_type="PROCESS_SOURCE", status="PENDING")
        db.add(task); await db.commit(); await db.refresh(task)
        await ao_service.send(project.ao_agent_process_id, "ProcessSource", tags={
            "SourceTX": existing.arweave_tx_id, "SourceType": existing.source_type, "SourceId": str(existing.id), "TaskId": str(task.id)
        })
        return task
    tx_id = await upload_bytes_to_gateway(file.filename, data, file.content_type or "application/octet-stream")
    if not tx_id: raise HTTPException(500, "Upload failed")
    source = Source(project_id=project.id, source_type=file.content_type or "BINARY", original_location=file.filename, arweave_tx_id=tx_id, file_sha256=digest, status="UPLOADED")
    db.add(source); await db.commit(); await db.refresh(source)
    task = AgentTask(project_id=project.id, source_id=source.id, task_type="PROCESS_SOURCE", status="PENDING")
    db.add(task); await db.commit(); await db.refresh(task)
    await ao_service.send(project.ao_agent_process_id, "ProcessSource", tags={
        "SourceTX": tx_id, "SourceType": source.source_type, "SourceId": str(source.id), "TaskId": str(task.id)
    })
    return task