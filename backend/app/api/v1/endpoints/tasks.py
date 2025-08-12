from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
import sqlalchemy as sa
from app.db.session import get_session
from app.db.models.agent_task import AgentTask
from app.schemas.task import TaskOut
from .projects import current_user

router = APIRouter()

@router.get("/{task_id}", response_model=TaskOut)
async def get_task(task_id: str, db: AsyncSession = Depends(get_session), user=Depends(current_user)):
    task = (await db.execute(sa.select(AgentTask).where(AgentTask.id == task_id))).scalar_one_or_none()
    if not task: raise HTTPException(404, "Task not found")
    return task