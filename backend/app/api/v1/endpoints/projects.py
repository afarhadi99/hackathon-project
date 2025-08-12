from fastapi import APIRouter, Depends, HTTPException, Header
from sqlalchemy.ext.asyncio import AsyncSession
import sqlalchemy as sa
from app.db.session import get_session
from app.db.models.user import User
from app.db.models.project import Project
from app.schemas.project import ProjectCreate, ProjectUpdate, ProjectOut
from app.services.ao_service import ao_service
from app.services.publish_service import publish_service
from jose import jwt
from app.core.config import settings
from typing import List
import os

router = APIRouter()

async def current_user(authorization: str | None = Header(default=None), db: AsyncSession = Depends(get_session)) -> User:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Missing token")
    t = authorization.split(" ", 1)[1]
    try:
        payload = jwt.decode(t, settings.SECRET_KEY, algorithms=["HS256"])
    except Exception:
        raise HTTPException(401, "Invalid token")
    uid = payload.get("sub")
    if not uid:
        raise HTTPException(401, "Invalid token payload")
    res = await db.execute(sa.select(User).where(User.id == uid))
    user = res.scalar_one_or_none()
    if not user:
        raise HTTPException(404, "User not found")
    return user

@router.get("", response_model=List[ProjectOut])
async def list_projects(db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    res = await db.execute(sa.select(Project).where(Project.user_id == user.id).order_by(Project.created_at.desc()))
    return res.scalars().all()

@router.post("", response_model=ProjectOut)
async def create_project(body: ProjectCreate, db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    bundle = await ao_service.spawn_agent(owner_address=user.arweave_address, project_name=body.name, logo=body.logo_url)
    agent_pid = bundle["agentProcessId"]
    inbox_pid = bundle["inboxProcessId"]
    scheduler_pid = bundle.get("schedulerProcessId")
    project = Project(
        user_id=user.id,
        name=body.name,
        logo_url=body.logo_url,
        ao_agent_process_id=agent_pid,
        inbox_process_id=inbox_pid,
        scheduler_process_id=scheduler_pid,
    )
    db.add(project)
    await db.commit()
    await db.refresh(project)

    apus_id = settings.AO_APUS_PROCESS_ID
    randao_id = settings.AO_RANDAO_PROCESS_ID
    orbit_id = os.getenv("AO_ORBIT_PROCESS_ID", "")

    if not apus_id or "APUS_MAIN_PROCESS_ID" in apus_id:
        raise HTTPException(500, "AO_APUS_PROCESS_ID is not configured")
    if not randao_id or "RANDAO_PROCESS_ID" in randao_id:
        raise HTTPException(500, "AO_RANDAO_PROCESS_ID is not configured")
    if not orbit_id or "ORBIT_PROCESS_ID" in orbit_id:
        raise HTTPException(500, "AO_ORBIT_PROCESS_ID is not configured")

    await ao_service.send(agent_pid, "Init", tags={
        "Name": body.name,
        "Logo": body.logo_url or "",
        "Apus": apus_id,
        "Randao": randao_id,
        "Orbit": orbit_id,
        "Inbox": inbox_pid
    })
    await ao_service.register_inbox(str(project.id), inbox_pid)

    if scheduler_pid:
        await ao_service.register_scheduler(str(project.id), scheduler_pid, agent_pid)
        await ao_service.send(scheduler_pid, "InitScheduler", tags={"Agent": agent_pid})

    return project

@router.get("/{project_id}", response_model=ProjectOut)
async def get_project(project_id: str, db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    res = await db.execute(sa.select(Project).where(Project.id == project_id, Project.user_id == user.id))
    proj = res.scalar_one_or_none()
    if not proj:
        raise HTTPException(404, "Project not found")
    return proj

@router.patch("/{project_id}", response_model=ProjectOut)
async def update_project(project_id: str, body: ProjectUpdate, db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    res = await db.execute(sa.select(Project).where(Project.id == project_id, Project.user_id == user.id))
    proj = res.scalar_one_or_none()
    if not proj:
        raise HTTPException(404, "Project not found")
    if body.name is not None: proj.name = body.name
    if body.logo_url is not None: proj.logo_url = body.logo_url
    if body.arns_name is not None: proj.arns_name = body.arns_name
    if body.template_key is not None: proj.template_key = body.template_key
    await db.commit()
    await db.refresh(proj)
    return proj

@router.delete("/{project_id}")
async def delete_project(project_id: str, db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    res = await db.execute(sa.select(Project).where(Project.id == project_id, Project.user_id == user.id))
    proj = res.scalar_one_or_none()
    if not proj:
        raise HTTPException(404, "Project not found")
    await db.delete(proj)
    await db.commit()
    return {"ok": True}

@router.post("/{project_id}/schedule/run-now")
async def run_schedule_now(project_id: str, db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    res = await db.execute(sa.select(Project).where(Project.id == project_id, Project.user_id == user.id))
    proj = res.scalar_one_or_none()
    if not proj:
        raise HTTPException(404, "Project not found")
    if not proj.scheduler_process_id:
        raise HTTPException(400, "Scheduler not configured")
    await ao_service.send(proj.scheduler_process_id, "Tick", tags={})
    return {"ok": True}

@router.post("/{project_id}/update-arns")
async def update_arns(project_id: str, db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    res = await db.execute(sa.select(Project).where(Project.id == project_id, Project.user_id == user.id))
    proj = res.scalar_one_or_none()
    if not proj:
        raise HTTPException(404, "Project not found")
    if not proj.arns_name:
        raise HTTPException(400, "ARNS name not set on project")
    if not proj.permaweb_url or not proj.permaweb_url.startswith("https://arweave.net/"):
        raise HTTPException(400, "No published site to point ARNS at")
    manifest_id = proj.permaweb_url.rsplit("/", 1)[-1]
    ok = await publish_service.update_arns(proj.arns_name, manifest_id)
    return {"ok": ok}