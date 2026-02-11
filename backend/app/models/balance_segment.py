from datetime import datetime
from decimal import Decimal
from sqlalchemy import String, Numeric, DateTime, ForeignKey, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class BalanceSegment(Base):
    """
    Represents a portion of an account's balance with its own interest rate.

    For example, a credit card might have:
    - $3,000 at 0% promotional rate expiring in 6 months
    - $5,000 at 24.99% regular APR
    """
    __tablename__ = "balance_segments"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    account_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"), nullable=False, index=True)

    # Balance for this segment
    balance: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)

    # Interest rate (APR as decimal, e.g., 0.2299 for 22.99%)
    interest_rate: Mapped[Decimal] = mapped_column(Numeric(6, 4), nullable=False)

    # Description of this segment
    description: Mapped[str | None] = mapped_column(String(255), nullable=True)

    # Promotional rate tracking
    is_promotional: Mapped[bool] = mapped_column(Boolean, default=False)
    promo_expires_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    # Rate to convert to after promo expires (if different from account default)
    post_promo_rate: Mapped[Decimal | None] = mapped_column(Numeric(6, 4), nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    # Relationships
    account: Mapped["Account"] = relationship("Account", back_populates="balance_segments")

    def calculate_monthly_interest(self) -> Decimal:
        """Calculate monthly interest accrual for this segment."""
        # Monthly rate = APR / 12
        monthly_rate = self.interest_rate / Decimal("12")
        return self.balance * monthly_rate

    def is_promo_expired(self, as_of: datetime | None = None) -> bool:
        """Check if promotional rate has expired."""
        if not self.is_promotional or self.promo_expires_at is None:
            return False
        check_date = as_of or datetime.utcnow()
        return check_date >= self.promo_expires_at
