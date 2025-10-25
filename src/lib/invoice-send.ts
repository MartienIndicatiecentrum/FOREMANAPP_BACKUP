/**
 * Invoice Send Handler using Supabase Edge Function
 *
 * Sends invoice emails via Supabase Edge Function which calls Resend API server-side.
 * This avoids CORS issues and keeps API keys secure.
 */

import { supabase } from '@/integrations/supabase/client';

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
    console.log('[InvoiceSend] Starting invoice send via Edge Function...', {
      workOrderId,
      customerEmail,
      invoiceNumber
    });

    // 🧪 TEST MODE: Skip session check for testing
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      console.log('[InvoiceSend] TEST MODE: No session found, continuing anyway...');
      // In test mode, we'll continue without a session
    }

    // Call Supabase Edge Function to send invoice
    // The Edge Function will handle Resend API call server-side
    const { data, error } = await supabase.functions.invoke('send-invoice', {
      body: {
        workOrderId,
        customerEmail,
        invoiceNumber,
        customMessage
      }
    });

    if (error) {
      console.error('[InvoiceSend] Edge Function error:', error);
      throw new Error(error.message || 'Failed to invoke send-invoice function');
    }

    if (!data || !data.success) {
      throw new Error(data?.error || 'Failed to send invoice');
    }

    console.log('[InvoiceSend] Email sent successfully via Edge Function');

    return {
      success: true,
      message: 'Invoice sent successfully via Resend',
      emailId: data.emailId
    };

  } catch (error: any) {
    console.error('[InvoiceSend] Error:', error);
    return {
      success: false,
      error: error.message || 'Unknown error occurred'
    };
  }
}
