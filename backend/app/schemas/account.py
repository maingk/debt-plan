from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel
from app.models.account import AccountType


class BalanceSegmentCreate(BaseModel):
    balance: Decimal
    interest_rate: Decimal
    description: str | None = None
    is_promotional: bool = False
    promo_expires_at: datetime | None = None
    post_promo_rate: Decimal | None = None


class BalanceSegmentResponse(BaseModel):
    id: int
    balance: Decimal
    interest_rate: Decimal
    description: str | None
    is_promotional: bool
    promo_expires_at: datetime | None
    post_promo_rate: Decimal | None

    class Config:
        from_attributes = True


class BalanceTransferOfferCreate(BaseModel):
    name: str | None = None
    promotional_rate: Decimal
    promo_duration_months: int
    transfer_fee_percent: Decimal = Decimal("0")
    transfer_fee_minimum: Decimal = Decimal("0")
    max_transfer_amount: Decimal | None = None
    offer_expires_at: datetime | None = None
    post_promo_rate: Decimal | None = None


class BalanceTransferOfferResponse(BaseModel):
    id: int
    name: str | None
    promotional_rate: Decimal
    promo_duration_months: int
    transfer_fee_percent: Decimal
    transfer_fee_minimum: Decimal
    max_transfer_amount: Decimal | None
    offer_expires_at: datetime | None
    post_promo_rate: Decimal | None

    class Config:
        from_attributes = True


class AccountCreate(BaseModel):
    name: str
    account_type: AccountType
    credit_limit: Decimal | None = None
    minimum_payment: Decimal | None = None
    fixed_payment: Decimal | None = None
    minimum_payment_rules: dict | None = None
    priority: int | None = None
    payment_due_day: int | None = None
    balance_segments: list[BalanceSegmentCreate] = []
    transfer_offers: list[BalanceTransferOfferCreate] = []


class AccountUpdate(BaseModel):
    name: str | None = None
    credit_limit: Decimal | None = None
    minimum_payment: Decimal | None = None
    fixed_payment: Decimal | None = None
    minimum_payment_rules: dict | None = None
    priority: int | None = None
    payment_due_day: int | None = None


class AccountResponse(BaseModel):
    id: int
    name: str
    account_type: AccountType
    credit_limit: Decimal | None
    minimum_payment: Decimal | None
    fixed_payment: Decimal | None
    minimum_payment_rules: dict | None
    priority: int | None
    payment_due_day: int | None
    starting_balance: Decimal | None
    total_balance: Decimal
    effective_rate: Decimal
    calculated_minimum: Decimal
    balance_segments: list[BalanceSegmentResponse]
    transfer_offers: list[BalanceTransferOfferResponse]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class AccountSummary(BaseModel):
    id: int
    name: str
    account_type: AccountType
    total_balance: Decimal
    effective_rate: Decimal

    class Config:
        from_attributes = True


# Upload preview schemas
class UploadAccountPreview(BaseModel):
    """Preview of an account from uploaded file."""
    name: str
    account_type: AccountType
    total_balance: Decimal
    segment_count: int
    has_transfer_offers: bool
    is_duplicate: bool
    existing_account_id: int | None = None
    existing_balance: Decimal | None = None


class UploadPreviewResponse(BaseModel):
    """Response from upload preview endpoint."""
    upload_id: str  # Temporary ID to reference this upload
    accounts: list[UploadAccountPreview]
    new_count: int
    duplicate_count: int


class ConflictResolution(BaseModel):
    """How to handle a duplicate account."""
    account_name: str
    action: str  # "skip", "update", "create_new"


class UploadConfirmRequest(BaseModel):
    """Request to confirm upload with conflict resolutions."""
    upload_id: str
    resolutions: list[ConflictResolution]
