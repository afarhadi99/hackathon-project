"""add scheduler_process_id to projects

Revision ID: 0004_add_scheduler_pid
Revises: 0003_subscribers_sends
Create Date: 2025-08-12 01:05:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = '0004_add_scheduler_pid'
down_revision = '0003_subscribers_sends'
branch_labels = None
depends_on = None

def upgrade() -> None:
    op.add_column('projects', sa.Column('scheduler_process_id', sa.String(length=64), nullable=True, unique=True))

def downgrade() -> None:
    op.drop_column('projects', 'scheduler_process_id')