"""subscribers and newsletter_sends

Revision ID: 0003_subscribers_sends
Revises: 0002_add_inbox_to_project
Create Date: 2025-08-12 00:40:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = '0003_subscribers_sends'
down_revision = '0002_add_inbox_to_project'
branch_labels = None
depends_on = None

def upgrade() -> None:
    op.create_table(
        'subscribers',
        sa.Column('id', sa.dialects.postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column('project_id', sa.dialects.postgresql.UUID(as_uuid=True), sa.ForeignKey('projects.id', ondelete='CASCADE'), nullable=False),
        sa.Column('email', sa.String(length=320), nullable=False),
        sa.Column('status', sa.String(length=32), nullable=False, server_default='ACTIVE'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_subscribers_project_id", "subscribers", ["project_id"])
    op.create_unique_constraint("uq_subscriber_project_email", "subscribers", ["project_id", "email"])

    op.create_table(
        'newsletter_sends',
        sa.Column('id', sa.dialects.postgresql.UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column('newsletter_id', sa.dialects.postgresql.UUID(as_uuid=True), sa.ForeignKey('newsletters.id', ondelete='CASCADE'), nullable=False),
        sa.Column('subscriber_id', sa.dialects.postgresql.UUID(as_uuid=True), sa.ForeignKey('subscribers.id', ondelete='CASCADE'), nullable=False),
        sa.Column('status', sa.String(length=32), nullable=False, server_default='QUEUED'),
        sa.Column('error', sa.Text),
        sa.Column('sent_at', sa.DateTime(timezone=True)),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_newsletter_sends_newsletter_id", "newsletter_sends", ["newsletter_id"])
    op.create_index("ix_newsletter_sends_subscriber_id", "newsletter_sends", ["subscriber_id"])

def downgrade() -> None:
    op.drop_index("ix_newsletter_sends_subscriber_id", table_name="newsletter_sends")
    op.drop_index("ix_newsletter_sends_newsletter_id", table_name="newsletter_sends")
    op.drop_table("newsletter_sends")
    op.drop_constraint("uq_subscriber_project_email", "subscribers", type_="unique")
    op.drop_index("ix_subscribers_project_id", table_name="subscribers")
    op.drop_table("subscribers")