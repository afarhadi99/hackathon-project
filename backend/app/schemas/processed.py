from pydantic import BaseModel
from uuid import UUID
from datetime import datetime

class ProcessedContentOut(BaseModel):
    id: UUID
    source_id: UUID
    content_type: str
    data: str
    created_at: datetime

    class Config:
        from_attributes = True