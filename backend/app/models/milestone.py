from datetime import datetime, date
from enum import Enum
from sqlalchemy import String, DateTime, Date, ForeignKey, Boolean, Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class MilestoneType(str, Enum):
    ACCOUNT_PAID_OFF = "account_paid_off"
    HALFWAY_POINT = "halfway_point"
    ALL_DEBT_FREE = "all_debt_free"
    FIRST_ACCOUNT_PAID = "first_account_paid"
    PROMO_EXPIRING = "promo_expiring"
    CUSTOM = "custom"


class Milestone(Base):
    """
    Tracks important milestones in the user's debt payoff journey.
    """
    __tablename__ = "milestones"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)

    # Optional: linked to specific account
    account_id: Mapped[int | None] = mapped_column(ForeignKey("accounts.id"), nullable=True, index=True)

    milestone_type: Mapped[MilestoneType] = mapped_column(SQLEnum(MilestoneType), nullable=False)
    description: Mapped[str | None] = mapped_column(String(500), nullable=True)

    # Target date (when we expect this to happen)
    target_date: Mapped[date | None] = mapped_column(Date, nullable=True)

    # When it was actually achieved
    achieved_date: Mapped[date | None] = mapped_column(Date, nullable=True)

    # Notification tracking
    reminder_sent: Mapped[bool] = mapped_column(Boolean, default=False)
    celebration_sent: Mapped[bool] = mapped_column(Boolean, default=False)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="milestones")
    account: Mapped["Account"] = relationship("Account", back_populates="milestones")
