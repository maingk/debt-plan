from decimal import Decimal
from app.services.strategies.base import BaseStrategy, AccountState


class AvalancheStrategy(BaseStrategy):
    """
    Debt Avalanche Strategy

    Prioritizes paying off accounts with the highest interest rate first.
    This is mathematically optimal and minimizes total interest paid.

    Order: Highest interest rate -> Lowest interest rate
    """

    def prioritize_accounts(self, accounts: list[AccountState]) -> list[AccountState]:
        """Sort accounts by interest rate, highest first."""
        active = [acc for acc in accounts if acc.total_balance > 0]
        # Use highest_rate which gets the max rate among all segments
        return sorted(active, key=lambda a: a.highest_rate, reverse=True)
