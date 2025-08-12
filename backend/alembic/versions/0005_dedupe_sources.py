"""dedupe: add file_sha256 column and URL unique index by project

Revision ID: 0005_dedupe_sources
Revises: 0004_add_scheduler_pid
Create Date: 2025-08-12 01:20:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = '0005_dedupe_sources'
down_revision = '0004_add_scheduler_pid'
branch_labels = None
depends_on = None

def upgrade() -> None:
    op.add_column('sources', sa.Column('file_sha256', sa.String(length=64), nullable=True))
    op.execute("""
        CREATE UNIQUE INDEX IF NOT EXISTS uq_sources_project_url
        ON sources (project_id, original_location)
        WHERE source_type = 'URL'
    """)
    op.execute("""
        CREATE UNIQUE INDEX IF NOT EXISTS uq_sources_project_filehash
        ON sources (project_id, file_sha256)
        WHERE file_sha256 IS NOT NULL
    """)

def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS uq_sources_project_filehash")
    op.execute("DROP INDEX IF EXISTS uq_sources_project_url")
    op.drop_column('sources', 'file_sha256')