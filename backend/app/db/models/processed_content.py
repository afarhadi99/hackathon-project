import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID
import uuid
from app.db.base import Base

class ProcessedContent(Base):
    __tablename__ = "processed_content"
    id = sa.Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    source_id = sa.Column(UUID(as_uuid=True), sa.ForeignKey("sources.id", ondelete="CASCADE"), nullable=False)
    content_type = sa.Column(sa.String(50), nullable=False)  # TRANSCRIPT, SUMMARY, TEXT
    data = sa.Column(sa.Text, nullable=False)
    created_at = sa.Column(sa.DateTime(timezone=True), server_default=sa.func.now())