from pydantic import BaseModel
from uuid import UUID
from typing import Optional

class ProjectCreate(BaseModel):
    name: str
    logo_url: Optional[str] = None

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    logo_url: Optional[str] = None
    arns_name: Optional[str] = None
    template_key: Optional[str] = None

class ProjectOut(BaseModel):
    id: UUID
    name: str
    logo_url: Optional[str]
    ao_agent_process_id: str
    permaweb_url: Optional[str]
    arns_name: Optional[str]
    template_key: Optional[str]
    class Config:
        from_attributes = True