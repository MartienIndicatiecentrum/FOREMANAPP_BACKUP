# 📋 Complete Workflow Test Plan: Uurregistratie → Factuurverzending

## 🎯 Overview

This document describes the complete end-to-end workflow testing plan for the Voorman App, covering all steps from timesheet registration to invoice delivery.

## 🔄 Complete Workflow

```
1. Timesheet Registration (Foreman) → DRAFT → SUBMITTED
2. Timesheet Approval (Office) → APPROVED + Weekly Statement created
3. Work Order Generation (Auto) → DRAFT
4. Work Order Send to Client (Office) → SENT (+ 7 days expiry)
5. Client Approval (Client Portal) → APPROVED with signature
6. Invoice Generation & Send (Office) → INVOICED with PDF email
```

---

## 📝 Step 1: Uurregistratie (Voorman Portal)

### Component
- **File**: `src/components/foreman/TimesheetForm.tsx`
- **Page**: `/foreman` → "Dagstaten" tab

### Test Scenario
1. Login as FOREMAN user
2. Navigate to `/foreman`
3. Click "Nieuwe Dagstaat"
4. Fill in:
   - **Date**: Today's date
   - **Location**: Select a location
   - **Staff**: Add employees with hours
   - **Machines**: Add machine usage (optional)
   - **Overtime**: Add overtime hours (optional)
5. Click "Verzenden"

### Expected Result
- ✅ Timesheet saved with status `SUBMITTED`
- ✅ Data stored in `timesheets`, `timesheet_entries` tables
- ✅ Overtime stored in `overtime_hours` table
- ✅ Machine usage stored in `machine_usage` table
- ✅ Success toast notification
- ✅ Redirect to timesheet list

### Database Tables
```sql
-- Main timesheet
INSERT INTO timesheets (date, status, location_id, foreman_id)
VALUES ('2025-01-15', 'SUBMITTED', <location_id>, <foreman_id>);

-- Entries
INSERT INTO timesheet_entries (timesheet_id, staff_id, function_id, regular_hours)
VALUES (<timesheet_id>, <staff_id>, <function_id>, 8.0);

-- Overtime
INSERT INTO overtime_hours (timesheet_id, overtime_type, day, hours, minutes)
VALUES (<timesheet_id>, 'weekdag', 'Monday', 2, 0);

-- Machine usage
INSERT INTO machine_usage (timesheet_id, machine_id, qty_hours, qty_days)
VALUES (<timesheet_id>, <machine_id>, 4.0, 0.5);
```

---

## ✅ Step 2: Timesheet Goedkeuring (Kantoor Portal)

### Component
- **File**: `src/pages/TimesheetApproval.tsx` (lines 380-450)
- **Page**: `/office` → "Dagstaten" tab → Click on submitted timesheet

### Test Scenario
1. Login as OFFICE user
2. Navigate to `/office`
3. Go to "Dagstaten" tab
4. Select a timesheet with status `SUBMITTED`
5. Click "Goedkeuren & Omzetten naar Opdrachtbon"
6. Enter verification code: `1234` (testing mode)
7. Click "Goedkeuren"

### Expected Result
- ✅ Timesheet status → `APPROVED`
- ✅ Weekly statement created in `weekly_statements` table
- ✅ Calculations:
  - Normal hours × hourly rate
  - Overtime hours × multiplier (1.5x weekdag, 1.75x zaterdag, 2.0x zondag)
  - Machine costs
- ✅ Work order created automatically with status `DRAFT`
- ✅ Success toast notification
- ✅ Navigate to work orders tab

### Database Operations
```sql
-- Update timesheet
UPDATE timesheets SET status = 'APPROVED', approved_at = NOW() 
WHERE id = <timesheet_id>;

-- Create/Update weekly statement
INSERT INTO weekly_statements (
  project_id, week_number, year, status,
  total_hours, total_staff_costs, total_machine_costs, total_costs
) VALUES (
  <project_id>, <week_number>, <year>, 'APPROVED',
  <total_hours>, <staff_costs>, <machine_costs>, <total>
);

-- Create work order
INSERT INTO work_orders (
  weekly_statement_id, work_order_number, status, client_id,
  total_amount, btw_percentage, btw_amount, total_including_btw
) VALUES (
  <weekly_statement_id>, 'WO-2025-0001', 'DRAFT', <client_id>,
  <total>, 21, <btw_amount>, <total_with_btw>
);
```

### Calculation Logic
```javascript
// Overtime multipliers
const multipliers = {
  'weekdag': 1.5,   // Monday-Friday
  'zaterdag': 1.75, // Saturday
  'zondag': 2.0,    // Sunday
  'feestdag': 2.0   // Holiday
};

// Calculation
totalStaffCosts = regularHours × hourlyRate;
totalStaffCosts += overtimeHours × hourlyRate × multiplier[overtimeType];
totalMachineCosts = machineHours × machineRate;
totalCosts = totalStaffCosts + totalMachineCosts;
```

---

## 📄 Step 3: Work Order Generatie (Automatisch)

### Component
- **File**: `src/pages/TimesheetApproval.tsx` (lines 454-479)
- **Trigger**: Automatic after timesheet approval

### Test Scenario
1. After timesheet approval, check that work order is created
2. Navigate to "Opdrachtbonnen" tab in Office portal
3. Find the newly created work order with status `DRAFT`

### Expected Result
- ✅ Work order created with auto-generated number: `WO-2025-0001`
- ✅ Status: `DRAFT`
- ✅ Linked to weekly statement via `weekly_statement_id`
- ✅ Client ID populated from project
- ✅ Total amounts calculated (incl. BTW 21%)
- ✅ Expiry date: NULL (set when sending)

### Work Order Number Generation
```javascript
// Function: generateWorkOrderNumber()
const year = new Date().getFullYear();
const nextNumber = await getNextWorkOrderNumber(year);
return `WO-${year}-${String(nextNumber).padStart(4, '0')}`;
```

---

## 📤 Step 4: Work Order Verzending naar Klant (Kantoor)

### Component
- **File**: `src/pages/WorkOrderApproval.tsx` (lines 360-436)
- **Page**: `/work-order-approval/:id`

### Test Scenario
1. Login as OFFICE user
2. Navigate to work order with status `DRAFT`
3. Click "Verzend naar Klant"
4. Enter verification code: `1234`
5. Click "Goedkeuren & Verzenden"

### Expected Result
- ✅ Work order status → `SENT`
- ✅ `sent_at` timestamp set
- ✅ `expiry_date` set to +7 days from now
- ✅ Success toast notification
- ✅ Navigate back to office
- ✅ Client can now see work order in Client Portal

### Database Update
```sql
UPDATE work_orders SET 
  status = 'SENT',
  sent_at = NOW(),
  expiry_date = NOW() + INTERVAL '7 days'
WHERE id = <work_order_id>;
```

---

## ✍️ Step 5: Klantgoedkeuring (Client Portal) ⭐

### Component
- **File**: `src/components/client/WorkOrderDetail.tsx`
- **Page**: `/portal` → Click on work order with status `SENT`

### Test Scenario
1. Login as CLIENT user
2. Navigate to `/portal`
3. See work order with status `SENT`
4. Click on work order to open detail
5. Review work order details
6. Draw digital signature
7. Click "Goedkeuren"
8. Enter verification code: `1234`
9. Click "Bevestigen"

### Expected Result
- ✅ Work order status → `APPROVED`
- ✅ Signature saved to storage bucket
- ✅ `signature_url` stored in work order
- ✅ `approved_at` timestamp set
- ✅ Signature metadata saved
- ✅ Success toast notification
- ✅ Work order now shows as APPROVED

### Database Update
```sql
UPDATE work_orders SET 
  status = 'APPROVED',
  approved_at = NOW(),
  approved_by_client_user_id = <client_user_id>,
  signature_url = 'https://.../signature.png',
  signature_metadata = '{"timestamp": "...", "user_agent": "..."}'
WHERE id = <work_order_id>;
```

### Signature Storage
- **Bucket**: `client-signatures`
- **Path**: `work_orders/<work_order_id>/signature_<timestamp>.png`
- **Format**: Base64 data URL converted to PNG

---

## 💰 Step 6: Factuur Generatie & Verzending (Kantoor)

### Component
- **File**: `src/pages/InvoiceSend.tsx` (lines 199-269)
- **Page**: `/invoice-send/:workOrderId`
- **Trigger**: Work order status = `APPROVED`

### Test Scenario
1. Login as OFFICE user
2. Navigate to approved work order
3. Click "Verstuur Factuur"
4. Enter customer email
5. Enter verification code: `1234`
6. Click "Verzenden"

### Expected Result
- ✅ Invoice PDF generated using `WorkOrderPDF` component
- ✅ Invoice email sent via Resend API
- ✅ Email sent from: `info@updates.voormanapp.uk`
- ✅ Work order status → `INVOICED`
- ✅ `invoice_sent_at` timestamp set
- ✅ `invoice_number` stored: `FACT-2025-0001`
- ✅ `invoice_sent_to_email` stored
- ✅ Success toast notification

### Invoice PDF Generation
```javascript
// Component: WorkOrderPDF.tsx
// Generates PDF with:
// - Company details
// - Client details
// - Work order number
// - Date and expiry
// - Line items (hours, machines)
// - Totals (excl. BTW, BTW, incl. BTW)
// - Terms and conditions
```

### Email Sending (Resend API)
```javascript
// Function: sendInvoice()
const emailData = {
  from: 'info@updates.voormanapp.uk',
  to: customerEmail,
  subject: `Factuur ${invoiceNumber} - ${clientName}`,
  attachments: [{
    filename: `Factuur_${invoiceNumber}.pdf`,
    content: pdfBuffer
  }]
};

const result = await fetch('https://api.resend.com/emails', {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${resendApiKey}` },
  body: JSON.stringify(emailData)
});
```

### Database Update
```sql
UPDATE work_orders SET 
  status = 'INVOICED',
  invoice_sent_at = NOW(),
  invoice_number = 'FACT-2025-0001',
  invoice_sent_to_email = 'customer@example.com'
WHERE id = <work_order_id>;
```

---

## 🧪 Testing Checklist

### Prerequisites
- [ ] Supabase cloud project running
- [ ] All environment variables set in `.env.local`
- [ ] Test users created with appropriate roles
- [ ] Resend API key configured
- [ ] Storage bucket `client-signatures` created

### Test Users
```
FOREMAN: foreman@voormanapp.test / TestPassword123!
OFFICE: office@voormanapp.test / TestPassword123!
CLIENT: client@voormanapp.test / TestPassword123!
```

### Step-by-Step Testing
1. [ ] Step 1: Create timesheet as FOREMAN → Status: SUBMITTED
2. [ ] Step 2: Approve timesheet as OFFICE → Status: APPROVED, Weekly Statement created
3. [ ] Step 3: Verify work order auto-created → Status: DRAFT
4. [ ] Step 4: Send work order as OFFICE → Status: SENT, Expiry: +7 days
5. [ ] Step 5: Approve work order as CLIENT → Status: APPROVED, Signature saved
6. [ ] Step 6: Send invoice as OFFICE → Status: INVOICED, Email sent

---

## 🐛 Common Issues & Solutions

### Issue 1: Timesheet Approval Fails
**Error**: "Could not fetch weekly statement"  
**Solution**: Check that project has a valid client_id

### Issue 2: Work Order Not Created
**Error**: "Weekly statement not found"  
**Solution**: Verify timesheet approval completed successfully

### Issue 3: Client Can't See Work Order
**Error**: RLS policy blocks access  
**Solution**: Run RLS fix SQL: `fix_work_orders_rls_for_client_portal.sql`

### Issue 4: Signature Not Saving
**Error**: Storage bucket permission denied  
**Solution**: Check bucket RLS policies and permissions

### Issue 5: Invoice Email Not Sending
**Error**: Resend API error  
**Solution**: Verify API key in environment variables

---

## 📊 Status Flow Summary

```
TIMESHEET:    DRAFT → SUBMITTED → APPROVED
                                    ↓
WORK ORDER:                         DRAFT → SENT → APPROVED → INVOICED
                                               ↓         ↑
                                            EXPIRED  (Client)
                                            REJECTED
```

---

## 🎯 Success Criteria

A successful workflow test should verify:

1. ✅ Data flows through all 6 steps without errors
2. ✅ All database records created correctly
3. ✅ All status updates happen as expected
4. ✅ PDF generation works
5. ✅ Email sending works
6. ✅ RLS policies allow appropriate access
7. ✅ Signatures save correctly
8. ✅ No data loss or corruption

---

## 📝 Notes

- **Testing Mode**: Most verification codes hardcoded to `1234` for easy testing
- **Time Constraints**: Expiry date is 7 days, but can be adjusted in code
- **BTW Percentage**: Currently hardcoded to 21%, can be made configurable
- **Email Provider**: Currently using Resend API
- **Storage**: Using Supabase Storage for signatures

---

## 🔗 Related Files

- `src/components/foreman/TimesheetForm.tsx` - Timesheet registration
- `src/pages/TimesheetApproval.tsx` - Timesheet approval
- `src/pages/WorkOrderApproval.tsx` - Work order sending
- `src/components/client/WorkOrderDetail.tsx` - Client approval
- `src/pages/InvoiceSend.tsx` - Invoice sending
- `src/components/pdf/WorkOrderPDF.tsx` - PDF generation
- `src/lib/invoice-send.ts` - Email sending logic

---

**Last Updated**: 2025-01-15  
**Author**: Workflow Testing Team
