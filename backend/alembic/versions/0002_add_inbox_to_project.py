"""add inbox process id to projects

Revision ID: 0002_add_inbox_to_project
Revises: 0001_init
Create Date: 2025-08-12 00:20:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = '0002_add_inbox_to_project'
down_revision = '0001_init'
branch_labels = None
depends_on = None

def upgrade() -> None:
    op.add_column('projects', sa.Column('inbox_process_id', sa.String(length=64), nullable=True, unique=True))

def downgrade() -> None:
    op.drop_column('projects', 'inbox_process_id')