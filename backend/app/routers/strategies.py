from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.user import User
from app.models.payment import StrategyType, BudgetType
from app.schemas.strategy import (
    StrategyRequest,
    PayoffProjection,
    StrategyComparison,
    TransferRecommendation,
)
from app.services.auth_service import get_current_user
from app.services.calculation_engine import (
    calculate_projection,
    compare_strategies,
    load_accounts_for_user,
)
from app.services.strategies import analyze_transfer_opportunities

router = APIRouter()


@router.post("/calculate", response_model=PayoffProjection)
async def calculate_strategy(
    request: StrategyRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Calculate payoff projection for a specific strategy."""
    try:
        projection = await calculate_projection(
            db,
            current_user.id,
            request.strategy_type,
            request.budget_type,
            request.monthly_budget,
            request.extra_payment,
            request.hybrid_threshold,
        )
        return projection
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )


@router.post("/compare", response_model=StrategyComparison)
async def compare_all_strategies(
    request: StrategyRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Compare all strategies and get recommendations."""
    try:
        comparison = await compare_strategies(
            db,
            current_user.id,
            request.budget_type,
            request.monthly_budget,
            request.extra_payment,
            request.hybrid_threshold,
        )
        return comparison
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )


@router.get("/types")
async def list_strategy_types():
    """List all available strategy types with descriptions."""
    return [
        {
            "type": StrategyType.SNOWBALL.value,
            "name": "Snowball",
            "description": "Pay off smallest balances first for quick psychological wins.",
        },
        {
            "type": StrategyType.AVALANCHE.value,
            "name": "Avalanche",
            "description": "Pay off highest interest rates first to minimize total interest paid.",
        },
        {
            "type": StrategyType.HYBRID.value,
            "name": "Hybrid",
            "description": "Pay small debts first for quick wins, then switch to avalanche.",
        },
        {
            "type": StrategyType.CUSTOM.value,
            "name": "Custom Priority",
            "description": "Pay off debts in your preferred order.",
        },
    ]


@router.post("/transfer-recommendations", response_model=list[TransferRecommendation])
async def get_transfer_recommendations(
    monthly_budget: Decimal,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Analyze balance transfer opportunities and return recommendations.

    For each account with a transfer offer, calculates:
    - Which high-interest balances could be transferred
    - Net savings = (interest saved) - (transfer fee)
    - Break-even point (months to recoup fee)

    Returns recommendations sorted by net savings descending.
    """
    accounts = await load_accounts_for_user(db, current_user.id)
    if not accounts:
        return []

    recommendations = analyze_transfer_opportunities(accounts, monthly_budget)
    return recommendations
