import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID
import uuid
from app.db.base import Base

class AgentTask(Base):
    __tablename__ = "agent_tasks"
    id = sa.Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = sa.Column(UUID(as_uuid=True), sa.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    source_id = sa.Column(UUID(as_uuid=True), sa.ForeignKey("sources.id", ondelete="SET NULL"), nullable=True)
    task_type = sa.Column(sa.String(50), nullable=False)  # PROCESS_SOURCE, GENERATE_NEWSLETTER, PUBLISH
    status = sa.Column(sa.String(50), nullable=False, server_default="PENDING")
    created_at = sa.Column(sa.DateTime(timezone=True), server_default=sa.func.now())
    updated_at = sa.Column(sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now())