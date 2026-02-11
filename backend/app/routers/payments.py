from datetime import date, datetime
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.models.user import User
from app.models.account import Account
from app.models.payment import PaymentPlan, ScheduledPayment, ActualPayment
from app.schemas.payment import (
    PaymentPlanCreate,
    PaymentPlanResponse,
    PaymentPlanDetail,
    ScheduledPaymentResponse,
    ActualPaymentCreate,
    ActualPaymentResponse,
    PaymentStatsResponse,
    UpcomingPayment,
    RecentPaymentSummary,
)
from app.services.auth_service import get_current_user
from app.services.calculation_engine import (
    calculate_projection,
    load_accounts_for_user,
    convert_to_account_states,
)

router = APIRouter()


@router.get("/plans", response_model=list[PaymentPlanResponse])
async def list_payment_plans(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all payment plans for the current user."""
    result = await db.execute(
        select(PaymentPlan)
        .where(PaymentPlan.user_id == current_user.id)
        .order_by(PaymentPlan.created_at.desc())
    )
    return result.scalars().all()


@router.post("/plans", response_model=PaymentPlanResponse, status_code=status.HTTP_201_CREATED)
async def create_payment_plan(
    plan_data: PaymentPlanCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new payment plan and generate scheduled payments."""
    # Calculate projection
    projection = await calculate_projection(
        db,
        current_user.id,
        plan_data.strategy_type,
        plan_data.budget_type,
        plan_data.monthly_budget,
        plan_data.extra_payment,
        plan_data.hybrid_threshold,
    )

    # Create the plan
    plan = PaymentPlan(
        user_id=current_user.id,
        name=plan_data.name,
        strategy_type=plan_data.strategy_type,
        budget_type=plan_data.budget_type,
        monthly_budget=plan_data.monthly_budget,
        extra_payment=plan_data.extra_payment,
        hybrid_threshold=plan_data.hybrid_threshold,
        total_interest_paid=projection.total_interest,
        months_to_payoff=projection.months_to_payoff,
        payoff_date=projection.payoff_date,
    )
    db.add(plan)
    await db.flush()

    # Create scheduled payments from projection
    for month in projection.monthly_breakdown:
        for account_id, payment_amount in month.payments.items():
            scheduled = ScheduledPayment(
                plan_id=plan.id,
                account_id=account_id,
                month_number=month.month_number,
                payment_amount=payment_amount,
                principal_paid=payment_amount - month.interest_paid.get(account_id, 0),
                interest_paid=month.interest_paid.get(account_id, 0),
                remaining_balance=month.balances.get(account_id, 0),
            )
            db.add(scheduled)

    await db.flush()
    await db.refresh(plan)
    return plan


@router.get("/plans/{plan_id}", response_model=PaymentPlanDetail)
async def get_payment_plan(
    plan_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a payment plan with all scheduled payments."""
    result = await db.execute(
        select(PaymentPlan)
        .where(PaymentPlan.id == plan_id, PaymentPlan.user_id == current_user.id)
        .options(selectinload(PaymentPlan.scheduled_payments))
    )
    plan = result.scalar_one_or_none()

    if not plan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment plan not found",
        )

    # Get account names for scheduled payments
    accounts = await load_accounts_for_user(db, current_user.id)
    account_names = {acc.id: acc.name for acc in accounts}

    scheduled = [
        ScheduledPaymentResponse(
            id=sp.id,
            account_id=sp.account_id,
            account_name=account_names.get(sp.account_id, "Unknown"),
            month_number=sp.month_number,
            payment_amount=sp.payment_amount,
            principal_paid=sp.principal_paid,
            interest_paid=sp.interest_paid,
            remaining_balance=sp.remaining_balance,
        )
        for sp in plan.scheduled_payments
    ]

    return PaymentPlanDetail(
        id=plan.id,
        name=plan.name,
        strategy_type=plan.strategy_type,
        budget_type=plan.budget_type,
        monthly_budget=plan.monthly_budget,
        extra_payment=plan.extra_payment,
        hybrid_threshold=plan.hybrid_threshold,
        total_interest_paid=plan.total_interest_paid,
        months_to_payoff=plan.months_to_payoff,
        payoff_date=plan.payoff_date,
        is_active=plan.is_active,
        created_at=plan.created_at,
        scheduled_payments=scheduled,
    )


@router.delete("/plans/{plan_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_payment_plan(
    plan_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a payment plan."""
    result = await db.execute(
        select(PaymentPlan).where(
            PaymentPlan.id == plan_id,
            PaymentPlan.user_id == current_user.id,
        )
    )
    plan = result.scalar_one_or_none()

    if not plan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment plan not found",
        )

    await db.delete(plan)


@router.get("/actual", response_model=list[ActualPaymentResponse])
async def list_actual_payments(
    account_id: int | None = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List actual payments, optionally filtered by account."""
    query = (
        select(ActualPayment)
        .join(Account)
        .where(Account.user_id == current_user.id)
    )

    if account_id:
        query = query.where(ActualPayment.account_id == account_id)

    query = query.order_by(ActualPayment.payment_date.desc())
    result = await db.execute(query)
    payments = result.scalars().all()

    # Get account names
    accounts = await load_accounts_for_user(db, current_user.id)
    account_names = {acc.id: acc.name for acc in accounts}

    return [
        ActualPaymentResponse(
            id=p.id,
            account_id=p.account_id,
            account_name=account_names.get(p.account_id, "Unknown"),
            payment_date=p.payment_date,
            amount=p.amount,
            principal_paid=p.principal_paid,
            interest_paid=p.interest_paid,
            new_balance=p.new_balance,
            notes=p.notes,
            created_at=p.created_at,
        )
        for p in payments
    ]


@router.post("/actual", response_model=ActualPaymentResponse, status_code=status.HTTP_201_CREATED)
async def record_actual_payment(
    payment_data: ActualPaymentCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Record an actual payment made."""
    # Verify account ownership
    result = await db.execute(
        select(Account).where(
            Account.id == payment_data.account_id,
            Account.user_id == current_user.id,
        )
    )
    account = result.scalar_one_or_none()

    if not account:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Account not found",
        )

    payment = ActualPayment(
        account_id=payment_data.account_id,
        payment_date=payment_data.payment_date,
        amount=payment_data.amount,
        principal_paid=payment_data.principal_paid,
        interest_paid=payment_data.interest_paid,
        new_balance=payment_data.new_balance,
        notes=payment_data.notes,
    )
    db.add(payment)
    await db.flush()
    await db.refresh(payment)

    return ActualPaymentResponse(
        id=payment.id,
        account_id=payment.account_id,
        account_name=account.name,
        payment_date=payment.payment_date,
        amount=payment.amount,
        principal_paid=payment.principal_paid,
        interest_paid=payment.interest_paid,
        new_balance=payment.new_balance,
        notes=payment.notes,
        created_at=payment.created_at,
    )


@router.delete("/actual/{payment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_actual_payment(
    payment_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete an actual payment record."""
    result = await db.execute(
        select(ActualPayment)
        .join(Account)
        .where(
            ActualPayment.id == payment_id,
            Account.user_id == current_user.id,
        )
    )
    payment = result.scalar_one_or_none()

    if not payment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment not found",
        )

    await db.delete(payment)


@router.get("/stats", response_model=PaymentStatsResponse)
async def get_payment_stats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get payment statistics for the dashboard."""
    # Load accounts with segments
    accounts = await load_accounts_for_user(db, current_user.id)
    account_map = {acc.id: acc for acc in accounts}

    # Calculate totals
    current_debt = sum(acc.total_balance for acc in accounts)
    starting_debt = sum(acc.starting_balance or acc.total_balance for acc in accounts)

    # Get all actual payments for this user
    result = await db.execute(
        select(ActualPayment)
        .join(Account)
        .where(Account.user_id == current_user.id)
        .order_by(ActualPayment.payment_date.desc())
    )
    all_payments = result.scalars().all()

    # Calculate payment totals
    total_paid_all_time = sum(p.amount for p in all_payments)

    # This month's payments
    today = date.today()
    first_of_month = today.replace(day=1)
    total_paid_this_month = sum(
        p.amount for p in all_payments
        if p.payment_date >= first_of_month
    )

    # Calculate paid down amount
    total_paid_down = starting_debt - current_debt
    if total_paid_down < 0:
        total_paid_down = Decimal("0")

    # Calculate percentage paid off
    if starting_debt > 0:
        percent_paid_off = (total_paid_down / starting_debt) * 100
    else:
        percent_paid_off = Decimal("100") if current_debt == 0 else Decimal("0")

    # Recent payments (last 5)
    recent_payments = [
        RecentPaymentSummary(
            id=p.id,
            account_id=p.account_id,
            account_name=account_map.get(p.account_id, Account(name="Unknown")).name,
            payment_date=p.payment_date,
            amount=p.amount,
        )
        for p in all_payments[:5]
    ]

    # Upcoming payments
    upcoming_payments = []
    for acc in accounts:
        if acc.payment_due_day is None:
            continue

        # Calculate days until due
        due_day = acc.payment_due_day
        if due_day > 28:
            # Handle months with fewer days
            import calendar
            last_day = calendar.monthrange(today.year, today.month)[1]
            due_day = min(due_day, last_day)

        # Determine next due date
        if today.day <= due_day:
            # Due this month
            due_date = today.replace(day=due_day)
        else:
            # Due next month
            if today.month == 12:
                due_date = today.replace(year=today.year + 1, month=1, day=due_day)
            else:
                next_month = today.month + 1
                import calendar
                last_day_next = calendar.monthrange(today.year, next_month)[1]
                due_date = today.replace(month=next_month, day=min(due_day, last_day_next))

        days_until_due = (due_date - today).days

        # Determine urgency
        if days_until_due < 0:
            urgency = "overdue"
        elif days_until_due <= 2:
            urgency = "urgent"
        elif days_until_due <= 6:
            urgency = "soon"
        else:
            urgency = "normal"

        upcoming_payments.append(
            UpcomingPayment(
                account_id=acc.id,
                account_name=acc.name,
                total_balance=acc.total_balance,
                minimum_payment=acc.calculate_minimum_payment(),
                payment_due_day=acc.payment_due_day,
                days_until_due=days_until_due,
                urgency=urgency,
            )
        )

    # Sort upcoming by days until due
    upcoming_payments.sort(key=lambda x: x.days_until_due)

    return PaymentStatsResponse(
        total_paid_all_time=total_paid_all_time,
        total_paid_this_month=total_paid_this_month,
        starting_debt=starting_debt,
        current_debt=current_debt,
        total_paid_down=total_paid_down,
        percent_paid_off=percent_paid_off,
        recent_payments=recent_payments,
        upcoming_payments=upcoming_payments,
    )
