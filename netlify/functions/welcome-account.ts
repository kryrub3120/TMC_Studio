/**
 * Netlify Function: welcome a new account.
 *
 * Once per account: records which terms were accepted and when (auth app_metadata, which
 * only the service role can write) and sends the welcome e-mail with the terms attached.
 * Works the same for Google, password and sign-in-link accounts. Transactional only.
 */

import type { Handler, HandlerEvent } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';
import { LEGAL_VERSION } from '../../packages/ui/src/legal-details';
import { WELCOME_SINCE } from '../../packages/ui/src/welcome-account';
import { verifyAuth, AuthError } from './_auth';
import { sendWelcomeAccountEmail } from './_accountEmails';
import { getCorsHeaders, handlePreflight } from './_cors';
import { isEmailLanguage, siteFromOrigin } from './_postmark';

/** An account older than this is not "new": a late first sign-in gets no e-mail. */
const MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;

export const handler: Handler = async (event: HandlerEvent) => {
  const origin = typeof event.headers.origin === 'string' ? event.headers.origin : undefined;
  const cors = getCorsHeaders(origin);
  if (!cors) return { statusCode: 403, body: JSON.stringify({ error: 'Origin not allowed' }) };
  const preflight = handlePreflight(event);
  if (preflight) return preflight;
  if (event.httpMethod !== 'POST') return { statusCode: 405, ...cors, body: JSON.stringify({ error: 'Method not allowed' }) };

  const reply = (statusCode: number, body: Record<string, unknown>) => ({ statusCode, ...cors, body: JSON.stringify(body) });

  try {
    const auth = await verifyAuth(event.headers.authorization);
    const admin = createClient(process.env.SUPABASE_URL || '', process.env.SUPABASE_SERVICE_ROLE_KEY || '');
    const { data, error } = await admin.auth.admin.getUserById(auth.id);
    if (error || !data.user) throw error ?? new Error('User not found');
    const user = data.user;

    const created = Date.parse(user.created_at);
    if (
      !user.email || !user.email_confirmed_at || user.app_metadata?.welcomed_at
      || !(created >= Date.parse(WELCOME_SINCE)) || Date.now() - created > MAX_AGE_MS
    ) {
      return reply(200, { sent: false });
    }

    // Claim before sending, so that a second tab does not send a second e-mail.
    const record = async (welcomedAt: string | null) => {
      const { error: updateError } = await admin.auth.admin.updateUserById(user.id, {
        app_metadata: { terms_version: LEGAL_VERSION, terms_accepted_at: user.created_at, welcomed_at: welcomedAt },
      });
      if (updateError) throw updateError;
    };
    await record(new Date().toISOString());

    let asked: unknown;
    try {
      asked = JSON.parse(event.body || '{}').locale;
    } catch {
      asked = undefined;
    }
    const saved = user.user_metadata?.locale;
    const language = isEmailLanguage(saved) ? saved : isEmailLanguage(asked) ? asked : 'en';

    const sent = await sendWelcomeAccountEmail(user.email, language, siteFromOrigin(origin));
    if (!sent) await record(null); // tried again at the next sign-in
    return reply(200, { sent });
  } catch (error) {
    if (error instanceof AuthError) return reply(error.statusCode, { error: error.message });
    console.error('Welcome account error:', error instanceof Error ? error.message : error);
    return reply(500, { error: 'Failed' });
  }
};
