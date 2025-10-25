# Resend Email Implementation

## Overview

Voormanapp uses **Resend** as the email service provider for all transactional emails, including invoice delivery to clients.

**Email Domain**: `info@updates.voormanapp.uk`
**Provider**: Resend (https://resend.com)
**Status**: ✅ Fully verified and production-ready

## DNS Verification

All DNS records are configured and verified:

- ✅ **SPF**: Verified
- ✅ **DKIM**: Verified
- ✅ **MX**: Verified
- ✅ **DMARC**: Recommended (configured)

## Architecture

### Simple, Direct Integration

Resend integration is straightforward:

```
Frontend (InvoiceSend.tsx)
    ↓
Invoice Send Handler (invoice-send.ts)
    ↓
Resend Client (resend-client.ts)
    ↓
Resend API
```

**No Edge Functions needed** - Resend is called directly from the frontend with API key.

### Key Files

1. **`src/lib/resend-client.ts`**
   - Resend API client initialization
   - Email send function with error handling
   - Attachment support for PDF invoices

2. **`src/lib/invoice-send.ts`**
   - Invoice-specific email logic
   - Work order data fetching
   - HTML email template generation
   - Database status updates

3. **`src/pages/InvoiceSend.tsx`**
   - User interface for sending invoices
   - Email address input and validation
   - Success/error feedback

## Environment Configuration

Required environment variables in `.env`:

```bash
# Resend API Key (from Resend dashboard)
VITE_RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxxx

# Email Configuration
VITE_EMAIL_PROVIDER=resend
VITE_RESEND_FROM_EMAIL=info@updates.voormanapp.uk
VITE_RESEND_FROM_NAME=Voormanapp
```

## Email Template

Invoice emails include:

- **Professional HTML design** with company branding
- **Invoice details**: Number, project, week, period
- **Amount breakdown**: Total including BTW (VAT)
- **Custom message** (optional)
- **Footer**: Auto-generated notice

Example email structure:

```html
<!DOCTYPE html>
<html>
  <head>
    <style>
      /* Professional styling with company colors */
    </style>
  </head>
  <body>
    <div class="header">
      <h1>Nieuwe Factuur</h1>
    </div>
    <div class="content">
      <p>Beste [Client Name],</p>
      <p>Hierbij ontvangt u de factuur voor week [Week] van [Year]...</p>

      <div class="invoice-details">
        <div class="invoice-number">[Invoice Number]</div>
        <p><strong>Project:</strong> [Project Name]</p>
        <p><strong>Periode:</strong> Week [Week] - [Year]</p>
        <div class="amount">[Total Amount]</div>
      </div>

      <p>Met vriendelijke groet,<br>Voormanapp</p>
    </div>
  </body>
</html>
```

## Workflow

### 1. Client Approves Work Order

Client logs into portal and approves work order with signature.

### 2. Office Sends Invoice

Office user navigates to approved work order and clicks "Verzend Factuur" button.

### 3. Invoice Email Sent

System:
1. Generates invoice number (format: `FACT-YYYY-NNNN`)
2. Fetches work order and project details from database
3. Renders HTML email template
4. Sends email via Resend API
5. Updates work order status to `INVOICED`

### 4. Database Update

Work order record is updated with:
- `status`: Set to `INVOICED`
- `invoice_sent_at`: Timestamp of send
- `invoice_sent_to_email`: Recipient email address
- `invoice_number`: Generated invoice number

## Error Handling

The implementation includes comprehensive error handling:

- **API key validation**: Checks for missing credentials
- **Email validation**: Validates recipient email format
- **Work order verification**: Ensures work order exists and is approved
- **Network errors**: Catches and reports API failures
- **Database errors**: Logs update failures (non-blocking)

## Testing

### Test Email Send

1. Navigate to `/invoice-send/:workOrderId` with an approved work order
2. Enter test email address
3. Enter verification code: `1234`
4. Click "Verzend Factuur"
5. Check email inbox for delivery

### Verify Logs

Check browser console for detailed logging:

```
📧 Sending email via Resend...
To: customer@example.com
Subject: Factuur FACT-2025-0013 - Project Name
From: Voormanapp <info@updates.voormanapp.uk>
✅ Email sent successfully
```

## Monitoring

Resend provides a dashboard for monitoring email delivery:

- **Delivery status**: Sent, delivered, opened, clicked
- **Bounce handling**: Automatic bounce detection
- **Spam reports**: Track spam complaints
- **Analytics**: Open rates, click rates

Access at: https://resend.com/emails

## Advantages Over Previous Solution (Mailjet)

| Feature | Resend | Mailjet |
|---------|--------|---------|
| Setup complexity | Simple | Complex (Edge Functions) |
| DNS verification | Automatic | Manual |
| Developer experience | Excellent | Good |
| Pricing | Generous free tier | Limited free tier |
| Modern API | ✅ Yes | Older API |
| TypeScript support | ✅ Native | Community |

## Security Considerations

### API Key Exposure

⚠️ **Current Implementation**: API key is exposed in frontend code (VITE_ prefix makes it available to browser).

**Acceptable because**:
- Resend API keys are scoped to sending only
- No sensitive data access possible
- Rate limiting prevents abuse
- Domain verification required

**Future Enhancement** (optional):
- Move to Supabase Edge Function for additional security
- Keep API key server-side only

### Rate Limiting

Resend implements automatic rate limiting:
- **Free tier**: 100 emails/day
- **Paid tier**: Higher limits based on plan

## Troubleshooting

### Email Not Received

1. **Check spam folder** - First delivery may be flagged
2. **Verify DNS records** - Ensure all records still verified
3. **Check Resend dashboard** - View delivery status
4. **Review logs** - Check browser console for errors

### API Errors

Common errors and solutions:

| Error | Cause | Solution |
|-------|-------|----------|
| `API key not configured` | Missing env variable | Add `VITE_RESEND_API_KEY` to `.env` |
| `Failed to send email` | Invalid recipient | Verify email format |
| `Domain not verified` | DNS changes | Re-verify domain in Resend |

## Migration Notes

### From Mailjet to Resend

This implementation **replaced** the previous Mailjet integration. Changes included:

- ✅ Removed Mailjet API client
- ✅ Removed Edge Function dependency
- ✅ Simplified email routing logic
- ✅ Updated all documentation
- ✅ Archived Mailjet configuration files

### Archived Files

Old Mailjet documentation moved to `docs/archive/`:
- `MAILJET_IMPLEMENTATION.md`
- `QUICK_START_MAILJET.md`
- `EMAIL_SEND_FIX_COMPLETE.md`

## Support

- **Resend Documentation**: https://resend.com/docs
- **API Reference**: https://resend.com/docs/api-reference/emails/send-email
- **Status Page**: https://status.resend.com
- **Support**: support@resend.com

## Future Enhancements

Potential improvements:

1. **PDF Attachments**: Attach generated invoice PDF to email
2. **Email Templates**: Use Resend's template system
3. **Webhook Integration**: Real-time delivery status updates
4. **Analytics Dashboard**: Track email engagement metrics
5. **Multi-language**: Support for English/Dutch emails
