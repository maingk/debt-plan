# Balance Transfer Optimization - Implementation Spec

## Overview
Analyze user's existing balance transfer offers and recommend optimal transfers to minimize total interest paid.

## Data Already Available

### BalanceTransferOffer model (already exists)
Located in `backend/app/models/transfer_offer.py`:
- `promotional_rate` - The promo APR (often 0%)
- `promo_duration_months` - How long the promo lasts
- `transfer_fee_percent` - Fee as decimal (0.03 = 3%)
- `transfer_fee_minimum` - Minimum fee amount
- `max_transfer_amount` - Maximum allowed transfer
- `offer_expires_at` - When offer expires
- `post_promo_rate` - Rate after promo ends

### User's accounts have transfer offers attached via Excel import

## Implementation Plan

### 1. Backend: Transfer Optimizer Service
Create `backend/app/services/strategies/transfer_optimizer.py`:

```python
def analyze_transfer_opportunities(accounts, monthly_budget):
    """
    For each account with a transfer offer, calculate:
    1. Which high-interest balances could be transferred
    2. Net savings = (interest saved) - (transfer fee)
    3. Break-even point (months to recoup fee)
    4. Recommendation score

    Returns list of TransferRecommendation sorted by net_savings
    """
```

Key logic:
- Only recommend if net_savings > 0
- Consider: can user pay off during promo period?
- Factor in post_promo_rate if balance won't be paid off
- Respect max_transfer_amount limits

### 2. Backend: API Endpoint
Add to `backend/app/routers/strategies.py`:

```python
@router.post("/transfer-recommendations")
async def get_transfer_recommendations(
    monthly_budget: Decimal,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[TransferRecommendation]
```

### 3. Frontend: Transfer Recommendations Component
Add to Strategies page or new Transfers page:
- Show each recommendation as a card
- Display: from account, to account, amount, fee, savings
- "What if I take this transfer?" simulation button

### 4. Schema (already exists in backend/app/schemas/strategy.py)
```python
class TransferRecommendation(BaseModel):
    from_account_id: int
    from_account_name: str
    to_account_id: int
    to_account_name: str
    transfer_amount: Decimal
    transfer_fee: Decimal
    promotional_rate: Decimal
    promo_duration_months: int
    interest_saved: Decimal
    net_savings: Decimal
    recommendation: str
```

## Algorithm Details

### Calculate Interest Saved
```
Without transfer:
  interest = balance * high_rate * (promo_months / 12)

With transfer:
  interest = balance * promo_rate * (promo_months / 12)
  + fee
  + (remaining_balance * post_promo_rate * remaining_months / 12)

Savings = without_transfer - with_transfer
```

### Ranking Transfers
Score = net_savings / transfer_amount (ROI)
Sort by score descending

### Edge Cases
- Don't transfer to same account
- Don't exceed credit limit on destination
- Don't recommend if offer has expired
- Handle multiple offers on same account

## Testing
1. User with high-interest card and 0% BT offer on another card
2. Verify fee calculation is correct
3. Verify savings calculation matches manual math
4. Test with promotional balances that would expire

## Files to Create/Modify
1. CREATE: `backend/app/services/strategies/transfer_optimizer.py`
2. MODIFY: `backend/app/services/strategies/__init__.py` (add export)
3. MODIFY: `backend/app/routers/strategies.py` (add endpoint)
4. MODIFY: `frontend/src/api/strategies.ts` (add API call)
5. MODIFY: `frontend/src/pages/Strategies.tsx` (add UI section)
