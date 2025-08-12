from pydantic import BaseModel
from uuid import UUID
from typing import Optional

class NewsletterConfig(BaseModel):
    title: str
    subject: str
    logo_url: Optional[str] = None

class NewsletterPreview(BaseModel):
    newsletter_id: UUID
    html_content: str

class NewsletterPublish(BaseModel):
    newsletter_id: UUID