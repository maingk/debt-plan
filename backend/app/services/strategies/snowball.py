from decimal import Decimal
from app.services.strategies.base import BaseStrategy, AccountState


class SnowballStrategy(BaseStrategy):
    """
    Debt Snowball Strategy

    Prioritizes paying off accounts with the lowest balance first,
    regardless of interest rate. This provides psychological wins
    by eliminating debts quickly.

    Order: Lowest balance -> Highest balance
    """

    def prioritize_accounts(self, accounts: list[AccountState]) -> list[AccountState]:
        """Sort accounts by balance, lowest first."""
        active = [acc for acc in accounts if acc.total_balance > 0]
        return sorted(active, key=lambda a: a.total_balance)
