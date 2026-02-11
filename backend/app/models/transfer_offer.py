from datetime import datetime
from decimal import Decimal
from sqlalchemy import String, Numeric, DateTime, ForeignKey, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class BalanceTransferOffer(Base):
    """
    Represents a balance transfer offer available on an account.

    For example:
    - 0% APR for 18 months with 3% transfer fee
    - 4.99% APR for 12 months with $0 fee
    """
    __tablename__ = "balance_transfer_offers"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    account_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"), nullable=False, index=True)

    # Offer name/description
    name: Mapped[str | None] = mapped_column(String(255), nullable=True)

    # Promotional rate for transferred balances
    promotional_rate: Mapped[Decimal] = mapped_column(Numeric(6, 4), nullable=False)

    # Duration of promotional period in months
    promo_duration_months: Mapped[int] = mapped_column(Integer, nullable=False)

    # Transfer fee as percentage (e.g., 0.03 for 3%)
    transfer_fee_percent: Mapped[Decimal] = mapped_column(
        Numeric(6, 4), nullable=False, default=Decimal("0")
    )

    # Minimum fee amount
    transfer_fee_minimum: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=Decimal("0")
    )

    # Maximum transfer amount (null = no limit or credit limit)
    max_transfer_amount: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)

    # When the offer expires
    offer_expires_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    # Rate after promo period ends
    post_promo_rate: Mapped[Decimal | None] = mapped_column(Numeric(6, 4), nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    # Relationships
    account: Mapped["Account"] = relationship("Account", back_populates="transfer_offers")

    def calculate_transfer_fee(self, amount: Decimal) -> Decimal:
        """Calculate the fee for transferring a given amount."""
        fee = amount * self.transfer_fee_percent
        return max(fee, self.transfer_fee_minimum)

    def calculate_total_cost(self, amount: Decimal) -> Decimal:
        """Calculate total cost including the transfer fee."""
        return amount + self.calculate_transfer_fee(amount)

    def is_offer_expired(self, as_of: datetime | None = None) -> bool:
        """Check if the offer has expired."""
        if self.offer_expires_at is None:
            return False
        check_date = as_of or datetime.utcnow()
        return check_date >= self.offer_expires_at
