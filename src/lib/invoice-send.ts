/**
 * Invoice Send Handler using Direct Resend API
 *
 * Sends invoice emails directly via Resend API from frontend.
 * This bypasses Edge Function issues and provides immediate feedback.
 */

import { supabase } from '@/integrations/supabase/client';
import { generatePDFBlob } from './pdf-utils';
import { createElement } from 'react';
import WorkOrderPDF from '@/components/pdf/WorkOrderPDF';

interface InvoiceSendParams {
  workOrderId: string;
  customerEmail: string;
  invoiceNumber: string;
  customMessage?: string;
}

interface InvoiceSendResult {
  success: boolean;
  message?: string;
  error?: string;
  emailId?: string;
}

export async function sendInvoice(
  params: InvoiceSendParams
): Promise<InvoiceSendResult> {
  const { workOrderId, customerEmail, invoiceNumber, customMessage } = params;

  try {
    console.log('[InvoiceSend] Starting invoice send via direct Resend API...', {
      workOrderId,
      customerEmail,
      invoiceNumber
    });

    // Fetch work order details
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
      .single();

    if (workOrderError) {
      console.error('[InvoiceSend] Error fetching work order:', workOrderError);
      throw new Error(`Failed to fetch work order: ${workOrderError.message}`);
    }

    if (!workOrderData) {
      throw new Error('Work order not found');
    }

    // Get the weekly statement
    const { data: weeklyStatementData, error: weeklyStatementError } = await supabase
      .from('weekly_statements')
      .select(`
        id,
        week_number,
        year,
        week_start,
        week_end,
        total_hours,
        total_staff_costs,
        total_machine_costs,
        project_id
      `)
      .eq('id', workOrderData.weekly_statement_id)
      .single();

    if (weeklyStatementError) {
      console.error('[InvoiceSend] Error fetching weekly statement:', weeklyStatementError);
      throw new Error(`Failed to fetch weekly statement: ${weeklyStatementError.message}`);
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
      .single();

    if (projectError) {
      console.error('[InvoiceSend] Error fetching project:', projectError);
      throw new Error(`Failed to fetch project: ${projectError.message}`);
    }

    // Get the client
    const { data: clientData, error: clientError } = await supabase
      .from('clients')
      .select(`
        id,
        name
      `)
      .eq('id', projectData.client_id)
      .single();

    if (clientError) {
      console.error('[InvoiceSend] Error fetching client:', clientError);
      throw new Error(`Failed to fetch client: ${clientError.message}`);
    }

    // Extract data
    const projectName = projectData?.name || 'Onbekend Project';
    const clientName = clientData?.name || 'Onbekend Klant';
    const weekNumber = weeklyStatementData?.week_number || 0;
    const year = weeklyStatementData?.year || new Date().getFullYear();

    // Recalculate totals from weekly statement (same logic as frontend)
    const staffCosts = weeklyStatementData?.total_staff_costs || 0;
    const machineCosts = weeklyStatementData?.total_machine_costs || 0;
    const subtotal = staffCosts + machineCosts;
    const btwPercentage = workOrderData.btw_percentage || 21;
    
    // ALWAYS recalculate from source data (weekly statement)
    const totalCosts = Math.round(subtotal * 100) / 100;
    const btwAmount = Math.round(totalCosts * (btwPercentage / 100) * 100) / 100;
    const totalInclBtw = Math.round((totalCosts + btwAmount) * 100) / 100;
    
    console.log('[InvoiceSend] Recalculated amounts:', {
      staffCosts,
      machineCosts,
      subtotal,
      btwPercentage,
      totalCosts,
      btwAmount,
      totalInclBtw
    });

    // Format currency using recalculated amounts
    const totalAmount = new Intl.NumberFormat('nl-NL', {
      style: 'currency',
      currency: 'EUR',
    }).format(totalInclBtw);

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
    `;

    console.log('[InvoiceSend] Generating PDF attachment...');

    // Generate PDF attachment
    let pdfBase64: string | undefined;
    try {
      // Fetch client details for PDF (only existing columns)
      const { data: rawClientData, error: clientError } = await supabase
        .from('clients')
        .select('name, address, kvk')
        .eq('id', projectData.client_id)
        .single();

      if (clientError) {
        console.warn('[InvoiceSend] Could not fetch client details for PDF:', clientError);
      }

      // Add missing fields with defaults (these will be added to DB schema later)
      const clientData = rawClientData ? {
        ...rawClientData,
        postal_code: '0000 AA',  // TODO: Add postal_code column to clients table
        city: 'Onbekend',         // TODO: Add city column to clients table
        btw_number: rawClientData?.kvk ? `NL${rawClientData.kvk}B01` : 'NL000000000B00'  // Generate from KVK or use default
      } : null;

      // Company data (you might want to move this to a settings table)
      const companyData = {
        name: 'Uw Bedrijf BV',
        address: 'Straatnaam 123',
        postal_code: '1234 AB',
        city: 'Amsterdam',
        phone: '+31 20 123 4567',
        email: 'info@uwbedrijf.nl',
        kvk: '12345678',
        btw_number: 'NL123456789B01',
        iban: 'NL12 BANK 0123 4567 89',
      };

      // Create PDF component using createElement with recalculated amounts
      const pdfComponent = createElement(WorkOrderPDF, {
        workOrder: { 
          ...workOrderData, 
          work_order_number: invoiceNumber,
          total_costs: totalCosts,
          btw_amount: btwAmount,
          total_including_btw: totalInclBtw,
          sent_at: null,
          approved_at: new Date().toISOString(),
          rejected_at: null,
          created_at: workOrderData.created_at || new Date().toISOString()
        },
        weeklyStatement: {
          week_number: weekNumber,
          year: year,
          week_start: weeklyStatementData.week_start || new Date().toISOString(),
          week_end: weeklyStatementData.week_end || new Date().toISOString(),
          total_hours: weeklyStatementData.total_hours || 0,
          total_staff_costs: staffCosts,
          total_machine_costs: machineCosts,
        },
        project: {
          name: projectName,
          location: projectData.location || 'Onbekend'
        },
        client: clientData || {
          name: clientName,
          address: 'Onbekend',
          postal_code: '0000 AA',
          city: 'Onbekend',
          kvk: '00000000',
          btw_number: 'NL000000000B00'
        },
        company: companyData,
        isInvoice: true
      });

      // Generate PDF blob
      const pdfBlob = await generatePDFBlob(pdfComponent);
      
      // Convert to base64 for email attachment
      const arrayBuffer = await pdfBlob.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      const binaryString = Array.from(uint8Array, byte => String.fromCharCode(byte)).join('');
      pdfBase64 = btoa(binaryString);

      console.log('[InvoiceSend] PDF generated successfully, size:', pdfBlob.size, 'bytes');
    } catch (pdfError) {
      console.error('[InvoiceSend] Error generating PDF:', pdfError);
      console.warn('[InvoiceSend] Continuing without PDF attachment...');
    }

    console.log('[InvoiceSend] Sending email via Supabase Edge Function...');

    // Call Supabase Edge Function to send invoice via Resend
    const { data: invoiceResponse, error: invoiceError } = await supabase.functions.invoke('send-invoice', {
      body: {
        workOrderId,
        customerEmail,
        invoiceNumber,
        customMessage,
        pdfBase64  // PDF attachment (base64 encoded)
      }
    });

    if (invoiceError) {
      console.error('[InvoiceSend] Edge Function error:', invoiceError);
      throw new Error(`Failed to send invoice: ${invoiceError.message}`);
    }

    if (!invoiceResponse?.success) {
      console.error('[InvoiceSend] Invoice send failed:', invoiceResponse);
      throw new Error(invoiceResponse?.error || 'Failed to send invoice');
    }

    console.log('[InvoiceSend] Invoice sent successfully via Edge Function:', invoiceResponse);

    // Update work order status in database
    console.log('[InvoiceSend] Updating work order status...');
    const { error: updateError } = await supabase
      .from('work_orders')
      .update({
        status: 'INVOICED',
        invoice_sent_at: new Date().toISOString(),
        invoice_sent_to_email: customerEmail,
        invoice_number: invoiceNumber,
        updated_at: new Date().toISOString()
      })
      .eq('id', workOrderId);

    if (updateError) {
      console.error('[InvoiceSend] Error updating work order:', updateError);
      // Don't throw here - email was sent successfully
    }

    return {
      success: true,
      message: `Invoice sent successfully via Resend${pdfBase64 ? ' with PDF attachment' : ''}`,
      emailId: invoiceResponse.emailId
    };

  } catch (error: any) {
    console.error('[InvoiceSend] Error:', error);
    return {
      success: false,
      error: error.message || 'Unknown error occurred'
    };
  }
}
