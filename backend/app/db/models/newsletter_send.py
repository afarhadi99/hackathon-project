import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID
import uuid
from app.db.base import Base

class NewsletterSend(Base):
    __tablename__ = "newsletter_sends"
    id = sa.Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    newsletter_id = sa.Column(UUID(as_uuid=True), sa.ForeignKey("newsletters.id", ondelete="CASCADE"), nullable=False, index=True)
    subscriber_id = sa.Column(UUID(as_uuid=True), sa.ForeignKey("subscribers.id", ondelete="CASCADE"), nullable=False, index=True)
    status = sa.Column(sa.String(32), nullable=False, server_default="QUEUED")
    error = sa.Column(sa.Text, nullable=True)
    sent_at = sa.Column(sa.DateTime(timezone=True), nullable=True)
    created_at = sa.Column(sa.DateTime(timezone=True), server_default=sa.func.now())