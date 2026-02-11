from decimal import Decimal
from datetime import datetime
from io import BytesIO
from collections import defaultdict
import pandas as pd
from app.models.account import AccountType


# Valid segment types for dropdown
SEGMENT_TYPES = [
    'purchases',
    'balance_transfer',
    'cash_advance',
    'promotional',
    'regular',
]

# Valid account types for dropdown
ACCOUNT_TYPES = [
    'credit_card',
    'personal_loan',
]


def parse_excel_file(file_contents: bytes) -> list[dict]:
    """
    Parse an Excel file containing debt account information.

    Supports multiple rows per account - each row represents a balance segment.
    Rows with the same account_name are grouped together.

    Expected columns:
    - account_name (required): Display name - rows with same name are grouped
    - account_type (required): "credit_card" or "personal_loan" (dropdown)
    - segment_type (required): Type of balance segment (dropdown)
        Options: purchases, balance_transfer, cash_advance, promotional, regular
    - balance (required): Balance for this segment
    - interest_rate (required): APR for this segment (decimal or percentage)
    - is_promotional (optional): TRUE/FALSE - is this a promotional rate?
    - promo_expires (optional): Date promo expires (YYYY-MM-DD)
    - post_promo_rate (optional): Rate after promo expires
    - credit_limit (optional): Account credit limit (only needed on first row)
    - minimum_payment (optional): Monthly minimum (only needed on first row)
    - fixed_payment (optional): For loans with fixed payments (first row only)
    - transfer_offer_rate (optional): Available BT promotional rate
    - transfer_offer_months (optional): BT promo duration in months
    - transfer_offer_fee (optional): BT fee as decimal (0.03 = 3%)
    - payment_due_day (optional): Day of month payment is due (1-31)
    """
    df = pd.read_excel(BytesIO(file_contents))

    # Normalize column names
    df.columns = df.columns.str.lower().str.strip().str.replace(' ', '_')

    required_columns = ['account_name', 'account_type', 'balance', 'interest_rate']
    missing = [col for col in required_columns if col not in df.columns]
    if missing:
        raise ValueError(f"Missing required columns: {', '.join(missing)}")

    # Group rows by account name
    account_groups = defaultdict(list)

    for _, row in df.iterrows():
        # Skip empty rows
        if pd.isna(row['account_name']) or pd.isna(row['balance']):
            continue
        account_name = str(row['account_name']).strip()
        account_groups[account_name].append(row)

    accounts = []

    for account_name, rows in account_groups.items():
        first_row = rows[0]

        # Parse account type from first row
        account_type_str = str(first_row['account_type']).lower().strip()
        if account_type_str in ['credit_card', 'credit card', 'cc']:
            account_type = AccountType.CREDIT_CARD
        elif account_type_str in ['personal_loan', 'personal loan', 'loan']:
            account_type = AccountType.PERSONAL_LOAN
        else:
            raise ValueError(f"Unknown account type: {account_type_str}")

        # Build balance segments from all rows for this account
        balance_segments = []
        transfer_offers = []

        for row in rows:
            # Parse segment type
            segment_type = str(row.get('segment_type', 'regular')).lower().strip()
            if pd.isna(row.get('segment_type')):
                segment_type = 'regular'

            # Determine if promotional based on segment_type or explicit flag
            is_promotional = segment_type in ['balance_transfer', 'promotional']
            if 'is_promotional' in row and not pd.isna(row.get('is_promotional')):
                is_promotional = str(row['is_promotional']).lower() in ['true', 'yes', '1']

            # Parse interest rate
            interest_rate = parse_rate(row['interest_rate'])

            # Parse promo expiration
            promo_expires = parse_date(row.get('promo_expires'))

            # Parse post-promo rate
            post_promo_rate = None
            if 'post_promo_rate' in row and not pd.isna(row.get('post_promo_rate')):
                post_promo_rate = parse_rate(row['post_promo_rate'])

            # Create segment
            segment = {
                'balance': Decimal(str(row['balance'])),
                'interest_rate': interest_rate,
                'description': segment_type.replace('_', ' ').title(),
                'is_promotional': is_promotional,
                'promo_expires_at': promo_expires,
                'post_promo_rate': post_promo_rate,
            }
            balance_segments.append(segment)

            # Check for balance transfer offers on this row
            if 'transfer_offer_rate' in row and not pd.isna(row.get('transfer_offer_rate')):
                offer_rate = parse_rate(row['transfer_offer_rate'])
                offer_months = int(row.get('transfer_offer_months', 12) or 12)
                offer_fee = parse_rate(row.get('transfer_offer_fee', 0) or 0)

                # Avoid duplicate offers
                offer_key = (offer_rate, offer_months, offer_fee)
                existing_offers = [(o['promotional_rate'], o['promo_duration_months'], o['transfer_fee_percent'])
                                   for o in transfer_offers]

                if offer_key not in existing_offers:
                    transfer_offers.append({
                        'name': f"{offer_months}-month balance transfer at {float(offer_rate)*100:.1f}%",
                        'promotional_rate': offer_rate,
                        'promo_duration_months': offer_months,
                        'transfer_fee_percent': offer_fee,
                        'transfer_fee_minimum': Decimal('0'),
                    })

        # Build account dict using first row for account-level properties
        # For some fields, check all rows and use the first non-null/non-zero value
        def get_first_valid(field_name, check_non_zero=False):
            for row in rows:
                val = parse_decimal(row.get(field_name))
                if val is not None:
                    if check_non_zero and val == 0:
                        continue
                    return val
            return None

        account = {
            'name': account_name,
            'account_type': account_type,
            'credit_limit': get_first_valid('credit_limit'),
            'minimum_payment': get_first_valid('minimum_payment', check_non_zero=True),
            'fixed_payment': get_first_valid('fixed_payment', check_non_zero=True),
            'payment_due_day': parse_int(first_row.get('payment_due_day')),
            'balance_segments': balance_segments,
            'transfer_offers': transfer_offers,
        }

        accounts.append(account)

    return accounts


def parse_rate(value) -> Decimal:
    """Parse interest rate, handling both decimal (0.2299) and percentage (22.99) formats."""
    if pd.isna(value):
        return Decimal('0')

    rate = Decimal(str(value))

    # If rate is > 1, assume it's a percentage
    if rate > 1:
        rate = rate / 100

    return rate


def parse_decimal(value) -> Decimal | None:
    """Parse a decimal value, returning None for missing values."""
    if pd.isna(value) or value is None:
        return None
    return Decimal(str(value))


def parse_int(value) -> int | None:
    """Parse an integer value, returning None for missing values."""
    if pd.isna(value) or value is None:
        return None
    return int(value)


def parse_date(value) -> datetime | None:
    """Parse a date value."""
    if pd.isna(value) or value is None:
        return None

    if isinstance(value, datetime):
        return value

    if isinstance(value, str):
        # Try common date formats
        for fmt in ['%Y-%m-%d', '%m/%d/%Y', '%d/%m/%Y', '%Y/%m/%d']:
            try:
                return datetime.strptime(value, fmt)
            except ValueError:
                continue

    return None
