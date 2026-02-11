"""
Script to create a sample Excel file for debt import.
Run with: python create_sample_excel.py
Requires: pip install openpyxl pandas
"""
import pandas as pd
from datetime import datetime, timedelta

# Sample debt data
data = [
    {
        "account_name": "Chase Sapphire",
        "account_type": "credit_card",
        "balance": 5000.00,
        "interest_rate": 0.2299,  # 22.99%
        "credit_limit": 10000,
        "minimum_payment": 100,
    },
    {
        "account_name": "Discover It",
        "account_type": "credit_card",
        "balance": 2000.00,
        "interest_rate": 0.1899,  # 18.99%
        "credit_limit": 5000,
        "transfer_offer_rate": 0,  # 0% balance transfer
        "transfer_offer_months": 18,
        "transfer_offer_fee": 0.03,  # 3%
    },
    {
        "account_name": "Citi Double Cash",
        "account_type": "credit_card",
        "balance": 8000.00,
        "interest_rate": 0.2499,  # 24.99% standard
        "credit_limit": 15000,
        "promo_balance": 3000,  # $3k at promo rate
        "promo_rate": 0,  # 0%
        "promo_expires": (datetime.now() + timedelta(days=180)).strftime("%Y-%m-%d"),
    },
    {
        "account_name": "Personal Loan",
        "account_type": "personal_loan",
        "balance": 10000.00,
        "interest_rate": 0.12,  # 12%
        "fixed_payment": 350,
    },
    {
        "account_name": "Capital One Quicksilver",
        "account_type": "credit_card",
        "balance": 3500.00,
        "interest_rate": 0.2649,  # 26.49%
        "credit_limit": 8000,
        "minimum_payment": 70,
        "transfer_offer_rate": 0.0399,  # 3.99%
        "transfer_offer_months": 15,
        "transfer_offer_fee": 0.04,  # 4%
    },
]

# Create DataFrame
df = pd.DataFrame(data)

# Save to Excel
df.to_excel("sample_debts.xlsx", index=False)
print("Created sample_debts.xlsx")

# Also create a template with headers only
template_df = pd.DataFrame(columns=[
    "account_name",
    "account_type",
    "balance",
    "interest_rate",
    "credit_limit",
    "minimum_payment",
    "fixed_payment",
    "promo_balance",
    "promo_rate",
    "promo_expires",
    "transfer_offer_rate",
    "transfer_offer_months",
    "transfer_offer_fee",
])
template_df.to_excel("debt_template.xlsx", index=False)
print("Created debt_template.xlsx")
