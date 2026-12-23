/**
 * TMC Admin: invites a person to the team. Owner only. The link's token is random, only its hash is
 * stored, and it works once, for 7 days, for the invited address. The e-mail is sent here; the link
 * is also returned to the owner in case the message does not arrive.
 */
import { createHash, randomBytes } from 'node:crypto';
import type { Handler, HandlerEvent } from '@netlify/functions';
import { requireOwner } from './_adminAuth';
import { EMAIL_FROM_ADDRESS } from './_postmark';

const PANEL_URL = 'https://admin.tmcstudio.app/';

const MESSAGES = {
  pl: {
    subject: 'Zaproszenie do TMC Admin',
    body: (link: string) => `Masz zaproszenie do panelu TMC Admin.\n\nOtwórz link i zaloguj się na ten adres (przez Google albo hasłem z TMC Studio):\n${link}\n\nLink działa 7 dni i tylko raz.`,
  },
  en: {
    subject: 'Invitation to TMC Admin',
    body: (link: string) => `You are invited to the TMC Admin panel.\n\nOpen the link and sign in with this address (Google or your TMC Studio password):\n${link}\n\nThe link works for 7 days, once.`,
  },
  es: {
    subject: 'Invitación a TMC Admin',
    body: (link: string) => `Tienes una invitación al panel TMC Admin.\n\nAbre el enlace e inicia sesión con esta dirección (Google o tu contraseña de TMC Studio):\n${link}\n\nEl enlace funciona 7 días, una sola vez.`,
  },
};

async function send(to: string, subject: string, text: string): Promise<boolean> {
  const token = process.env.POSTMARK_SERVER_TOKEN;
  if (!token) return false;
  try {
    const response = await fetch('https://api.postmarkapp.com/email', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Postmark-Server-Token': token },
      body: JSON.stringify({
        From: `TMC Admin <${EMAIL_FROM_ADDRESS}>`, To: to, Subject: subject, TextBody: text,
        MessageStream: 'outbound', TrackOpens: false, TrackLinks: 'None',
      }),
      signal: AbortSignal.timeout(8_000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export const handler: Handler = async (event: HandlerEvent) => {
  const request = await requireOwner('admin-invite', event);
  if (!('reply' in request)) return request;
  const { user, reply } = request;

  let input: { email?: unknown; role?: unknown; lang?: unknown };
  try {
    input = JSON.parse(event.body ?? '') ?? {};
  } catch {
    return reply(400, { code: 'invalid-input' });
  }
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const { role } = input;
  if (!email || typeof role !== 'string') return reply(400, { code: 'invalid-input' });

  const token = randomBytes(32).toString('base64url');
  const { error } = await user.rpc('admin_invite', {
    p_email: email, p_role: role, p_token_hash: createHash('sha256').update(token).digest('hex'),
  });
  if (error) {
    if (error.code === '22023') return reply(400, { code: 'invalid-input' });
    console.error(`admin-invite: admin_invite: ${error.code}`);
    return reply(500, { code: 'unavailable' });
  }
  const link = `${PANEL_URL}?invite=${token}`;
  const message = MESSAGES[input.lang === 'en' || input.lang === 'es' ? input.lang : 'pl'];
  return reply(200, { link, sent: await send(email, message.subject, message.body(link)) });
};
