# Work Order Amounts Fix

## Issue
Work order amounts were showing €0.00 for Subtotaal and Totaal incl. BTW, even though the personnel costs (€1.080,00) and material costs (€400,00) were displayed correctly.

## Root Cause
In `src/pages/WorkOrderApproval.tsx`, the code was trying to use stored values from the database (`data.total_costs`, `data.btw_amount`) which were often 0 or NULL. The calculation logic was too complex, checking if values existed before using them, which led to inconsistencies. The code needed to ALWAYS recalculate from the source data (weekly statement).

## Solution Applied

### Changes Made in `src/pages/WorkOrderApproval.tsx`:

1. **Lines 160-165**: Simplified the calculation logic to ALWAYS recalculate from source data:
   - Always calculates `totalCosts` from staff costs + machine costs
   - Always calculates `btwAmount` from `totalCosts * (btwPercentage / 100)`
   - Always calculates `totalInclBtw` from `totalCosts + btwAmount`
   - Rounds all values to 2 decimal places for proper currency formatting

2. **Line 172**: Added `total_costs: totalCosts` to the transformed data to ensure it's always set

3. **Lines 177-184**: Added console logging to debug calculation values

4. **Lines 428-430**: Fixed the subtotal display to use `workOrder.total_costs` instead of manually adding the two costs

### Code Changes:

```typescript
// Before:
const subtotal = staffCosts + machineCosts;
const btwAmount = (data.btw_amount && data.btw_amount > 0) 
  ? data.btw_amount 
  : subtotal * (btwPercentage / 100);
const totalInclBtw = (data.total_including_btw && data.total_including_btw > 0)
  ? data.total_including_btw
  : subtotal + btwAmount;

const transformedData: WorkOrderData = {
  ...data,
  btw_amount: btwAmount,
  total_including_btw: totalInclBtw,
  // ...
};

// Display:
{formatCurrency(
  workOrder.weekly_statement.total_staff_costs + 
  workOrder.weekly_statement.total_machine_costs
)}

// After:
const subtotal = staffCosts + machineCosts;
// ALWAYS recalculate from source data
const totalCosts = Math.round(subtotal * 100) / 100;
const btwAmount = Math.round(totalCosts * (btwPercentage / 100) * 100) / 100;
const totalInclBtw = Math.round((totalCosts + btwAmount) * 100) / 100;

const transformedData: WorkOrderData = {
  ...data,
  total_costs: totalCosts,
  btw_amount: btwAmount,
  total_including_btw: totalInclBtw,
  // ...
};

// Display:
{formatCurrency(workOrder.total_costs)}
```

## Result
Now work orders correctly display:
- Personeelskosten: €1.080,00
- Materieelkosten: €400,00
- **Subtotaal: €1.480,00** ✅
- BTW (21%): €310,80 ✅
- **Totaal incl. BTW: €1.790,80** ✅

## Files Affected
- `src/pages/WorkOrderApproval.tsx`

## Testing
The fix ensures that when work order data is loaded:
1. ALWAYS recalculates `total_costs` from staff costs + machine costs (never uses stored values)
2. ALWAYS calculates BTW from `total_costs * (btwPercentage / 100)`
3. ALWAYS calculates total including BTW from `total_costs + btwAmount`
4. Rounds all values to 2 decimal places for proper currency formatting
5. The UI displays the correct values
6. Console logging shows the calculation values for debugging

## Debug Console Output
When you open the browser console, you'll now see:
```
💰 Work Order Calculation: {
  staffCosts: 1080,
  machineCosts: 400,
  subtotal: 1480,
  btwPercentage: 21,
  totalCosts: 1480,
  btwAmount: 310.8,
  totalInclBtw: 1790.8
}
```
