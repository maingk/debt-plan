from datetime import datetime
from decimal import Decimal
from enum import Enum
from sqlalchemy import String, Numeric, DateTime, ForeignKey, JSON, Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class AccountType(str, Enum):
    CREDIT_CARD = "credit_card"
    PERSONAL_LOAN = "personal_loan"


class Account(Base):
    __tablename__ = "accounts"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    account_type: Mapped[AccountType] = mapped_column(
        SQLEnum(AccountType, values_callable=lambda x: [e.value for e in x]),
        nullable=False
    )

    # Credit limit (for credit cards)
    credit_limit: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)

    # Minimum payment - if provided by user
    minimum_payment: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)

    # For loans with fixed payments
    fixed_payment: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)

    # Rules for calculating minimum payment (for credit cards)
    # e.g., {"percentage": 0.02, "floor": 25.00}
    minimum_payment_rules: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    # Custom priority for user-defined ordering (lower = higher priority)
    priority: Mapped[int | None] = mapped_column(nullable=True)

    # Day of month when payment is due (1-31)
    payment_due_day: Mapped[int | None] = mapped_column(nullable=True)

    # Starting balance when account was first added (for progress tracking)
    starting_balance: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="accounts")
    balance_segments: Mapped[list["BalanceSegment"]] = relationship(
        "BalanceSegment", back_populates="account", cascade="all, delete-orphan"
    )
    transfer_offers: Mapped[list["BalanceTransferOffer"]] = relationship(
        "BalanceTransferOffer", back_populates="account", cascade="all, delete-orphan"
    )
    scheduled_payments: Mapped[list["ScheduledPayment"]] = relationship(
        "ScheduledPayment", back_populates="account", cascade="all, delete-orphan"
    )
    actual_payments: Mapped[list["ActualPayment"]] = relationship(
        "ActualPayment", back_populates="account", cascade="all, delete-orphan"
    )
    milestones: Mapped[list["Milestone"]] = relationship(
        "Milestone", back_populates="account", cascade="all, delete-orphan"
    )

    @property
    def total_balance(self) -> Decimal:
        """Calculate total balance across all segments."""
        return sum(seg.balance for seg in self.balance_segments)

    @property
    def effective_rate(self) -> Decimal:
        """Calculate weighted average interest rate."""
        total = self.total_balance
        if total == 0:
            return Decimal("0")
        weighted_sum = sum(seg.balance * seg.interest_rate for seg in self.balance_segments)
        return weighted_sum / total

    def calculate_minimum_payment(self) -> Decimal:
        """Calculate minimum payment based on rules or user-provided value."""
        if self.minimum_payment is not None:
            return self.minimum_payment

        if self.fixed_payment is not None:
            return self.fixed_payment

        total = self.total_balance
        if total <= 0:
            return Decimal("0")

        rules = self.minimum_payment_rules or {"percentage": Decimal("0.02"), "floor": Decimal("25.00")}
        percentage = Decimal(str(rules.get("percentage", "0.02")))
        floor = Decimal(str(rules.get("floor", "25.00")))

        calculated = total * percentage
        minimum = max(calculated, floor)

        # If balance is less than floor, minimum is the full balance
        return min(minimum, total)
