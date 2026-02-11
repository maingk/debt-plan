#!/usr/bin/env python3
"""
Creates an Excel template for debt data entry with dropdown validations.
"""
from openpyxl import Workbook
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from datetime import date, timedelta


def create_debt_template(filename: str = "debt_template.xlsx"):
    wb = Workbook()
    ws = wb.active
    ws.title = "Debts"

    # Define column headers
    headers = [
        ("A", "account_name", 20, "Name of the account (e.g., 'Chase Sapphire')"),
        ("B", "account_type", 15, "Type of account"),
        ("C", "segment_type", 18, "Type of balance segment"),
        ("D", "balance", 12, "Balance amount for this segment"),
        ("E", "interest_rate", 14, "APR (e.g., 22.99 for 22.99%)"),
        ("F", "is_promotional", 14, "Is this a promotional rate?"),
        ("G", "promo_expires", 14, "When promo rate expires"),
        ("H", "post_promo_rate", 16, "Rate after promo ends"),
        ("I", "credit_limit", 13, "Account credit limit"),
        ("J", "minimum_payment", 16, "Monthly minimum payment"),
        ("K", "fixed_payment", 14, "Fixed payment (loans)"),
        ("L", "transfer_offer_rate", 18, "BT offer rate (e.g., 0)"),
        ("M", "transfer_offer_months", 20, "BT promo duration"),
        ("N", "transfer_offer_fee", 18, "BT fee (e.g., 3 for 3%)"),
    ]

    # Styles
    header_font = Font(bold=True, color="FFFFFF")
    header_fill = PatternFill(start_color="4472C4", end_color="4472C4", fill_type="solid")
    required_fill = PatternFill(start_color="FFC000", end_color="FFC000", fill_type="solid")
    border = Border(
        left=Side(style='thin'),
        right=Side(style='thin'),
        top=Side(style='thin'),
        bottom=Side(style='thin')
    )

    # Set up headers
    for col, (letter, name, width, description) in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col, value=name)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal='center')
        cell.border = border
        ws.column_dimensions[letter].width = width

        # Add comment with description
        from openpyxl.comments import Comment
        cell.comment = Comment(description, "DebtPlan")

    # Mark required columns
    for col in [1, 2, 4, 5]:  # account_name, account_type, balance, interest_rate
        ws.cell(row=1, column=col).fill = required_fill

    # Create dropdown for account_type (column B)
    account_type_dv = DataValidation(
        type="list",
        formula1='"credit_card,personal_loan"',
        allow_blank=False
    )
    account_type_dv.error = "Please select a valid account type"
    account_type_dv.errorTitle = "Invalid Account Type"
    account_type_dv.prompt = "Select the account type"
    account_type_dv.promptTitle = "Account Type"
    ws.add_data_validation(account_type_dv)
    account_type_dv.add("B2:B1000")

    # Create dropdown for segment_type (column C)
    segment_type_dv = DataValidation(
        type="list",
        formula1='"purchases,balance_transfer,cash_advance,promotional,regular"',
        allow_blank=True
    )
    segment_type_dv.error = "Please select a valid segment type"
    segment_type_dv.errorTitle = "Invalid Segment Type"
    segment_type_dv.prompt = "Select the type of balance"
    segment_type_dv.promptTitle = "Segment Type"
    ws.add_data_validation(segment_type_dv)
    segment_type_dv.add("C2:C1000")

    # Create dropdown for is_promotional (column F)
    promo_dv = DataValidation(
        type="list",
        formula1='"TRUE,FALSE"',
        allow_blank=True
    )
    promo_dv.prompt = "Is this a promotional rate?"
    promo_dv.promptTitle = "Promotional?"
    ws.add_data_validation(promo_dv)
    promo_dv.add("F2:F1000")

    # Add sample data
    sample_data = [
        # Chase Sapphire - single segment
        ["Chase Sapphire", "credit_card", "purchases", 5000, 22.99, "FALSE", "", "", 10000, 100, "", "", "", ""],

        # Discover - has a BT offer available
        ["Discover It", "credit_card", "purchases", 2000, 18.99, "FALSE", "", "", 5000, "", "", 0, 18, 3],

        # Citi - multiple segments on same card
        ["Citi Double Cash", "credit_card", "purchases", 5000, 24.99, "FALSE", "", "", 15000, "", "", "", "", ""],
        ["Citi Double Cash", "credit_card", "balance_transfer", 3000, 0, "TRUE", (date.today() + timedelta(days=180)).isoformat(), 24.99, "", "", "", "", "", ""],

        # Capital One - has promo balance and BT offer
        ["Capital One", "credit_card", "purchases", 2500, 26.49, "FALSE", "", "", 8000, 70, "", 3.99, 15, 4],
        ["Capital One", "credit_card", "promotional", 1000, 0, "TRUE", (date.today() + timedelta(days=120)).isoformat(), 26.49, "", "", "", "", "", ""],

        # Personal loan - simple
        ["SoFi Personal Loan", "personal_loan", "regular", 10000, 12, "FALSE", "", "", "", "", 350, "", "", ""],
    ]

    for row_num, row_data in enumerate(sample_data, 2):
        for col_num, value in enumerate(row_data, 1):
            cell = ws.cell(row=row_num, column=col_num, value=value if value != "" else None)
            cell.border = border

    # Create Instructions sheet
    instructions = wb.create_sheet("Instructions")
    instructions.column_dimensions["A"].width = 100

    instruction_text = [
        "DEBT PAYDOWN PLANNER - DATA ENTRY INSTRUCTIONS",
        "",
        "REQUIRED COLUMNS (highlighted in orange):",
        "  • account_name: The name of your credit card or loan",
        "  • account_type: Select 'credit_card' or 'personal_loan' from dropdown",
        "  • balance: The balance amount for this segment",
        "  • interest_rate: Enter as percentage (e.g., 22.99 for 22.99% APR)",
        "",
        "MULTIPLE BALANCE SEGMENTS:",
        "  If a card has multiple interest rates (e.g., purchases at 22%, balance transfer at 0%),",
        "  create multiple rows with the SAME account_name. Each row = one balance segment.",
        "",
        "  Example for a card with $5000 purchases and $3000 balance transfer:",
        "    Row 1: Citi Card | credit_card | purchases        | 5000 | 24.99",
        "    Row 2: Citi Card | credit_card | balance_transfer | 3000 | 0     | TRUE | 2025-07-15 | 24.99",
        "",
        "SEGMENT TYPES:",
        "  • purchases: Regular purchase balance",
        "  • balance_transfer: Balance transferred from another card (often promotional)",
        "  • cash_advance: Cash advance balance (typically higher rate)",
        "  • promotional: Any promotional rate balance",
        "  • regular: Default/general balance",
        "",
        "PROMOTIONAL RATES:",
        "  • is_promotional: Set to TRUE if this segment has a temporary promotional rate",
        "  • promo_expires: Date when the promo rate ends (YYYY-MM-DD format)",
        "  • post_promo_rate: The interest rate after the promo expires",
        "",
        "BALANCE TRANSFER OFFERS:",
        "  If your card has a balance transfer offer you might use:",
        "  • transfer_offer_rate: The promotional rate for transfers (e.g., 0 for 0%)",
        "  • transfer_offer_months: How long the promo rate lasts",
        "  • transfer_offer_fee: The fee as a percentage (e.g., 3 for 3%)",
        "",
        "ACCOUNT-LEVEL FIELDS (only needed on first row for each account):",
        "  • credit_limit: Your credit limit for the card",
        "  • minimum_payment: Your monthly minimum (if you know it)",
        "  • fixed_payment: For loans with fixed monthly payments",
        "",
        "TIPS:",
        "  • You can enter interest rates as decimals (0.2299) or percentages (22.99)",
        "  • Leave optional fields blank if they don't apply",
        "  • Delete the sample data before entering your own",
    ]

    for row_num, text in enumerate(instruction_text, 1):
        cell = instructions.cell(row=row_num, column=1, value=text)
        if row_num == 1:
            cell.font = Font(bold=True, size=14)
        elif text.endswith(":"):
            cell.font = Font(bold=True)

    wb.save(filename)
    print(f"Template created: {filename}")
    return filename


if __name__ == "__main__":
    create_debt_template()
