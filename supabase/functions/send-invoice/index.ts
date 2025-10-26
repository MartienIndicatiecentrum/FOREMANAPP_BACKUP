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

    // Fetch work order details using separate queries for better error handling
    console.log('[send-invoice] Fetching work order details for ID:', workOrderId)
    
    // First, get the work order
    const { data: workOrderData, error: workOrderError } = await supabase
      .from('work_orders')
      .select(`
        id,
        work_order_number,
        total_costs,
        btw_percentage,
        btw_amount,
        total_including_btw,
        weekly_statement_id
      `)
      .eq('id', workOrderId)
      .single()

    console.log('[send-invoice] Work order query result:', { workOrderData, workOrderError })

    if (workOrderError) {
      console.error('[send-invoice] Error fetching work order:', workOrderError)
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: `Failed to fetch work order: ${workOrderError.message}`,
          debug: { workOrderId, workOrderError }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 },
      )
    }

    if (!workOrderData) {
      console.log('[send-invoice] No work order found for ID:', workOrderId)
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Work order not found',
          debug: { workOrderId, workOrderData }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 404 },
      )
    }

    // Get the weekly statement
    const { data: weeklyStatementData, error: weeklyStatementError } = await supabase
      .from('weekly_statements')
      .select(`
        id,
        week_number,
        year,
        project_id
      `)
      .eq('id', workOrderData.weekly_statement_id)
      .single()

    console.log('[send-invoice] Weekly statement query result:', { weeklyStatementData, weeklyStatementError })

    if (weeklyStatementError) {
      console.error('[send-invoice] Error fetching weekly statement:', weeklyStatementError)
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: `Failed to fetch weekly statement: ${weeklyStatementError.message}`,
          debug: { workOrderId, weeklyStatementError }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 },
      )
    }

    // Get the project
    const { data: projectData, error: projectError } = await supabase
      .from('projects')
      .select(`
        id,
        name,
        client_id
      `)
      .eq('id', weeklyStatementData.project_id)
      .single()

    console.log('[send-invoice] Project query result:', { projectData, projectError })

    if (projectError) {
      console.error('[send-invoice] Error fetching project:', projectError)
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: `Failed to fetch project: ${projectError.message}`,
          debug: { workOrderId, projectError }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 },
      )
    }

    // Get the client
    const { data: clientData, error: clientError } = await supabase
      .from('clients')
      .select(`
        id,
        name
      `)
      .eq('id', projectData.client_id)
      .single()

    console.log('[send-invoice] Client query result:', { clientData, clientError })

    if (clientError) {
      console.error('[send-invoice] Error fetching client:', clientError)
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: `Failed to fetch client: ${clientError.message}`,
          debug: { workOrderId, clientError }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 },
      )
    }

    console.log('[send-invoice] All data fetched successfully')

    // Extract data from the separate queries
    const workOrder = workOrderData
    const projectName = projectData?.name || 'Onbekend Project'
    const clientName = clientData?.name || 'Onbekend Klant'
    const weekNumber = weeklyStatementData?.week_number || 0
    const year = weeklyStatementData?.year || new Date().getFullYear()

    console.log('[send-invoice] Extracted data:', {
      projectName,
      clientName,
      weekNumber,
      year,
      workOrderNumber: workOrder.work_order_number
    })

    // Format currency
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
            .content {
              background-color: #f8f9fa;
              padding: 30px;
              border-radius: 8px;
              margin-bottom: 20px;
            }
            .footer {
              background-color: #fff;
              padding: 15px;
              border-top: 1px solid #ddd;
              font-size: 14px;
              color: #666;
              text-align: center;
            }
            h1 {
              color: #2c3e50;
              margin-bottom: 20px;
            }
          </style>
        </head>
        <body>
          <div class="content">
            <h1>Factuur ${invoiceNumber}</h1>
            <p>Beste ${clientName},</p>
            <p>Hierbij ontvangt u de factuur voor de werkzaamheden uitgevoerd in week ${weekNumber} van ${year} voor project "${projectName}".</p>
            <p>De factuur is als PDF bijgevoegd bij deze email.</p>
            ${customMessage ? `<p><em>${customMessage}</em></p>` : ''}
            <p>Met vriendelijke groet,<br>Uw Bedrijf BV</p>
          </div>

          <div class="footer">
            <p>Deze factuur is automatisch gegenereerd door het BouwApp systeem.</p>
            <p>Voor vragen kunt u contact opnemen met ons kantoor.</p>
          </div>
        </body>
      </html>
    `

    console.log('[send-invoice] Sending email via Resend...')

    // Send email via Resend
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

    if (!resendResponse.ok) {
      const errorText = await resendResponse.text()
      console.error('[send-invoice] Resend API error:', errorText)
      throw new Error(`Resend API error: ${resendResponse.status} ${errorText}`)
    }

    const resendData = await resendResponse.json()
    console.log('[send-invoice] Email sent successfully:', resendData)

    // Update work order status in database
    console.log('[send-invoice] Updating work order status...')
    const { error: updateError } = await supabase
      .from('work_orders')
      .update({
        status: 'INVOICED',
        invoice_sent_at: new Date().toISOString(),
        invoice_sent_to_email: customerEmail,
        invoice_number: invoiceNumber,
        updated_at: new Date().toISOString()
      })
      .eq('id', workOrderId)

    if (updateError) {
      console.error('[send-invoice] Error updating work order:', updateError)
      // Don't throw here - email was sent successfully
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
        error: error.message || 'Unknown error occurred',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      },
    )
  }
})