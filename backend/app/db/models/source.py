import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID
import uuid
from app.db.base import Base

class Source(Base):
    __tablename__ = "sources"
    id = sa.Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = sa.Column(UUID(as_uuid=True), sa.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    source_type = sa.Column(sa.String(50), nullable=False)
    original_location = sa.Column(sa.Text, nullable=False)
    arweave_tx_id = sa.Column(sa.String(64), nullable=False)
    file_sha256 = sa.Column(sa.String(64), nullable=True)
    status = sa.Column(sa.String(50), nullable=False, server_default="UPLOADED")
    created_at = sa.Column(sa.DateTime(timezone=True), server_default=sa.func.now())
    __table_args__ = (sa.Index("ix_sources_project_created", "project_id", "created_at"),)