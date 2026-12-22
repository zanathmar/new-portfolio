'use server';

import { headers } from 'next/headers';

// Best-effort per-instance limit. Only use the platform-provided address on Vercel.
const windowMs = 10 * 60 * 1000;
const senders = new Map<string, { count: number; expires: number }>();

function allowSubmission(client: string) {
  const now = Date.now();
  const current = senders.get(client);
  if (current && current.expires > now) {
    if (current.count >= 3) return false;
    current.count++;
    return true;
  }

  for (const [key, entry] of senders) {
    if (entry.expires <= now) senders.delete(key);
  }
  if (senders.size >= 1000) return false;
  senders.set(client, { count: 1, expires: now + windowMs });
  return true;
}

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

interface SendContactEmailParams {
  name: string;
  email: string;
  message: string;
  website?: string;
}

interface SendContactEmailResult {
  success: boolean;
  message: string;
}

export async function sendContactEmail(
  data: SendContactEmailParams
): Promise<SendContactEmailResult> {
  if (typeof data?.name !== 'string' || typeof data.email !== 'string' ||
      typeof data.message !== 'string' || (data.website != null && typeof data.website !== 'string')) {
    return { success: false, message: 'Please check the form fields and try again.' };
  }
  const { name, email, message, website } = data;

  // 1. Honeypot check: Bots fill hidden inputs automatically
  if (website && website.trim().length > 0) {
    // Return success silently to discard bot traffic without burning quota
    return { success: true, message: 'Message sent successfully!' };
  }

  // 2. Server-side validation
  const cleanName = (name || '').trim();
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanMessage = (message || '').trim();

  if (/[\r\n]/.test(cleanName) || cleanName.length < 2 || cleanName.length > 100) {
    return { success: false, message: 'Please provide a valid name (2–100 characters).' };
  }

  const emailRegex = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/;
  if (!cleanEmail || !emailRegex.test(cleanEmail) || cleanEmail.length > 254) {
    return { success: false, message: 'Please provide a valid email address.' };
  }

  if (!cleanMessage || cleanMessage.length < 5 || cleanMessage.length > 5000) {
    return { success: false, message: 'Please enter a message between 5 and 5,000 characters.' };
  }

  const client = process.env.VERCEL === '1' ? (await headers()).get('x-vercel-forwarded-for') : null;
  if (!allowSubmission(client || 'local')) {
    return { success: false, message: 'Too many messages. Please try again in 10 minutes or email me directly.' };
  }

  const resendApiKey = process.env.RESEND_API_KEY;
  const toEmail = process.env.CONTACT_EMAIL || 'izzanathmar.m@gmail.com';
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'Portfolio Contact <onboarding@resend.dev>';

  if (!resendApiKey) {
    return { success: false, message: 'The contact form is unavailable. Please email me directly.' };
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: cleanEmail,
        subject: `New Portfolio Message from ${cleanName}`,
        text: `Name: ${cleanName}\nEmail: ${cleanEmail}\n\nMessage:\n${cleanMessage}`,
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 2px solid #000; border-radius: 12px; background: #fff;">
            <h2 style="margin-top: 0; color: #000; border-bottom: 2px solid #000; padding-bottom: 12px;">New Contact Form Message</h2>
            <p style="margin: 8px 0;"><strong>Name:</strong> ${escapeHtml(cleanName)}</p>
            <p style="margin: 8px 0;"><strong>Email:</strong> <a href="mailto:${escapeHtml(cleanEmail)}">${escapeHtml(cleanEmail)}</a></p>
            <div style="margin-top: 20px; padding: 16px; background: #f5f5f5; border-radius: 8px; border-left: 4px solid #000;">
              <p style="margin: 0; white-space: pre-wrap; line-height: 1.6; color: #1a1a1a;">${escapeHtml(cleanMessage)}</p>
            </div>
          </div>
        `,
      }),
    });

    if (!response.ok) {
      console.error('[Contact Action] Resend returned HTTP', response.status);
      return { success: false, message: 'Unable to send. Please try again or email me directly.' };
    }

    return { success: true, message: 'Message sent successfully! I will get back to you soon.' };
  } catch {
    return { success: false, message: 'Unable to send. Please try again or email me directly.' };
  }
}
