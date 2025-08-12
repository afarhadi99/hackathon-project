from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
import sqlalchemy as sa
from app.db.session import get_session
from app.db.models.user import User
from app.db.models.project import Project
from app.db.models.subscriber import Subscriber
from app.schemas.subscriber import SubscriberCreate, SubscriberOut
from .projects import current_user
from typing import List

router = APIRouter()

@router.get("/{project_id}/subscribers", response_model=List[SubscriberOut])
async def list_subscribers(project_id: str, db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    project = (await db.execute(sa.select(Project).where(Project.id == project_id, Project.user_id == user.id))).scalar_one_or_none()
    if not project:
        raise HTTPException(404, "Project not found")
    res = await db.execute(sa.select(Subscriber).where(Subscriber.project_id == project.id).order_by(Subscriber.created_at.desc()))
    return res.scalars().all()

@router.post("/{project_id}/subscribers", response_model=SubscriberOut)
async def add_subscriber(project_id: str, body: SubscriberCreate, db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    project = (await db.execute(sa.select(Project).where(Project.id == project_id, Project.user_id == user.id))).scalar_one_or_none()
    if not project:
        raise HTTPException(404, "Project not found")
    
    existing = (await db.execute(sa.select(Subscriber).where(Subscriber.project_id == project.id, Subscriber.email == body.email))).scalar_one_or_none()
    if existing:
        return existing

    sub = Subscriber(project_id=project.id, email=body.email)
    db.add(sub)
    await db.commit()
    await db.refresh(sub)
    return sub