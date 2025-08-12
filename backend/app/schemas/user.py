from pydantic import BaseModel
from uuid import UUID

class UserOut(BaseModel):
    id: UUID
    arweave_address: str
    class Config:
        from_attributes = True