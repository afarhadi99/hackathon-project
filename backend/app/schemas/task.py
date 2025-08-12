from pydantic import BaseModel
from uuid import UUID

class TaskOut(BaseModel):
    id: UUID
    status: str
    class Config:
        from_attributes = True