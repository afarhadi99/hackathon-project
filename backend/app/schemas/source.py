from pydantic import BaseModel, HttpUrl
from uuid import UUID
from typing import Optional
from datetime import datetime

class SourceURLCreate(BaseModel):
    url: HttpUrl

class SourceOut(BaseModel):
    id: UUID
    source_type: str
    original_location: str
    arweave_tx_id: str
    status: str
    class Config:
        from_attributes = True

class SourceListItem(BaseModel):
    id: UUID
    source_type: str
    original_location: str
    status: str
    created_at: datetime
    class Config:
        from_attributes = True