from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from decimal import Decimal
from datetime import date, datetime
from dateutil.relativedelta import relativedelta
from copy import deepcopy


@dataclass
class BalanceSegmentState:
    """Tracks state of a balance segment during simulation."""
    segment_id: int
    balance: Decimal
    interest_rate: Decimal
    is_promotional: bool
    promo_expires_at: datetime | None
    post_promo_rate: Decimal | None
    description: str | None = None

    def calculate_monthly_interest(self) -> Decimal:
        """Calculate monthly interest for this segment."""
        monthly_rate = self.interest_rate / Decimal("12")
        return (self.balance * monthly_rate).quantize(Decimal("0.01"))

    def check_promo_expiration(self, current_date: datetime) -> None:
        """Check if promo has expired and update rate if needed."""
        if self.is_promotional and self.promo_expires_at:
            if current_date >= self.promo_expires_at:
                self.is_promotional = False
                if self.post_promo_rate is not None:
                    self.interest_rate = self.post_promo_rate


@dataclass
class AccountState:
    """Tracks state of an account during simulation."""
    account_id: int
    name: str
    account_type: str
    segments: list[BalanceSegmentState]
    minimum_payment: Decimal
    fixed_payment: Decimal | None = None
    priority: int | None = None

    @property
    def total_balance(self) -> Decimal:
        return sum(seg.balance for seg in self.segments)

    @property
    def highest_rate(self) -> Decimal:
        if not self.segments:
            return Decimal("0")
        return max(seg.interest_rate for seg in self.segments)

    @property
    def effective_rate(self) -> Decimal:
        total = self.total_balance
        if total == 0:
            return Decimal("0")
        weighted = sum(seg.balance * seg.interest_rate for seg in self.segments)
        return weighted / total

    def calculate_total_interest(self) -> Decimal:
        return sum(seg.calculate_monthly_interest() for seg in self.segments)

    def apply_payment(self, amount: Decimal) -> tuple[Decimal, Decimal]:
        """
        Apply a payment to this account.
        Returns (principal_paid, interest_paid).

        Payments are applied in order:
        1. Interest first (from each segment)
        2. Principal to highest-rate segment first
        """
        remaining = amount
        total_interest = Decimal("0")
        total_principal = Decimal("0")

        # First, cover interest from all segments
        for seg in self.segments:
            interest = seg.calculate_monthly_interest()
            if remaining >= interest:
                remaining -= interest
                total_interest += interest
            else:
                # Partial interest payment (bad situation - balance will grow)
                total_interest += remaining
                remaining = Decimal("0")
                break

        # Then apply remaining to principal, highest rate first
        sorted_segments = sorted(self.segments, key=lambda s: s.interest_rate, reverse=True)
        for seg in sorted_segments:
            if remaining <= 0:
                break
            if seg.balance <= 0:
                continue

            payment_to_principal = min(remaining, seg.balance)
            seg.balance -= payment_to_principal
            remaining -= payment_to_principal
            total_principal += payment_to_principal

        # Remove zero-balance segments
        self.segments = [seg for seg in self.segments if seg.balance > 0]

        return total_principal, total_interest

    def check_promo_expirations(self, current_date: datetime) -> None:
        """Check all segments for promo expiration."""
        for seg in self.segments:
            seg.check_promo_expiration(current_date)


@dataclass
class PaymentAllocation:
    """Represents payment allocation for a single month."""
    account_id: int
    payment_amount: Decimal
    principal_paid: Decimal = Decimal("0")
    interest_paid: Decimal = Decimal("0")
    remaining_balance: Decimal = Decimal("0")


@dataclass
class MonthResult:
    """Result of simulating one month."""
    month_number: int
    month_date: date
    allocations: list[PaymentAllocation]
    total_paid: Decimal
    total_interest: Decimal
    total_remaining: Decimal
    accounts_paid_off: list[int] = field(default_factory=list)


class BaseStrategy(ABC):
    """Base class for debt payoff strategies."""

    def __init__(
        self,
        accounts: list[AccountState],
        monthly_budget: Decimal,
        extra_payment: Decimal | None = None,
        start_date: date | None = None,
    ):
        self.original_accounts = accounts
        self.accounts = deepcopy(accounts)
        self.monthly_budget = monthly_budget
        self.extra_payment = extra_payment or Decimal("0")
        self.start_date = start_date or date.today()

    @abstractmethod
    def prioritize_accounts(self, accounts: list[AccountState]) -> list[AccountState]:
        """
        Return accounts in priority order for extra payments.
        Subclasses implement different prioritization logic.
        """
        pass

    def calculate_minimums_total(self) -> Decimal:
        """Calculate total minimum payments across all accounts."""
        return sum(acc.minimum_payment for acc in self.accounts if acc.total_balance > 0)

    def _calculate_effective_minimum(self, acc: AccountState) -> Decimal:
        """Calculate the effective minimum payment for an account based on current balance."""
        if acc.total_balance <= 0:
            return Decimal("0")

        min_payment = acc.minimum_payment
        if min_payment <= 0:
            # Fallback: at least 2% or $25 floor
            min_payment = max(acc.total_balance * Decimal("0.02"), Decimal("25"))

        # Cap at total balance
        return min(min_payment, acc.total_balance)

    def simulate(self, max_months: int = 360) -> list[MonthResult]:
        """
        Simulate the payoff plan month by month.
        Returns list of MonthResult for each month until debt-free.
        """
        results = []
        self.accounts = deepcopy(self.original_accounts)

        for month_num in range(1, max_months + 1):
            current_date = self.start_date + relativedelta(months=month_num - 1)

            # Check for promo expirations
            for acc in self.accounts:
                acc.check_promo_expirations(datetime.combine(current_date, datetime.min.time()))

            # Skip if all debts paid
            active_accounts = [acc for acc in self.accounts if acc.total_balance > 0]
            if not active_accounts:
                break

            # Calculate effective minimums based on current balances
            minimums_total = sum(self._calculate_effective_minimum(acc) for acc in active_accounts)
            available = self.monthly_budget + self.extra_payment

            # Ensure we have enough for minimums
            if available < minimums_total:
                # Not enough for minimums - allocate proportionally within budget
                allocations = self._allocate_proportionally(active_accounts, available)
            else:
                # Pay minimums first, then apply extra strategically
                extra_available = available - minimums_total
                allocations = self._allocate_with_extra(active_accounts, extra_available)

            # Track accounts paid off this month
            paid_off = []
            total_interest = Decimal("0")
            total_remaining = Decimal("0")

            for alloc in allocations:
                acc = next(a for a in self.accounts if a.account_id == alloc.account_id)
                principal, interest = acc.apply_payment(alloc.payment_amount)
                alloc.principal_paid = principal
                alloc.interest_paid = interest
                alloc.remaining_balance = acc.total_balance
                total_interest += interest
                total_remaining += acc.total_balance

                if acc.total_balance <= 0:
                    paid_off.append(acc.account_id)

            results.append(MonthResult(
                month_number=month_num,
                month_date=current_date,
                allocations=allocations,
                total_paid=sum(a.payment_amount for a in allocations),
                total_interest=total_interest,
                total_remaining=total_remaining,
                accounts_paid_off=paid_off,
            ))

            # Check if all debts are paid
            if all(acc.total_balance <= 0 for acc in self.accounts):
                break

        return results

    def _allocate_proportionally(
        self,
        accounts: list[AccountState],
        available: Decimal,
    ) -> list[PaymentAllocation]:
        """Allocate budget proportionally when not enough for minimums."""
        # Calculate effective minimums for each account
        effective_minimums = {
            acc.account_id: self._calculate_effective_minimum(acc)
            for acc in accounts
        }

        total_min = sum(effective_minimums.values())
        allocations = []

        for acc in accounts:
            if acc.total_balance <= 0:
                allocations.append(PaymentAllocation(
                    account_id=acc.account_id,
                    payment_amount=Decimal("0"),
                ))
                continue

            if total_min > 0:
                proportion = effective_minimums[acc.account_id] / total_min
                payment = (available * proportion).quantize(Decimal("0.01"))
            else:
                payment = Decimal("0")

            # Ensure payment doesn't exceed balance
            payment = min(payment, acc.total_balance)

            allocations.append(PaymentAllocation(
                account_id=acc.account_id,
                payment_amount=payment,
            ))

        return allocations

    def _allocate_with_extra(
        self,
        accounts: list[AccountState],
        extra_available: Decimal,
    ) -> list[PaymentAllocation]:
        """Allocate minimums plus extra based on strategy priority."""
        allocations = []
        remaining_extra = extra_available

        # First, set up minimum payments for all accounts
        # Every account with a balance MUST get at least the minimum payment
        account_payments = {}
        for acc in accounts:
            payment = self._calculate_effective_minimum(acc)
            account_payments[acc.account_id] = payment

        # Then allocate extra based on priority
        prioritized = self.prioritize_accounts(accounts)
        for acc in prioritized:
            if remaining_extra <= 0:
                break
            if acc.total_balance <= 0:
                continue

            # How much more can we pay on this account?
            current_payment = account_payments[acc.account_id]
            max_additional = acc.total_balance - current_payment

            if max_additional > 0:
                additional = min(remaining_extra, max_additional)
                account_payments[acc.account_id] += additional
                remaining_extra -= additional

        # Convert to allocations
        for acc in accounts:
            allocations.append(PaymentAllocation(
                account_id=acc.account_id,
                payment_amount=account_payments[acc.account_id],
            ))

        return allocations
