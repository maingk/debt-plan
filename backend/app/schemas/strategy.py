from datetime import date
from decimal import Decimal
from pydantic import BaseModel
from app.models.payment import StrategyType, BudgetType


class StrategyRequest(BaseModel):
    strategy_type: StrategyType
    budget_type: BudgetType
    monthly_budget: Decimal
    extra_payment: Decimal | None = None
    hybrid_threshold: Decimal | None = None
    custom_priority: list[int] | None = None  # Account IDs in priority order


class MonthlyBreakdown(BaseModel):
    month_number: int
    month_date: date
    payments: dict[int, Decimal]  # account_id -> payment amount
    balances: dict[int, Decimal]  # account_id -> remaining balance
    interest_paid: dict[int, Decimal]  # account_id -> interest for this month
    total_paid: Decimal
    total_interest: Decimal
    total_remaining: Decimal


class AccountPayoff(BaseModel):
    account_id: int
    account_name: str
    starting_balance: Decimal
    total_paid: Decimal
    total_interest: Decimal
    payoff_month: int
    payoff_date: date


class PayoffProjection(BaseModel):
    strategy_type: StrategyType
    months_to_payoff: int
    payoff_date: date
    total_paid: Decimal
    total_interest: Decimal
    total_principal: Decimal
    account_payoffs: list[AccountPayoff]
    monthly_breakdown: list[MonthlyBreakdown]


class StrategyComparison(BaseModel):
    projections: dict[str, PayoffProjection]  # strategy_type -> projection
    recommended: str
    interest_savings: dict[str, Decimal]  # strategy_type -> savings vs worst


class TransferRecommendation(BaseModel):
    from_account_id: int
    from_account_name: str
    to_account_id: int
    to_account_name: str
    transfer_amount: Decimal
    transfer_fee: Decimal
    promotional_rate: Decimal
    promo_duration_months: int
    interest_saved: Decimal
    net_savings: Decimal
    recommendation: str
