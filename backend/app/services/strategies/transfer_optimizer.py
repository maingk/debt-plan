"""
Balance Transfer Optimizer

Analyzes user's existing balance transfer offers and recommends optimal
transfers to minimize total interest paid.
"""
from dataclasses import dataclass
from decimal import Decimal
from datetime import datetime

from app.models.account import Account
from app.models.transfer_offer import BalanceTransferOffer
from app.schemas.strategy import TransferRecommendation


@dataclass
class TransferCandidate:
    """A potential balance transfer opportunity."""
    from_account: Account
    to_account: Account
    offer: BalanceTransferOffer
    transfer_amount: Decimal
    transfer_fee: Decimal
    interest_without_transfer: Decimal
    interest_with_transfer: Decimal
    net_savings: Decimal
    break_even_months: int


def calculate_interest_over_period(
    balance: Decimal,
    rate: Decimal,
    months: int,
) -> Decimal:
    """Calculate interest accrued over a period (simple monthly compounding)."""
    monthly_rate = rate / Decimal("12")
    total_interest = Decimal("0")
    current_balance = balance

    for _ in range(months):
        monthly_interest = (current_balance * monthly_rate).quantize(Decimal("0.01"))
        total_interest += monthly_interest
        current_balance += monthly_interest

    return total_interest


def analyze_single_transfer(
    from_account: Account,
    to_account: Account,
    offer: BalanceTransferOffer,
    monthly_payment: Decimal,
) -> TransferCandidate | None:
    """
    Analyze a potential balance transfer from one account to another.

    Returns TransferCandidate if profitable, None otherwise.
    """
    # Don't transfer to same account
    if from_account.id == to_account.id:
        return None

    # Check if offer has expired
    if offer.is_offer_expired():
        return None

    # Calculate available credit on destination account
    if to_account.credit_limit is not None:
        available_credit = to_account.credit_limit - to_account.total_balance
    else:
        available_credit = Decimal("999999999")  # No limit for loans receiving transfers

    # Apply offer max transfer amount if specified
    if offer.max_transfer_amount is not None:
        available_credit = min(available_credit, offer.max_transfer_amount)

    # Don't transfer if no credit available
    if available_credit <= Decimal("0"):
        return None

    # Calculate how much to transfer (the high-interest balance from source)
    source_balance = from_account.total_balance
    if source_balance <= Decimal("0"):
        return None

    # Transfer up to available credit or source balance
    transfer_amount = min(source_balance, available_credit)

    # Calculate transfer fee
    transfer_fee = offer.calculate_transfer_fee(transfer_amount)

    # Get source account's effective rate (weighted average)
    source_rate = from_account.effective_rate

    # Get highest rate segment to transfer (we'd move the most expensive debt)
    highest_rate = max(
        (seg.interest_rate for seg in from_account.balance_segments if seg.balance > 0),
        default=source_rate,
    )

    promo_months = offer.promo_duration_months

    # Calculate interest WITHOUT transfer
    # Assume paying monthly_payment on the source balance
    interest_without = calculate_interest_over_period(
        transfer_amount,
        highest_rate,
        promo_months,
    )

    # Calculate interest WITH transfer
    # During promo: pay promo rate
    interest_during_promo = calculate_interest_over_period(
        transfer_amount + transfer_fee,  # Include fee in balance
        offer.promotional_rate,
        promo_months,
    )

    # If promo rate is 0%, the interest is 0
    interest_with = interest_during_promo

    # Net savings = interest saved - fee paid
    interest_saved = interest_without - interest_with
    net_savings = interest_saved - transfer_fee

    # Only recommend if there's actual savings
    if net_savings <= Decimal("0"):
        return None

    # Calculate break-even point (months to recoup fee)
    if interest_without > interest_with and promo_months > 0:
        monthly_savings = (interest_without - interest_with) / promo_months
        if monthly_savings > 0:
            break_even_months = int((transfer_fee / monthly_savings).quantize(Decimal("1")))
        else:
            break_even_months = promo_months
    else:
        break_even_months = promo_months

    return TransferCandidate(
        from_account=from_account,
        to_account=to_account,
        offer=offer,
        transfer_amount=transfer_amount,
        transfer_fee=transfer_fee,
        interest_without_transfer=interest_without,
        interest_with_transfer=interest_with,
        net_savings=net_savings,
        break_even_months=min(break_even_months, promo_months),
    )


def analyze_transfer_opportunities(
    accounts: list[Account],
    monthly_budget: Decimal,
) -> list[TransferRecommendation]:
    """
    Analyze all possible balance transfer opportunities.

    For each account with a transfer offer, calculate:
    1. Which high-interest balances could be transferred
    2. Net savings = (interest saved) - (transfer fee)
    3. Break-even point (months to recoup fee)
    4. Recommendation score

    Returns list of TransferRecommendation sorted by net_savings descending.
    """
    candidates: list[TransferCandidate] = []

    # Find all accounts with transfer offers (destinations)
    accounts_with_offers = [
        acc for acc in accounts
        if acc.transfer_offers and any(not o.is_offer_expired() for o in acc.transfer_offers)
    ]

    # Find all accounts with balances that could be transferred (sources)
    accounts_with_balances = [
        acc for acc in accounts
        if acc.total_balance > 0
    ]

    # Estimate monthly payment per account
    num_accounts = len(accounts_with_balances)
    if num_accounts > 0:
        avg_monthly_payment = monthly_budget / num_accounts
    else:
        avg_monthly_payment = monthly_budget

    # Analyze each possible transfer
    for dest_account in accounts_with_offers:
        for offer in dest_account.transfer_offers:
            if offer.is_offer_expired():
                continue

            for source_account in accounts_with_balances:
                candidate = analyze_single_transfer(
                    from_account=source_account,
                    to_account=dest_account,
                    offer=offer,
                    monthly_payment=avg_monthly_payment,
                )
                if candidate:
                    candidates.append(candidate)

    # Sort by net savings (highest first)
    candidates.sort(key=lambda c: c.net_savings, reverse=True)

    # Convert to recommendations
    recommendations = []
    for candidate in candidates:
        # Calculate ROI score
        if candidate.transfer_amount > 0:
            roi = candidate.net_savings / candidate.transfer_amount
        else:
            roi = Decimal("0")

        # Generate recommendation text
        if candidate.net_savings > Decimal("500"):
            rec_text = "Highly recommended - significant savings"
        elif candidate.net_savings > Decimal("100"):
            rec_text = "Recommended - good savings"
        elif candidate.net_savings > Decimal("0"):
            rec_text = "Consider - modest savings"
        else:
            rec_text = "Not recommended"

        if candidate.break_even_months <= 3:
            rec_text += f" (break even in {candidate.break_even_months} months)"
        elif candidate.break_even_months <= candidate.offer.promo_duration_months:
            rec_text += f" (break even in {candidate.break_even_months} months)"

        recommendations.append(TransferRecommendation(
            from_account_id=candidate.from_account.id,
            from_account_name=candidate.from_account.name,
            to_account_id=candidate.to_account.id,
            to_account_name=candidate.to_account.name,
            transfer_amount=candidate.transfer_amount.quantize(Decimal("0.01")),
            transfer_fee=candidate.transfer_fee.quantize(Decimal("0.01")),
            promotional_rate=candidate.offer.promotional_rate,
            promo_duration_months=candidate.offer.promo_duration_months,
            interest_saved=candidate.interest_without_transfer.quantize(Decimal("0.01")),
            net_savings=candidate.net_savings.quantize(Decimal("0.01")),
            recommendation=rec_text,
        ))

    return recommendations
