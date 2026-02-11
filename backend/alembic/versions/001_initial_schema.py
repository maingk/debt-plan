"""Initial schema

Revision ID: 001
Revises:
Create Date: 2025-01-20

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = '001'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Users table
    op.create_table(
        'users',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('email', sa.String(255), nullable=False),
        sa.Column('password_hash', sa.String(255), nullable=False),
        sa.Column('email_verified', sa.Boolean(), default=False),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_users_email', 'users', ['email'], unique=True)
    op.create_index('ix_users_id', 'users', ['id'])

    # Accounts table
    op.create_table(
        'accounts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('account_type', sa.Enum('credit_card', 'personal_loan', name='accounttype'), nullable=False),
        sa.Column('credit_limit', sa.Numeric(12, 2), nullable=True),
        sa.Column('minimum_payment', sa.Numeric(12, 2), nullable=True),
        sa.Column('fixed_payment', sa.Numeric(12, 2), nullable=True),
        sa.Column('minimum_payment_rules', sa.JSON(), nullable=True),
        sa.Column('priority', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_accounts_id', 'accounts', ['id'])
    op.create_index('ix_accounts_user_id', 'accounts', ['user_id'])

    # Balance segments table
    op.create_table(
        'balance_segments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('account_id', sa.Integer(), nullable=False),
        sa.Column('balance', sa.Numeric(12, 2), nullable=False),
        sa.Column('interest_rate', sa.Numeric(6, 4), nullable=False),
        sa.Column('description', sa.String(255), nullable=True),
        sa.Column('is_promotional', sa.Boolean(), default=False),
        sa.Column('promo_expires_at', sa.DateTime(), nullable=True),
        sa.Column('post_promo_rate', sa.Numeric(6, 4), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['account_id'], ['accounts.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_balance_segments_id', 'balance_segments', ['id'])
    op.create_index('ix_balance_segments_account_id', 'balance_segments', ['account_id'])

    # Balance transfer offers table
    op.create_table(
        'balance_transfer_offers',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('account_id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(255), nullable=True),
        sa.Column('promotional_rate', sa.Numeric(6, 4), nullable=False),
        sa.Column('promo_duration_months', sa.Integer(), nullable=False),
        sa.Column('transfer_fee_percent', sa.Numeric(6, 4), nullable=False, default=0),
        sa.Column('transfer_fee_minimum', sa.Numeric(12, 2), nullable=False, default=0),
        sa.Column('max_transfer_amount', sa.Numeric(12, 2), nullable=True),
        sa.Column('offer_expires_at', sa.DateTime(), nullable=True),
        sa.Column('post_promo_rate', sa.Numeric(6, 4), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['account_id'], ['accounts.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_balance_transfer_offers_id', 'balance_transfer_offers', ['id'])
    op.create_index('ix_balance_transfer_offers_account_id', 'balance_transfer_offers', ['account_id'])

    # Payment plans table
    op.create_table(
        'payment_plans',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(255), nullable=True),
        sa.Column('strategy_type', sa.Enum('snowball', 'avalanche', 'avalanche_transfer', 'hybrid', 'custom', name='strategytype'), nullable=False),
        sa.Column('budget_type', sa.Enum('fixed_total', 'minimums_plus_extra', name='budgettype'), nullable=False),
        sa.Column('monthly_budget', sa.Numeric(12, 2), nullable=False),
        sa.Column('extra_payment', sa.Numeric(12, 2), nullable=True),
        sa.Column('hybrid_threshold', sa.Numeric(12, 2), nullable=True),
        sa.Column('total_interest_paid', sa.Numeric(12, 2), nullable=True),
        sa.Column('months_to_payoff', sa.Integer(), nullable=True),
        sa.Column('payoff_date', sa.Date(), nullable=True),
        sa.Column('is_active', sa.Boolean(), default=True),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_payment_plans_id', 'payment_plans', ['id'])
    op.create_index('ix_payment_plans_user_id', 'payment_plans', ['user_id'])

    # Scheduled payments table
    op.create_table(
        'scheduled_payments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('plan_id', sa.Integer(), nullable=False),
        sa.Column('account_id', sa.Integer(), nullable=False),
        sa.Column('month_number', sa.Integer(), nullable=False),
        sa.Column('payment_amount', sa.Numeric(12, 2), nullable=False),
        sa.Column('principal_paid', sa.Numeric(12, 2), nullable=False),
        sa.Column('interest_paid', sa.Numeric(12, 2), nullable=False),
        sa.Column('remaining_balance', sa.Numeric(12, 2), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['plan_id'], ['payment_plans.id']),
        sa.ForeignKeyConstraint(['account_id'], ['accounts.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_scheduled_payments_id', 'scheduled_payments', ['id'])
    op.create_index('ix_scheduled_payments_plan_id', 'scheduled_payments', ['plan_id'])
    op.create_index('ix_scheduled_payments_account_id', 'scheduled_payments', ['account_id'])

    # Actual payments table
    op.create_table(
        'actual_payments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('account_id', sa.Integer(), nullable=False),
        sa.Column('payment_date', sa.Date(), nullable=False),
        sa.Column('amount', sa.Numeric(12, 2), nullable=False),
        sa.Column('principal_paid', sa.Numeric(12, 2), nullable=True),
        sa.Column('interest_paid', sa.Numeric(12, 2), nullable=True),
        sa.Column('new_balance', sa.Numeric(12, 2), nullable=True),
        sa.Column('notes', sa.String(500), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['account_id'], ['accounts.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_actual_payments_id', 'actual_payments', ['id'])
    op.create_index('ix_actual_payments_account_id', 'actual_payments', ['account_id'])

    # Milestones table
    op.create_table(
        'milestones',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('account_id', sa.Integer(), nullable=True),
        sa.Column('milestone_type', sa.Enum('account_paid_off', 'halfway_point', 'all_debt_free', 'first_account_paid', 'promo_expiring', 'custom', name='milestonetype'), nullable=False),
        sa.Column('description', sa.String(500), nullable=True),
        sa.Column('target_date', sa.Date(), nullable=True),
        sa.Column('achieved_date', sa.Date(), nullable=True),
        sa.Column('reminder_sent', sa.Boolean(), default=False),
        sa.Column('celebration_sent', sa.Boolean(), default=False),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.ForeignKeyConstraint(['account_id'], ['accounts.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_milestones_id', 'milestones', ['id'])
    op.create_index('ix_milestones_user_id', 'milestones', ['user_id'])
    op.create_index('ix_milestones_account_id', 'milestones', ['account_id'])


def downgrade() -> None:
    op.drop_table('milestones')
    op.drop_table('actual_payments')
    op.drop_table('scheduled_payments')
    op.drop_table('payment_plans')
    op.drop_table('balance_transfer_offers')
    op.drop_table('balance_segments')
    op.drop_table('accounts')
    op.drop_table('users')

    # Drop enums
    op.execute('DROP TYPE IF EXISTS milestonetype')
    op.execute('DROP TYPE IF EXISTS budgettype')
    op.execute('DROP TYPE IF EXISTS strategytype')
    op.execute('DROP TYPE IF EXISTS accounttype')
