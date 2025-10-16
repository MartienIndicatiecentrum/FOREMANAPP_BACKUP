import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { Resend } from 'npm:resend@3.5.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Get Resend API key from environment
    const resendApiKey = Deno.env.get('RESEND_API_KEY') || Deno.env.get('Resend_email')
    if (!resendApiKey) {
      throw new Error('RESEND_API_KEY is not set in Supabase secrets')
    }

    const resend = new Resend(resendApiKey)

    // Parse request body
    const { to, invoiceData, pdfBase64 } = await req.json()

    if (!to || !invoiceData) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: to, invoiceData' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Support both single email and array of emails
    const recipients = Array.isArray(to) ? to : [to]

    // Validate email addresses
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    const invalidEmails = recipients.filter(email => !emailRegex.test(email.trim()))

    if (invalidEmails.length > 0) {
      return new Response(
        JSON.stringify({ error: `Invalid email address(es): ${invalidEmails.join(', ')}` }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Format currency helper
    const formatCurrency = (amount: number) => {
      return new Intl.NumberFormat('nl-NL', {
        style: 'currency',
        currency: 'EUR',
      }).format(amount)
    }

    // Format email content
    const emailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: white; padding: 30px; border: 1px solid #e5e7eb; border-top: none; }
          .invoice-details { background: #f9fafb; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e5e7eb; }
          .detail-row:last-child { border-bottom: none; }
          .detail-label { font-weight: 600; color: #6b7280; }
          .detail-value { color: #111827; }
          .totals { background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .total-row { display: flex; justify-content: space-between; padding: 8px 0; }
          .total-final { font-size: 1.25em; font-weight: bold; color: #667eea; padding-top: 15px; border-top: 2px solid #667eea; }
          .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 12px; }
          .button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0; font-size: 28px;">FACTUUR</h1>
            <p style="margin: 10px 0 0 0; opacity: 0.9;">Week ${invoiceData.week_number} - ${invoiceData.year}</p>
          </div>

          <div class="content">
            <div class="invoice-details">
              <h2 style="margin-top: 0; color: #111827;">Klantgegevens</h2>
              <div class="detail-row">
                <span class="detail-label">Klant:</span>
                <span class="detail-value">${invoiceData.client_name}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Project:</span>
                <span class="detail-value">${invoiceData.project_name}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Periode:</span>
                <span class="detail-value">${invoiceData.week_start} - ${invoiceData.week_end}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Factuurnummer:</span>
                <span class="detail-value">INV-${invoiceData.year}-W${String(invoiceData.week_number).padStart(2, '0')}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Factuurdatum:</span>
                <span class="detail-value">${invoiceData.invoice_date}</span>
              </div>
            </div>

            <h2 style="color: #111827;">Overzicht</h2>
            <div class="invoice-details">
              <div class="detail-row">
                <span class="detail-label">Totaal uren:</span>
                <span class="detail-value">${invoiceData.total_hours} uur</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Personeelskosten:</span>
                <span class="detail-value">${formatCurrency(invoiceData.total_staff_costs)}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Materieelkosten:</span>
                <span class="detail-value">${formatCurrency(invoiceData.total_machine_costs)}</span>
              </div>
            </div>

            <div class="totals">
              <div class="total-row">
                <span>Subtotaal:</span>
                <span>${formatCurrency(invoiceData.total_costs)}</span>
              </div>
              <div class="total-row">
                <span>BTW (${invoiceData.btw_percentage}%):</span>
                <span>${formatCurrency(invoiceData.btw_amount)}</span>
              </div>
              <div class="total-row total-final">
                <span>Totaal incl. BTW:</span>
                <span>${formatCurrency(invoiceData.total_including_btw)}</span>
              </div>
            </div>

            ${invoiceData.notes ? `
              <div style="background: #fef3c7; padding: 15px; border-left: 4px solid #f59e0b; border-radius: 4px; margin: 20px 0;">
                <strong style="color: #92400e;">Opmerking:</strong>
                <p style="margin: 5px 0 0 0; color: #78350f;">${invoiceData.notes}</p>
              </div>
            ` : ''}

            <p style="margin-top: 30px; color: #6b7280;">
              Gelieve het volledige bedrag binnen 30 dagen over te maken naar onze bankrekening.
            </p>

            ${pdfBase64 ? '<p style="color: #6b7280;">De gedetailleerde factuur is als PDF bijgevoegd bij deze email.</p>' : ''}
          </div>

          <div class="footer">
            <p style="margin: 5px 0;">Dit is een automatisch gegenereerde email van ForemanApp</p>
            <p style="margin: 5px 0;">© ${new Date().getFullYear()} ForemanApp - Alle rechten voorbehouden</p>
          </div>
        </div>
      </body>
      </html>
    `

    // Plain text version
    const emailText = `
FACTUUR - Week ${invoiceData.week_number} ${invoiceData.year}

Klantgegevens:
Klant: ${invoiceData.client_name}
Project: ${invoiceData.project_name}
Periode: ${invoiceData.week_start} - ${invoiceData.week_end}
Factuurnummer: INV-${invoiceData.year}-W${String(invoiceData.week_number).padStart(2, '0')}
Factuurdatum: ${invoiceData.invoice_date}

Overzicht:
Totaal uren: ${invoiceData.total_hours} uur
Personeelskosten: ${formatCurrency(invoiceData.total_staff_costs)}
Materieelkosten: ${formatCurrency(invoiceData.total_machine_costs)}

Financiën:
Subtotaal: ${formatCurrency(invoiceData.total_costs)}
BTW (${invoiceData.btw_percentage}%): ${formatCurrency(invoiceData.btw_amount)}
Totaal incl. BTW: ${formatCurrency(invoiceData.total_including_btw)}

${invoiceData.notes ? `\nOpmerking: ${invoiceData.notes}\n` : ''}

Gelieve het volledige bedrag binnen 30 dagen over te maken naar onze bankrekening.

---
Dit is een automatisch gegenereerde email van ForemanApp
    `.trim()

    // Prepare attachments
    const attachments = []
    if (pdfBase64) {
      attachments.push({
        filename: `Factuur_Week${invoiceData.week_number}_${invoiceData.year}_${invoiceData.client_name.replace(/\s/g, '_')}.pdf`,
        content: pdfBase64,
      })
    }

    // Send email via Resend
    const data = await resend.emails.send({
      from: 'ForemanApp Facturen <facturen@xrsimulations.eu>',
      to: recipients,
      subject: `Factuur Week ${invoiceData.week_number} ${invoiceData.year} - ${invoiceData.project_name}`,
      html: emailHtml,
      text: emailText,
      attachments: attachments.length > 0 ? attachments : undefined,
      headers: {
        'X-Entity-Ref-ID': `invoice-week${invoiceData.week_number}-${invoiceData.year}`,
        'X-Mailer': 'ForemanApp v1.0',
      },
    })

    return new Response(
      JSON.stringify({ success: true, data }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )
  } catch (error) {
    console.error('Error sending invoice email:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    )
  }
})
