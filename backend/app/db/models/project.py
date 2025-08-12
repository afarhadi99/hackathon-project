import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID
import uuid
from app.db.base import Base

class Project(Base):
    __tablename__ = "projects"
    id = sa.Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = sa.Column(UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name = sa.Column(sa.String(255), nullable=False)
    logo_url = sa.Column(sa.Text, nullable=True)
    ao_agent_process_id = sa.Column(sa.String(64), unique=True, nullable=False)
    inbox_process_id = sa.Column(sa.String(64), unique=True, nullable=True)
    scheduler_process_id = sa.Column(sa.String(64), unique=True, nullable=True)
    permaweb_url = sa.Column(sa.Text, nullable=True)
    arns_name = sa.Column(sa.String(255), unique=True, nullable=True)
    template_key = sa.Column(sa.String(64), nullable=True, server_default="dark")
    created_at = sa.Column(sa.DateTime(timezone=True), server_default=sa.func.now())