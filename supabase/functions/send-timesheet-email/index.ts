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
    // Get Resend API key from environment - check both possible variable names
    const resendApiKey = Deno.env.get('RESEND_API_KEY') || Deno.env.get('Resend_email')
    if (!resendApiKey) {
      throw new Error('RESEND_API_KEY or Resend_email is not set in Supabase secrets')
    }

    const resend = new Resend(resendApiKey)

    // Parse request body
    const { to, timesheetData, pdfBase64 } = await req.json()

    if (!to || !timesheetData) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: to, timesheetData' }),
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

    // Format email content
    const emailHtml = `
      <h2>Dagstaat - ${timesheetData.date}</h2>

      <h3>Project Informatie</h3>
      <p>
        <strong>Klant:</strong> ${timesheetData.client}<br/>
        <strong>Project:</strong> ${timesheetData.project}<br/>
        <strong>Locatie:</strong> ${timesheetData.location}<br/>
        <strong>Datum:</strong> ${timesheetData.date}<br/>
        <strong>Status:</strong> ${timesheetData.status}
      </p>

      <h3>Medewerkers (${timesheetData.workers?.length || 0})</h3>
      ${timesheetData.workers?.map((worker: any, idx: number) => `
        <div style="margin-bottom: 15px; padding: 10px; border: 1px solid #e5e7eb; border-radius: 5px;">
          <p><strong>${idx + 1}. ${worker.name}</strong> - ${worker.function}</p>
          <p>Uren: ${worker.hours}u | Pauze: ${worker.break} min</p>
          ${worker.overtime ? `<p style="color: #d97706;">Overuren: ${worker.overtime}</p>` : ''}
          ${worker.notes ? `<p><em>${worker.notes}</em></p>` : ''}
        </div>
      `).join('') || '<p>Geen medewerkers</p>'}

      ${timesheetData.equipment?.length > 0 ? `
        <h3>Materieel (${timesheetData.equipment.length})</h3>
        ${timesheetData.equipment.map((item: any, idx: number) => `
          <div style="margin-bottom: 10px; padding: 10px; border: 1px solid #e5e7eb; border-radius: 5px;">
            <p><strong>${idx + 1}. ${item.name}</strong></p>
            <p>Uren: ${item.hours || 0}u | Dagen: ${item.days || 0}d</p>
          </div>
        `).join('')}
      ` : ''}

      ${timesheetData.notes ? `
        <h3>Opmerkingen</h3>
        <p>${timesheetData.notes}</p>
      ` : ''}

      <hr style="margin: 20px 0;"/>
      <p style="color: #6b7280; font-size: 12px;">
        Dit is een automatisch gegenereerde email van het ForemanApp systeem.
      </p>
    `

    // Prepare attachments
    const attachments = []
    if (pdfBase64) {
      attachments.push({
        filename: `dagstaat_${timesheetData.date}.pdf`,
        content: pdfBase64,
      })
    }

    // Send email via Resend (batch support)
    const data = await resend.emails.send({
      from: 'ForemanApp Dagstaat <dagstaat@xrsimulations.eu>',
      to: recipients,
      subject: `Dagstaat - ${timesheetData.date} - ${timesheetData.project}`,
      html: emailHtml,
      attachments: attachments.length > 0 ? attachments : undefined,
      // Additional headers for better deliverability
      headers: {
        'X-Entity-Ref-ID': `timesheet-${timesheetData.date}`,
        'X-Mailer': 'ForemanApp v1.0',
      },
      // Add plain text version for better spam score
      text: `
Dagstaat - ${timesheetData.date}

Project Informatie:
Klant: ${timesheetData.client}
Project: ${timesheetData.project}
Locatie: ${timesheetData.location}
Status: ${timesheetData.status}

${timesheetData.notes ? `Opmerkingen: ${timesheetData.notes}` : ''}

Zie bijlage voor volledige dagstaat.

---
Dit is een automatisch gegenereerde email van het ForemanApp systeem.
      `.trim(),
    })

    return new Response(
      JSON.stringify({ success: true, data }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )
  } catch (error) {
    console.error('Error sending email:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    )
  }
})
