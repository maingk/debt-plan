from decimal import Decimal
from datetime import date
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.models.account import Account
from app.models.payment import StrategyType, BudgetType
from app.services.strategies import (
    AccountState,
    BalanceSegmentState,
    SnowballStrategy,
    AvalancheStrategy,
    HybridStrategy,
    CustomStrategy,
    MonthResult,
)
from app.schemas.strategy import (
    PayoffProjection,
    AccountPayoff,
    MonthlyBreakdown,
    StrategyComparison,
)


async def load_accounts_for_user(db: AsyncSession, user_id: int) -> list[Account]:
    """Load all accounts with their segments for a user."""
    result = await db.execute(
        select(Account)
        .where(Account.user_id == user_id)
        .options(
            selectinload(Account.balance_segments),
            selectinload(Account.transfer_offers),
        )
    )
    return list(result.scalars().all())


def convert_to_account_states(accounts: list[Account]) -> list[AccountState]:
    """Convert database Account models to AccountState for simulation."""
    states = []
    for acc in accounts:
        segments = [
            BalanceSegmentState(
                segment_id=seg.id,
                balance=seg.balance,
                interest_rate=seg.interest_rate,
                is_promotional=seg.is_promotional,
                promo_expires_at=seg.promo_expires_at,
                post_promo_rate=seg.post_promo_rate,
                description=seg.description,
            )
            for seg in acc.balance_segments
        ]

        state = AccountState(
            account_id=acc.id,
            name=acc.name,
            account_type=acc.account_type.value,
            segments=segments,
            minimum_payment=acc.calculate_minimum_payment(),
            fixed_payment=acc.fixed_payment,
            priority=acc.priority,
        )
        states.append(state)

    return states


def get_strategy(
    strategy_type: StrategyType,
    accounts: list[AccountState],
    monthly_budget: Decimal,
    extra_payment: Decimal | None = None,
    hybrid_threshold: Decimal | None = None,
    start_date: date | None = None,
):
    """Get the appropriate strategy instance based on type."""
    if strategy_type == StrategyType.SNOWBALL:
        return SnowballStrategy(accounts, monthly_budget, extra_payment, start_date)
    elif strategy_type == StrategyType.AVALANCHE:
        return AvalancheStrategy(accounts, monthly_budget, extra_payment, start_date)
    elif strategy_type == StrategyType.HYBRID:
        threshold = hybrid_threshold or Decimal("500")
        return HybridStrategy(accounts, monthly_budget, extra_payment, start_date, threshold)
    elif strategy_type == StrategyType.CUSTOM:
        return CustomStrategy(accounts, monthly_budget, extra_payment, start_date)
    else:
        # Default to avalanche for transfer optimization (handled separately)
        return AvalancheStrategy(accounts, monthly_budget, extra_payment, start_date)


def results_to_projection(
    strategy_type: StrategyType,
    results: list[MonthResult],
    accounts: list[AccountState],
) -> PayoffProjection:
    """Convert simulation results to a PayoffProjection schema."""
    if not results:
        return PayoffProjection(
            strategy_type=strategy_type,
            months_to_payoff=0,
            payoff_date=date.today(),
            total_paid=Decimal("0"),
            total_interest=Decimal("0"),
            total_principal=Decimal("0"),
            account_payoffs=[],
            monthly_breakdown=[],
        )

    # Build account payoff info
    account_payoffs = []
    account_interest = {acc.account_id: Decimal("0") for acc in accounts}
    account_paid = {acc.account_id: Decimal("0") for acc in accounts}
    account_payoff_month = {}

    for month_result in results:
        for alloc in month_result.allocations:
            account_interest[alloc.account_id] += alloc.interest_paid
            account_paid[alloc.account_id] += alloc.payment_amount

        for acc_id in month_result.accounts_paid_off:
            if acc_id not in account_payoff_month:
                account_payoff_month[acc_id] = month_result.month_number

    for acc in accounts:
        payoff_month = account_payoff_month.get(acc.account_id, len(results))
        payoff_date_calc = results[0].month_date
        if payoff_month > 0 and payoff_month <= len(results):
            payoff_date_calc = results[payoff_month - 1].month_date

        account_payoffs.append(AccountPayoff(
            account_id=acc.account_id,
            account_name=acc.name,
            starting_balance=acc.total_balance,
            total_paid=account_paid[acc.account_id],
            total_interest=account_interest[acc.account_id],
            payoff_month=payoff_month,
            payoff_date=payoff_date_calc,
        ))

    # Build monthly breakdown
    monthly_breakdown = []
    for month_result in results:
        payments = {alloc.account_id: alloc.payment_amount for alloc in month_result.allocations}
        balances = {alloc.account_id: alloc.remaining_balance for alloc in month_result.allocations}
        interest = {alloc.account_id: alloc.interest_paid for alloc in month_result.allocations}

        monthly_breakdown.append(MonthlyBreakdown(
            month_number=month_result.month_number,
            month_date=month_result.month_date,
            payments=payments,
            balances=balances,
            interest_paid=interest,
            total_paid=month_result.total_paid,
            total_interest=month_result.total_interest,
            total_remaining=month_result.total_remaining,
        ))

    total_interest = sum(r.total_interest for r in results)
    total_paid = sum(r.total_paid for r in results)
    total_principal = sum(acc.total_balance for acc in accounts)

    return PayoffProjection(
        strategy_type=strategy_type,
        months_to_payoff=len(results),
        payoff_date=results[-1].month_date,
        total_paid=total_paid,
        total_interest=total_interest,
        total_principal=total_principal,
        account_payoffs=account_payoffs,
        monthly_breakdown=monthly_breakdown,
    )


async def calculate_projection(
    db: AsyncSession,
    user_id: int,
    strategy_type: StrategyType,
    budget_type: BudgetType,
    monthly_budget: Decimal,
    extra_payment: Decimal | None = None,
    hybrid_threshold: Decimal | None = None,
) -> PayoffProjection:
    """Calculate payoff projection for a given strategy."""
    accounts = await load_accounts_for_user(db, user_id)
    if not accounts:
        raise ValueError("No accounts found")

    account_states = convert_to_account_states(accounts)

    # Determine actual budget
    if budget_type == BudgetType.MINIMUMS_PLUS_EXTRA:
        # Monthly budget is just the extra; minimums are calculated dynamically
        actual_budget = sum(acc.minimum_payment for acc in account_states)
        actual_extra = monthly_budget  # In this mode, monthly_budget is the extra
    else:
        # Fixed total budget
        actual_budget = monthly_budget
        actual_extra = extra_payment

    strategy = get_strategy(
        strategy_type,
        account_states,
        actual_budget,
        actual_extra,
        hybrid_threshold,
    )

    results = strategy.simulate()
    return results_to_projection(strategy_type, results, account_states)


async def compare_strategies(
    db: AsyncSession,
    user_id: int,
    budget_type: BudgetType,
    monthly_budget: Decimal,
    extra_payment: Decimal | None = None,
    hybrid_threshold: Decimal | None = None,
) -> StrategyComparison:
    """Compare all strategies and recommend the best one."""
    strategies = [
        StrategyType.SNOWBALL,
        StrategyType.AVALANCHE,
        StrategyType.HYBRID,
    ]

    projections = {}
    for strategy_type in strategies:
        proj = await calculate_projection(
            db,
            user_id,
            strategy_type,
            budget_type,
            monthly_budget,
            extra_payment,
            hybrid_threshold,
        )
        projections[strategy_type.value] = proj

    # Find best and worst for comparison
    sorted_by_interest = sorted(
        projections.items(),
        key=lambda x: x[1].total_interest,
    )
    best = sorted_by_interest[0]
    worst = sorted_by_interest[-1]

    # Calculate savings vs worst strategy
    interest_savings = {}
    for name, proj in projections.items():
        savings = worst[1].total_interest - proj.total_interest
        interest_savings[name] = savings

    return StrategyComparison(
        projections=projections,
        recommended=best[0],
        interest_savings=interest_savings,
    )
