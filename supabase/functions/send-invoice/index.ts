// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// Allow multiple env var names so projects can wire keys via different setups (MCP/.env)
const RESEND_API_KEY =
  Deno.env.get('RESEND_API_KEY') ||
  Deno.env.get('RESEND_API_TOKEN') ||
  Deno.env.get('MCP_RESEND_API_KEY') ||
  Deno.env.get('Resend_email')

const SUPABASE_URL =
  Deno.env.get('SUPABASE_URL') || Deno.env.get('VITE_SUPABASE_URL')

const SUPABASE_SERVICE_ROLE_KEY =
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SERVICE_ROLE_KEY')

const SENDER_FROM =
  Deno.env.get('INVOICE_SENDER_FROM') ||
  Deno.env.get('RESEND_FROM') ||
  'BouwApp <noreply@yourdomain.example>'

interface InvoiceRequest {
  workOrderId: string
  customerEmail: string
  invoiceNumber: string
  customMessage?: string
  pdfBase64?: string // optional attachment
}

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
    // Parse request body
    const { workOrderId, customerEmail, invoiceNumber, customMessage, pdfBase64 }: InvoiceRequest = await req.json()

    console.log('[send-invoice] Processing invoice send request:', {
      workOrderId,
      customerEmail,
      invoiceNumber,
    })

    // Validate inputs
    if (!workOrderId || !customerEmail || !invoiceNumber) {
      throw new Error('Missing required fields: workOrderId, customerEmail, or invoiceNumber')
    }

    if (!RESEND_API_KEY) {
      throw new Error('RESEND_API_KEY is not configured')
    }

    // Initialize Supabase client with service role key
    const supabase = createClient(
      SUPABASE_URL!,
      SUPABASE_SERVICE_ROLE_KEY!
    )

    // Fetch work order details using raw SQL
    console.log('[send-invoice] Fetching work order details...')
    const { data: workOrderData, error: fetchError } = await supabase.rpc('get_work_order_for_invoice', {
      work_order_id: workOrderId
    })

    if (fetchError) {
      console.error('[send-invoice] Error fetching work order:', fetchError)
      throw new Error(`Failed to fetch work order: ${fetchError.message}`)
    }

    if (!workOrderData || workOrderData.length === 0) {
      // Return explicit 404 when no row is found to avoid generic 400s
      return new Response(
        JSON.stringify({ success: false, error: 'Work order not found' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 404 },
      )
    }

    const workOrder = workOrderData[0]

    console.log('[send-invoice] Work order fetched successfully')

    // Prepare email content
    const projectName = workOrder.project_name || 'Onbekend'
    const clientName = workOrder.client_name || 'Onbekend'
    const weekNumber = workOrder.week_number
    const year = workOrder.year
    const totalAmount = new Intl.NumberFormat('nl-NL', {
      style: 'currency',
      currency: 'EUR',
    }).format(workOrder.total_including_btw)

    const emailHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              color: #333;
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
            }
            .header {
              background-color: #2563eb;
              color: white;
              padding: 20px;
              text-align: center;
              border-radius: 5px 5px 0 0;
            }
            .content {
              background-color: #f9fafb;
              padding: 30px;
              border: 1px solid #e5e7eb;
              border-radius: 0 0 5px 5px;
            }
            .invoice-details {
              background-color: white;
              padding: 15px;
              border-radius: 5px;
              margin: 20px 0;
              border: 1px solid #e5e7eb;
            }
            .invoice-number {
              font-size: 24px;
              font-weight: bold;
              color: #1e40af;
              margin-bottom: 10px;
            }
            .amount {
              font-size: 20px;
              font-weight: bold;
              color: #059669;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              padding-top: 20px;
              border-top: 1px solid #e5e7eb;
              color: #6b7280;
              font-size: 12px;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Nieuwe Factuur</h1>
          </div>
          <div class="content">
            <p>Beste ${clientName},</p>

            <p>Hierbij ontvangt u de factuur voor de werkzaamheden die in week ${weekNumber} van ${year} zijn uitgevoerd voor project <strong>${projectName}</strong>.</p>

            <div class="invoice-details">
              <div class="invoice-number">${invoiceNumber}</div>
              <p><strong>Project:</strong> ${projectName}</p>
              <p><strong>Periode:</strong> Week ${weekNumber} - ${year}</p>
              <p><strong>Totaalbedrag incl. BTW:</strong></p>
              <div class="amount">${totalAmount}</div>
            </div>

            <p>De factuur is als PDF bijlage bij deze email toegevoegd.</p>

            ${customMessage ? `<p>${customMessage}</p>` : ''}

            <p>Voor vragen over deze factuur kunt u contact met ons opnemen.</p>

            <p>Met vriendelijke groet,<br>
            Uw Bedrijf BV</p>
          </div>
          <div class="footer">
            <p>Deze email is automatisch gegenereerd via ons klantportaal.</p>
          </div>
        </body>
      </html>
    `

    // Send email via Resend
    console.log('[send-invoice] Sending email via Resend...')
    const resendResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: SENDER_FROM,
        to: [customerEmail],
        subject: `Factuur ${invoiceNumber} - ${projectName}`,
        html: emailHtml,
        attachments: pdfBase64
          ? [{
              filename: `${invoiceNumber}.pdf`,
              content: pdfBase64,
            }]
          : undefined,
      }),
    })

    const resendData = await resendResponse.json()

    if (!resendResponse.ok) {
      console.error('[send-invoice] Resend API error:', resendData)
      throw new Error(`Failed to send email: ${resendData.message || 'Unknown error'}`)
    }

    console.log('[send-invoice] Email sent successfully:', resendData)

    // Update work order status to indicate invoice was sent
    const { error: updateError } = await supabase.rpc('update_work_order_sent', {
      work_order_id: workOrderId,
      invoice_email: customerEmail,
      invoice_num: invoiceNumber
    })

    if (updateError) {
      console.error('[send-invoice] Error updating work order status:', updateError)
      // Don't throw - email was sent successfully
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Invoice sent successfully',
        emailId: resendData.id,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )
  } catch (error) {
    console.error('[send-invoice] Error:', error)
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      },
    )
  }
})

/* To invoke locally:

  1. Run `supabase start` (see: https://supabase.com/docs/reference/cli/supabase-start)
  2. Make an HTTP request:

  curl -i --location --request POST 'http://127.0.0.1:54321/functions/v1/send-invoice' \
    --header 'Authorization: Bearer YOUR_ANON_KEY' \
    --header 'Content-Type: application/json' \
    --data '{"workOrderId":"uuid-here","customerEmail":"customer@example.com","invoiceNumber":"FACT-2025-0001"}'

*/
