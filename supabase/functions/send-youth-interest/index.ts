import { getCorsHeaders } from '../_shared/cors.ts';
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { verifyRecaptcha } from '../_shared/recaptcha.ts';
import { type YouthInterestRequest, validateYouthInterest, youthInterestEmailHtml } from './email.ts';

/** Who receives the youth team's interest emails. */
const YOUTH_RECIPIENT = 'jugend@nuernberg-renegades.de';

interface EmailData {
  request: YouthInterestRequest & { recaptchaToken: string };
}

/**
 * A parent registers their child for youth trial training → an email to the club. Nothing is stored.
 *
 * It goes to the youth team's own address, not to NOTIFICATION_EMAILS like the other forms.
 */
serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  const json = (body: unknown, status: number) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  try {
    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const { request } = await req.json() as EmailData;

    if (!request?.recaptchaToken) {
      return json({ error: 'Missing reCAPTCHA token' }, 400);
    }

    const invalid = validateYouthInterest(request);
    if (invalid) {
      return json({ error: invalid }, 400);
    }

    if (!(await verifyRecaptcha(request.recaptchaToken))) {
      return json({ error: 'Invalid reCAPTCHA token' }, 400);
    }

    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
    if (!RESEND_API_KEY) {
      throw new Error('Missing required environment variables');
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: 'info@nuernberg-renegades.de',
        to: YOUTH_RECIPIENT,
        // A reply goes straight to the parent instead of back to the club's own address.
        reply_to: request.email.trim(),
        subject: 'Neue Anmeldung zum Jugend-Probetraining',
        html: youthInterestEmailHtml(request),
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(`Failed to send email to ${YOUTH_RECIPIENT}: ${data.message}`);
    }

    return json({ success: true }, 200);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : String(error) }, 500);
  }
});
