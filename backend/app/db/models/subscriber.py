import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID
import uuid
from app.db.base import Base

class Subscriber(Base):
    __tablename__ = "subscribers"
    id = sa.Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = sa.Column(UUID(as_uuid=True), sa.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    email = sa.Column(sa.String(320), nullable=False)
    status = sa.Column(sa.String(32), nullable=False, server_default="ACTIVE")
    created_at = sa.Column(sa.DateTime(timezone=True), server_default=sa.func.now())
    __table_args__ = (sa.UniqueConstraint("project_id", "email", name="uq_subscriber_project_email"),)