import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID
import uuid
from app.db.base import Base

class Newsletter(Base):
    __tablename__ = "newsletters"
    id = sa.Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = sa.Column(UUID(as_uuid=True), sa.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    title = sa.Column(sa.String(255), nullable=False)
    subject = sa.Column(sa.String(255), nullable=False)
    body_html = sa.Column(sa.Text, nullable=False)
    arweave_tx_id = sa.Column(sa.String(64), nullable=True)
    published_at = sa.Column(sa.DateTime(timezone=True), nullable=True)