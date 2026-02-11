from decimal import Decimal
from app.services.strategies.base import BaseStrategy, AccountState


class CustomStrategy(BaseStrategy):
    """
    Custom Priority Strategy

    Pays off accounts in user-defined order based on priority field.
    Lower priority number = higher priority (paid first).
    """

    def prioritize_accounts(self, accounts: list[AccountState]) -> list[AccountState]:
        """Sort accounts by user-defined priority."""
        active = [acc for acc in accounts if acc.total_balance > 0]

        # Sort by priority (None values go to the end)
        return sorted(
            active,
            key=lambda a: (a.priority is None, a.priority or 0),
        )
