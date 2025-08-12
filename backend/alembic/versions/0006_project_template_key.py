"""add template_key to projects

Revision ID: 0006_project_template_key
Revises: 0005_dedupe_sources
Create Date: 2025-08-12 01:28:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = '0006_project_template_key'
down_revision = '0005_dedupe_sources'
branch_labels = None
depends_on = None

def upgrade() -> None:
    op.add_column('projects', sa.Column('template_key', sa.String(length=64), nullable=True, server_default='dark'))

def downgrade() -> None:
    op.drop_column('projects', 'template_key')