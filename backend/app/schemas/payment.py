from datetime import datetime, date
from decimal import Decimal
from pydantic import BaseModel
from app.models.payment import StrategyType, BudgetType


class PaymentPlanCreate(BaseModel):
    name: str | None = None
    strategy_type: StrategyType
    budget_type: BudgetType
    monthly_budget: Decimal
    extra_payment: Decimal | None = None
    hybrid_threshold: Decimal | None = None


class ScheduledPaymentResponse(BaseModel):
    id: int
    account_id: int
    account_name: str
    month_number: int
    payment_amount: Decimal
    principal_paid: Decimal
    interest_paid: Decimal
    remaining_balance: Decimal

    class Config:
        from_attributes = True


class PaymentPlanResponse(BaseModel):
    id: int
    name: str | None
    strategy_type: StrategyType
    budget_type: BudgetType
    monthly_budget: Decimal
    extra_payment: Decimal | None
    hybrid_threshold: Decimal | None
    total_interest_paid: Decimal | None
    months_to_payoff: int | None
    payoff_date: date | None
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class PaymentPlanDetail(PaymentPlanResponse):
    scheduled_payments: list[ScheduledPaymentResponse]


class ActualPaymentCreate(BaseModel):
    account_id: int
    payment_date: date
    amount: Decimal
    principal_paid: Decimal | None = None
    interest_paid: Decimal | None = None
    new_balance: Decimal | None = None
    notes: str | None = None


class ActualPaymentResponse(BaseModel):
    id: int
    account_id: int
    account_name: str
    payment_date: date
    amount: Decimal
    principal_paid: Decimal | None
    interest_paid: Decimal | None
    new_balance: Decimal | None
    notes: str | None
    created_at: datetime

    class Config:
        from_attributes = True


class UpcomingPayment(BaseModel):
    """An upcoming payment due."""
    account_id: int
    account_name: str
    total_balance: Decimal
    minimum_payment: Decimal
    payment_due_day: int
    days_until_due: int
    urgency: str  # 'overdue', 'urgent', 'soon', 'normal'


class RecentPaymentSummary(BaseModel):
    """Summary of a recent payment."""
    id: int
    account_id: int
    account_name: str
    payment_date: date
    amount: Decimal


class PaymentStatsResponse(BaseModel):
    """Payment statistics for the dashboard."""
    total_paid_all_time: Decimal
    total_paid_this_month: Decimal
    starting_debt: Decimal
    current_debt: Decimal
    total_paid_down: Decimal
    percent_paid_off: Decimal
    recent_payments: list[RecentPaymentSummary]
    upcoming_payments: list[UpcomingPayment]
