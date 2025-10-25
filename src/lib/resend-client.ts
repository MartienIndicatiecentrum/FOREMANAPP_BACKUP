/**
 * Resend Email Client
 *
 * Official email provider for voormanapp using verified domain:
 * info@updates.voormanapp.uk
 */

import { Resend } from 'resend';

interface ResendResponse {
  success: boolean;
  data?: any;
  error?: string;
}

interface EmailParams {
  to: string;
  subject: string;
  html: string;
  attachments?: Array<{
    filename: string;
    content: Buffer | string;
  }>;
}

/**
 * Send email via Resend API
 */
export async function sendResendEmail(params: EmailParams): Promise<ResendResponse> {
  const { to, subject, html, attachments } = params;

  try {
    // Get credentials from environment
    const apiKey = import.meta.env.VITE_RESEND_API_KEY;
    const fromEmail = import.meta.env.VITE_RESEND_FROM_EMAIL || 'info@updates.voormanapp.uk';
    const fromName = import.meta.env.VITE_RESEND_FROM_NAME || 'Voormanapp';

    if (!apiKey) {
      throw new Error('Resend API key not configured (VITE_RESEND_API_KEY)');
    }

    console.log('📧 Sending email via Resend...');
    console.log('To:', to);
    console.log('Subject:', subject);
    console.log('From:', `${fromName} <${fromEmail}>`);

    // Initialize Resend client
    const resend = new Resend(apiKey);

    // Send email
    const result = await resend.emails.send({
      from: `${fromName} <${fromEmail}>`,
      to: [to],
      subject: subject,
      html: html,
      ...(attachments && attachments.length > 0 && {
        attachments: attachments.map(att => ({
          filename: att.filename,
          content: att.content
        }))
      })
    });

    // Check for errors in result
    if (result.error) {
      console.error('❌ Resend API error:', result.error);
      throw new Error(result.error.message || 'Failed to send email via Resend');
    }

    console.log('✅ Email sent successfully:', result.data);

    return {
      success: true,
      data: result.data
    };

  } catch (error: any) {
    console.error('❌ Error sending email via Resend:', error);
    return {
      success: false,
      error: error.message || 'Unknown error occurred'
    };
  }
}
