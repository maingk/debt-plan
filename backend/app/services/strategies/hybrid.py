from decimal import Decimal
from app.services.strategies.base import BaseStrategy, AccountState


class HybridStrategy(BaseStrategy):
    """
    Hybrid Strategy (Quick Wins + Avalanche)

    First pays off all debts below a threshold amount (snowball style),
    then switches to avalanche for remaining debts.

    This combines the psychological benefit of quick wins with
    the mathematical efficiency of avalanche.
    """

    def __init__(
        self,
        accounts: list[AccountState],
        monthly_budget: Decimal,
        extra_payment: Decimal | None = None,
        start_date=None,
        threshold: Decimal = Decimal("500"),
    ):
        super().__init__(accounts, monthly_budget, extra_payment, start_date)
        self.threshold = threshold

    def prioritize_accounts(self, accounts: list[AccountState]) -> list[AccountState]:
        """
        Sort accounts with small debts first (by balance),
        then larger debts by interest rate.
        """
        active = [acc for acc in accounts if acc.total_balance > 0]

        # Split into small (below threshold) and large debts
        small_debts = [acc for acc in active if acc.total_balance <= self.threshold]
        large_debts = [acc for acc in active if acc.total_balance > self.threshold]

        # Sort small debts by balance (snowball)
        small_debts.sort(key=lambda a: a.total_balance)

        # Sort large debts by interest rate (avalanche)
        large_debts.sort(key=lambda a: a.highest_rate, reverse=True)

        # Small debts first, then large debts
        return small_debts + large_debts
