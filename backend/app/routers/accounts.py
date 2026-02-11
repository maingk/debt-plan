import json
import uuid
from datetime import datetime, date
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
import redis.asyncio as redis
import pandas as pd

from app.database import get_db
from app.config import get_settings
from app.models.user import User
from app.models.account import Account
from app.models.balance_segment import BalanceSegment
from app.models.transfer_offer import BalanceTransferOffer
from app.schemas.account import (
    AccountCreate,
    AccountUpdate,
    AccountResponse,
    BalanceSegmentCreate,
    BalanceSegmentResponse,
    BalanceTransferOfferCreate,
    BalanceTransferOfferResponse,
    UploadAccountPreview,
    UploadPreviewResponse,
    UploadConfirmRequest,
    ConflictResolution,
)
from app.services.auth_service import get_current_user
from app.services.excel_parser import parse_excel_file

router = APIRouter()
settings = get_settings()


class CustomJSONEncoder(json.JSONEncoder):
    """JSON encoder that handles Decimal, datetime, and pandas Timestamp types."""
    def default(self, obj):
        if isinstance(obj, Decimal):
            return str(obj)
        if isinstance(obj, (datetime, date)):
            return obj.isoformat()
        if isinstance(obj, pd.Timestamp):
            return obj.isoformat()
        if pd.isna(obj):
            return None
        return super().default(obj)


def decimal_decoder(dct):
    """Convert string decimals back to Decimal and date strings back to datetime."""
    # Convert decimals
    for key in ['balance', 'interest_rate', 'post_promo_rate', 'credit_limit',
                'minimum_payment', 'fixed_payment', 'promotional_rate',
                'transfer_fee_percent', 'transfer_fee_minimum', 'max_transfer_amount']:
        if key in dct and dct[key] is not None:
            dct[key] = Decimal(dct[key])

    # Convert date strings back to datetime
    for key in ['promo_expires_at', 'offer_expires_at']:
        if key in dct and dct[key] is not None:
            try:
                dct[key] = datetime.fromisoformat(dct[key])
            except (ValueError, TypeError):
                pass

    return dct


async def get_redis():
    """Get Redis connection."""
    return redis.from_url(settings.redis_url, decode_responses=True)


async def get_account_with_relations(db: AsyncSession, account_id: int, user_id: int) -> Account:
    """Get account with all related data, ensuring ownership."""
    result = await db.execute(
        select(Account)
        .where(Account.id == account_id, Account.user_id == user_id)
        .options(
            selectinload(Account.balance_segments),
            selectinload(Account.transfer_offers),
        )
    )
    account = result.scalar_one_or_none()
    if not account:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Account not found",
        )
    return account


def account_to_response(account: Account) -> AccountResponse:
    """Convert Account model to response schema."""
    return AccountResponse(
        id=account.id,
        name=account.name,
        account_type=account.account_type,
        credit_limit=account.credit_limit,
        minimum_payment=account.minimum_payment,
        fixed_payment=account.fixed_payment,
        minimum_payment_rules=account.minimum_payment_rules,
        priority=account.priority,
        payment_due_day=account.payment_due_day,
        starting_balance=account.starting_balance,
        total_balance=account.total_balance,
        effective_rate=account.effective_rate,
        calculated_minimum=account.calculate_minimum_payment(),
        balance_segments=[
            BalanceSegmentResponse.model_validate(seg) for seg in account.balance_segments
        ],
        transfer_offers=[
            BalanceTransferOfferResponse.model_validate(offer) for offer in account.transfer_offers
        ],
        created_at=account.created_at,
        updated_at=account.updated_at,
    )


@router.get("/", response_model=list[AccountResponse])
async def list_accounts(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all accounts for the current user."""
    result = await db.execute(
        select(Account)
        .where(Account.user_id == current_user.id)
        .options(
            selectinload(Account.balance_segments),
            selectinload(Account.transfer_offers),
        )
        .order_by(Account.name)
    )
    accounts = result.scalars().all()
    return [account_to_response(acc) for acc in accounts]


@router.post("/", response_model=AccountResponse, status_code=status.HTTP_201_CREATED)
async def create_account(
    account_data: AccountCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new account."""
    # Calculate starting balance from segments
    starting_balance = sum(
        seg.balance for seg in account_data.balance_segments
    ) if account_data.balance_segments else Decimal("0")

    account = Account(
        user_id=current_user.id,
        name=account_data.name,
        account_type=account_data.account_type,
        credit_limit=account_data.credit_limit,
        minimum_payment=account_data.minimum_payment,
        fixed_payment=account_data.fixed_payment,
        minimum_payment_rules=account_data.minimum_payment_rules,
        priority=account_data.priority,
        payment_due_day=account_data.payment_due_day,
        starting_balance=starting_balance,
    )
    db.add(account)
    await db.flush()

    # Add balance segments
    for seg_data in account_data.balance_segments:
        segment = BalanceSegment(
            account_id=account.id,
            balance=seg_data.balance,
            interest_rate=seg_data.interest_rate,
            description=seg_data.description,
            is_promotional=seg_data.is_promotional,
            promo_expires_at=seg_data.promo_expires_at,
            post_promo_rate=seg_data.post_promo_rate,
        )
        db.add(segment)

    # Add transfer offers
    for offer_data in account_data.transfer_offers:
        offer = BalanceTransferOffer(
            account_id=account.id,
            name=offer_data.name,
            promotional_rate=offer_data.promotional_rate,
            promo_duration_months=offer_data.promo_duration_months,
            transfer_fee_percent=offer_data.transfer_fee_percent,
            transfer_fee_minimum=offer_data.transfer_fee_minimum,
            max_transfer_amount=offer_data.max_transfer_amount,
            offer_expires_at=offer_data.offer_expires_at,
            post_promo_rate=offer_data.post_promo_rate,
        )
        db.add(offer)

    await db.flush()

    # Reload with relations
    account = await get_account_with_relations(db, account.id, current_user.id)
    return account_to_response(account)


@router.get("/{account_id}", response_model=AccountResponse)
async def get_account(
    account_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a specific account."""
    account = await get_account_with_relations(db, account_id, current_user.id)
    return account_to_response(account)


@router.patch("/{account_id}", response_model=AccountResponse)
async def update_account(
    account_id: int,
    account_data: AccountUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update an account."""
    account = await get_account_with_relations(db, account_id, current_user.id)

    update_data = account_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(account, field, value)

    await db.flush()
    await db.refresh(account)
    return account_to_response(account)


@router.delete("/{account_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_account(
    account_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete an account."""
    account = await get_account_with_relations(db, account_id, current_user.id)
    await db.delete(account)


@router.post("/{account_id}/segments", response_model=BalanceSegmentResponse, status_code=status.HTTP_201_CREATED)
async def add_balance_segment(
    account_id: int,
    segment_data: BalanceSegmentCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Add a balance segment to an account."""
    account = await get_account_with_relations(db, account_id, current_user.id)

    segment = BalanceSegment(
        account_id=account.id,
        balance=segment_data.balance,
        interest_rate=segment_data.interest_rate,
        description=segment_data.description,
        is_promotional=segment_data.is_promotional,
        promo_expires_at=segment_data.promo_expires_at,
        post_promo_rate=segment_data.post_promo_rate,
    )
    db.add(segment)
    await db.flush()
    await db.refresh(segment)
    return segment


@router.delete("/{account_id}/segments/{segment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_balance_segment(
    account_id: int,
    segment_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a balance segment."""
    account = await get_account_with_relations(db, account_id, current_user.id)

    result = await db.execute(
        select(BalanceSegment).where(
            BalanceSegment.id == segment_id,
            BalanceSegment.account_id == account.id,
        )
    )
    segment = result.scalar_one_or_none()
    if not segment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Balance segment not found",
        )
    await db.delete(segment)


@router.post("/upload", response_model=list[AccountResponse], status_code=status.HTTP_201_CREATED)
async def upload_excel(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Upload an Excel file to import accounts (simple mode - no duplicate checking)."""
    if not file.filename.endswith(('.xlsx', '.xls')):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File must be an Excel file (.xlsx or .xls)",
        )

    contents = await file.read()
    accounts_data = parse_excel_file(contents)

    created_accounts = []
    for account_data in accounts_data:
        # Calculate starting balance from segments
        starting_balance = sum(
            seg["balance"] for seg in account_data.get("balance_segments", [])
        )

        account = Account(
            user_id=current_user.id,
            name=account_data["name"],
            account_type=account_data["account_type"],
            credit_limit=account_data.get("credit_limit"),
            minimum_payment=account_data.get("minimum_payment"),
            fixed_payment=account_data.get("fixed_payment"),
            payment_due_day=account_data.get("payment_due_day"),
            starting_balance=starting_balance,
        )
        db.add(account)
        await db.flush()

        for seg_data in account_data.get("balance_segments", []):
            segment = BalanceSegment(
                account_id=account.id,
                **seg_data,
            )
            db.add(segment)

        for offer_data in account_data.get("transfer_offers", []):
            offer = BalanceTransferOffer(
                account_id=account.id,
                **offer_data,
            )
            db.add(offer)

        await db.flush()
        account = await get_account_with_relations(db, account.id, current_user.id)
        created_accounts.append(account_to_response(account))

    return created_accounts


@router.post("/upload/preview", response_model=UploadPreviewResponse)
async def upload_preview(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Preview an Excel upload and identify duplicates.
    Returns a preview of what will be imported and flags any accounts
    that already exist (by name match).
    """
    if not file.filename.endswith(('.xlsx', '.xls')):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File must be an Excel file (.xlsx or .xls)",
        )

    contents = await file.read()
    accounts_data = parse_excel_file(contents)

    # Get existing accounts for this user
    result = await db.execute(
        select(Account)
        .where(Account.user_id == current_user.id)
        .options(selectinload(Account.balance_segments))
    )
    existing_accounts = {acc.name.lower(): acc for acc in result.scalars().all()}

    # Build preview
    previews = []
    new_count = 0
    duplicate_count = 0

    for account_data in accounts_data:
        name = account_data["name"]
        name_lower = name.lower()

        # Calculate total balance from segments
        total_balance = sum(
            seg["balance"] for seg in account_data.get("balance_segments", [])
        )

        # Check for duplicate
        existing = existing_accounts.get(name_lower)
        is_duplicate = existing is not None

        if is_duplicate:
            duplicate_count += 1
        else:
            new_count += 1

        preview = UploadAccountPreview(
            name=name,
            account_type=account_data["account_type"],
            total_balance=total_balance,
            segment_count=len(account_data.get("balance_segments", [])),
            has_transfer_offers=len(account_data.get("transfer_offers", [])) > 0,
            is_duplicate=is_duplicate,
            existing_account_id=existing.id if existing else None,
            existing_balance=existing.total_balance if existing else None,
        )
        previews.append(preview)

    # Store parsed data in Redis for the confirm step
    upload_id = str(uuid.uuid4())
    redis_client = await get_redis()

    # Convert account_type enum to string for JSON serialization
    serializable_data = []
    for acc in accounts_data:
        acc_copy = dict(acc)
        acc_copy["account_type"] = acc["account_type"].value
        serializable_data.append(acc_copy)

    await redis_client.setex(
        f"upload:{current_user.id}:{upload_id}",
        3600,  # Expire after 1 hour
        json.dumps(serializable_data, cls=CustomJSONEncoder),
    )
    await redis_client.close()

    return UploadPreviewResponse(
        upload_id=upload_id,
        accounts=previews,
        new_count=new_count,
        duplicate_count=duplicate_count,
    )


@router.post("/upload/confirm", response_model=list[AccountResponse], status_code=status.HTTP_201_CREATED)
async def upload_confirm(
    request: UploadConfirmRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Confirm an upload with conflict resolutions.

    For each account, specify action:
    - "skip": Don't import this account
    - "update": Replace existing account's segments with new data
    - "create_new": Create as new account (even if duplicate name)
    """
    # Retrieve parsed data from Redis
    redis_client = await get_redis()
    data_key = f"upload:{current_user.id}:{request.upload_id}"
    data_json = await redis_client.get(data_key)
    await redis_client.delete(data_key)  # Clean up
    await redis_client.close()

    if not data_json:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Upload session expired or not found. Please upload the file again.",
        )

    accounts_data = json.loads(data_json, object_hook=decimal_decoder)

    # Convert account_type back to enum
    from app.models.account import AccountType
    for acc in accounts_data:
        acc["account_type"] = AccountType(acc["account_type"])

    # Build resolution map
    resolution_map = {r.account_name.lower(): r.action for r in request.resolutions}

    # Get existing accounts
    result = await db.execute(
        select(Account)
        .where(Account.user_id == current_user.id)
        .options(
            selectinload(Account.balance_segments),
            selectinload(Account.transfer_offers),
        )
    )
    existing_accounts = {acc.name.lower(): acc for acc in result.scalars().all()}

    created_accounts = []

    for account_data in accounts_data:
        name = account_data["name"]
        name_lower = name.lower()
        action = resolution_map.get(name_lower, "create_new")  # Default to create

        existing = existing_accounts.get(name_lower)

        if action == "skip":
            continue

        elif action == "update" and existing:
            # Delete old segments and offers
            for seg in existing.balance_segments:
                await db.delete(seg)
            for offer in existing.transfer_offers:
                await db.delete(offer)

            # Update account properties
            existing.account_type = account_data["account_type"]
            existing.credit_limit = account_data.get("credit_limit")
            existing.minimum_payment = account_data.get("minimum_payment")
            existing.fixed_payment = account_data.get("fixed_payment")
            existing.payment_due_day = account_data.get("payment_due_day")
            # Don't update starting_balance on update - keep original

            await db.flush()

            # Add new segments
            for seg_data in account_data.get("balance_segments", []):
                segment = BalanceSegment(
                    account_id=existing.id,
                    **seg_data,
                )
                db.add(segment)

            # Add new transfer offers
            for offer_data in account_data.get("transfer_offers", []):
                offer = BalanceTransferOffer(
                    account_id=existing.id,
                    **offer_data,
                )
                db.add(offer)

            await db.flush()
            account = await get_account_with_relations(db, existing.id, current_user.id)
            created_accounts.append(account_to_response(account))

        else:  # "create_new" or no existing account
            # Calculate starting balance from segments
            starting_balance = sum(
                seg["balance"] for seg in account_data.get("balance_segments", [])
            )

            account = Account(
                user_id=current_user.id,
                name=name,
                account_type=account_data["account_type"],
                credit_limit=account_data.get("credit_limit"),
                minimum_payment=account_data.get("minimum_payment"),
                fixed_payment=account_data.get("fixed_payment"),
                payment_due_day=account_data.get("payment_due_day"),
                starting_balance=starting_balance,
            )
            db.add(account)
            await db.flush()

            for seg_data in account_data.get("balance_segments", []):
                segment = BalanceSegment(
                    account_id=account.id,
                    **seg_data,
                )
                db.add(segment)

            for offer_data in account_data.get("transfer_offers", []):
                offer = BalanceTransferOffer(
                    account_id=account.id,
                    **offer_data,
                )
                db.add(offer)

            await db.flush()
            account = await get_account_with_relations(db, account.id, current_user.id)
            created_accounts.append(account_to_response(account))

    return created_accounts
