"""Add payment_due_day and starting_balance to accounts

Revision ID: 002
Revises: 001
Create Date: 2026-02-07

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = '002'
down_revision: Union[str, None] = '001'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add payment_due_day column (1-31 for day of month)
    op.add_column(
        'accounts',
        sa.Column('payment_due_day', sa.Integer(), nullable=True)
    )

    # Add starting_balance column (for progress tracking)
    op.add_column(
        'accounts',
        sa.Column('starting_balance', sa.Numeric(12, 2), nullable=True)
    )

    # Populate starting_balance for existing accounts with their current total balance
    # This will be calculated from balance_segments
    op.execute("""
        UPDATE accounts
        SET starting_balance = (
            SELECT COALESCE(SUM(balance), 0)
            FROM balance_segments
            WHERE balance_segments.account_id = accounts.id
        )
    """)


def downgrade() -> None:
    op.drop_column('accounts', 'starting_balance')
    op.drop_column('accounts', 'payment_due_day')
