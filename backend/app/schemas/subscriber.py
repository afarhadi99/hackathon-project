from pydantic import BaseModel, EmailStr
from typing import List
from uuid import UUID
from datetime import datetime

class SubscriberCreate(BaseModel):
    email: EmailStr

class SubscriberOut(BaseModel):
    id: UUID
    email: EmailStr
    status: str
    created_at: datetime

    class Config:
        from_attributes = True