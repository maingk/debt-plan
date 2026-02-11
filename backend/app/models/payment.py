from datetime import datetime, date
from decimal import Decimal
from enum import Enum
from sqlalchemy import String, Numeric, DateTime, Date, ForeignKey, Boolean, Integer, Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class StrategyType(str, Enum):
    SNOWBALL = "snowball"
    AVALANCHE = "avalanche"
    AVALANCHE_TRANSFER = "avalanche_transfer"
    HYBRID = "hybrid"
    CUSTOM = "custom"


class BudgetType(str, Enum):
    FIXED_TOTAL = "fixed_total"
    MINIMUMS_PLUS_EXTRA = "minimums_plus_extra"


class PaymentPlan(Base):
    """
    A generated payment plan using a specific strategy.
    """
    __tablename__ = "payment_plans"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)

    name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    strategy_type: Mapped[StrategyType] = mapped_column(SQLEnum(StrategyType), nullable=False)
    budget_type: Mapped[BudgetType] = mapped_column(SQLEnum(BudgetType), nullable=False)

    # Monthly budget amount
    monthly_budget: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)

    # Extra amount above minimums (for MINIMUMS_PLUS_EXTRA budget type)
    extra_payment: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)

    # For hybrid strategy: threshold for "small" debts
    hybrid_threshold: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)

    # Summary stats
    total_interest_paid: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    months_to_payoff: Mapped[int | None] = mapped_column(Integer, nullable=True)
    payoff_date: Mapped[date | None] = mapped_column(Date, nullable=True)

    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="payment_plans")
    scheduled_payments: Mapped[list["ScheduledPayment"]] = relationship(
        "ScheduledPayment", back_populates="plan", cascade="all, delete-orphan"
    )


class ScheduledPayment(Base):
    """
    A scheduled payment in a payment plan - represents one month's payment to one account.
    """
    __tablename__ = "scheduled_payments"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    plan_id: Mapped[int] = mapped_column(ForeignKey("payment_plans.id"), nullable=False, index=True)
    account_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"), nullable=False, index=True)

    # Which month (1 = first month, 2 = second month, etc.)
    month_number: Mapped[int] = mapped_column(Integer, nullable=False)

    # Payment details
    payment_amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    principal_paid: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    interest_paid: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)

    # Balance after this payment
    remaining_balance: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    # Relationships
    plan: Mapped["PaymentPlan"] = relationship("PaymentPlan", back_populates="scheduled_payments")
    account: Mapped["Account"] = relationship("Account", back_populates="scheduled_payments")


class ActualPayment(Base):
    """
    Records an actual payment made by the user (for tracking progress).
    """
    __tablename__ = "actual_payments"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    account_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"), nullable=False, index=True)

    payment_date: Mapped[date] = mapped_column(Date, nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)

    # Optional: breakdown if known
    principal_paid: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    interest_paid: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)

    # Updated balance after payment (if known)
    new_balance: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)

    notes: Mapped[str | None] = mapped_column(String(500), nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    # Relationships
    account: Mapped["Account"] = relationship("Account", back_populates="actual_payments")
