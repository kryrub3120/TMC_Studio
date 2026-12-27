/**
 * TMC Admin: offers as PDF, sent by e-mail. Main admin only.
 *
 * One click sends one e-mail: the offer is claimed in the database before anything leaves. When the
 * e-mail service does not answer, the offer stays "unknown" until the owner has looked there. A sent
 * offer and its file never change.
 */
import type { Handler, HandlerEvent } from '@netlify/functions';
import { requireOwner } from './_adminAuth';
import { dateText, fileName, offerMail, offerPdf, type Offer, type Signature } from './_offerPdf';
import { TEMPLATES } from './_offerTexts';
import { EMAIL_FROM_ADDRESS } from './_postmark';

const REPLY_TO = 'support@tacticsmadeclear.store';

export const DEFAULT_SIGNATURE: Signature = {
  names: { pl: 'dr Krystian Rubajczyk', en: 'Krystian Rubajczyk, PhD', es: 'Dr. Krystian Rubajczyk' },
  line: 'Tactics Made Clear',
  phone: '+48 697 319 807',
  email: REPLY_TO,
};

/** The club offer describes club features that are not released yet. */
export const NOT_YET = new Set(['klub']);

class Invalid extends Error {}

const str = (value: unknown, max: number, required = true): string => {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) throw new Invalid();
  return value.trim();
};
const whole = (value: unknown, min: number, max: number): number => {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) throw new Invalid();
  return value;
};
const oneOf = <T extends string>(value: unknown, list: readonly T[]): T => {
  if (!list.includes(value as T)) throw new Invalid();
  return value as T;
};
const day = (value: unknown): string => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) throw new Invalid();
  return value;
};

export function parseOffer(input: unknown): Offer {
  const o = (input ?? {}) as Record<string, unknown>;
  const email = str(o.email, 254).toLowerCase();
  // One person per offer: no lists, no display names.
  if (!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(email)) throw new Invalid();
  if (!Array.isArray(o.points) || o.points.length !== 4 || !o.points.some((p) => p === true)) throw new Invalid();
  const from = day(o.from);
  const until = day(o.until);
  if (until < from) throw new Invalid();
  return {
    template: oneOf(o.template, ['klub', 'team', 'szkol'] as const),
    lang: oneOf(o.lang, ['pl', 'en', 'es'] as const),
    club: str(o.club, 80),
    contact: str(o.contact, 60, false),
    email,
    price: whole(o.price, 1, 1_000_000),
    currency: oneOf(o.currency, ['PLN', 'EUR', 'USD'] as const),
    vat: oneOf(o.vat, ['br', 'ne'] as const),
    from,
    until,
    // The first page has room for about this much.
    intro: str(o.intro, 420),
    points: o.points.map((p) => p === true),
    teams: whole(o.teams, 0, 999),
    coaches: whole(o.coaches, 0, 999),
  };
}

function parseSignature(input: unknown): Signature {
  const s = (input ?? {}) as { names?: Record<string, unknown>; line?: unknown; phone?: unknown; email?: unknown };
  return {
    names: { pl: str(s.names?.pl, 60), en: str(s.names?.en, 60), es: str(s.names?.es, 60) },
    line: str(s.line, 60),
    phone: str(s.phone, 30),
    email: str(s.email, 100),
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const idOf = (value: unknown) => {
  if (typeof value !== 'string' || !UUID.test(value)) throw new Invalid();
  return value;
};

export const handler: Handler = async (event: HandlerEvent) => {
  const request = await requireOwner('admin-offers', event);
  if (!('reply' in request)) return request;
  const { service: db, reply } = request;
  const fail = (step: string, error: { code?: string; message?: string } | null) => {
    console.error(`admin-offers: ${step}: ${error?.code ?? error?.message ?? 'unknown'}`);
    return reply(500, { code: 'unavailable' });
  };

  const signature = async (): Promise<Signature> => {
    const { data, error } = await db.from('offer_signatures').select('data').order('id', { ascending: false }).limit(1);
    if (error) throw new Error('signature');
    return (data?.[0]?.data as Signature | undefined) ?? DEFAULT_SIGNATURE;
  };

  try {
    const input = JSON.parse(event.body ?? '{}') as Record<string, unknown>;
    switch (input.action) {
      case 'list': {
        const { data, error } = await db.from('offers').select('id,data,status,created_at,sent_at')
          .order('created_at', { ascending: false }).limit(50);
        if (error) return fail('list', error);
        const templates = Object.fromEntries(Object.entries(TEMPLATES).map(([id, t]) =>
          [id, { intro: t.w, points: Object.fromEntries(Object.entries(t.p).map(([l, p]) => [l, p.map(([name]) => name)])) }]));
        return reply(200, { offers: data ?? [], signature: await signature(), templates, blocked: [...NOT_YET] });
      }
      case 'signature': {
        const { error } = await db.from('offer_signatures').insert({ data: parseSignature(input.signature) });
        return error ? fail('signature', error) : reply(200, {});
      }
      case 'preview': {
        const offer = parseOffer(input.offer);
        const mail = offerMail(offer, await signature());
        const pdf = await offerPdf(offer, await signature());
        return reply(200, { pdf: Buffer.from(pdf).toString('base64'), file: fileName(offer), subject: mail.subject, text: mail.text });
      }
      case 'save': {
        const offer = parseOffer(input.offer);
        const row = { data: offer, updated_at: new Date().toISOString() };
        const query = input.id
          ? db.from('offers').update(row).eq('id', idOf(input.id)).eq('status', 'draft')
          : db.from('offers').insert(row);
        const { data, error } = await query.select('id');
        if (error) return fail('save', error);
        return data?.length ? reply(200, { id: data[0]!.id }) : reply(409, { code: 'conflict' });
      }
      case 'delete': {
        const { error } = await db.from('offers').delete().eq('id', idOf(input.id)).eq('status', 'draft');
        return error ? fail('delete', error) : reply(200, {});
      }
      case 'file': {
        const { data, error } = await db.from('offers').select('pdf_path').eq('id', idOf(input.id)).maybeSingle();
        if (error || !data?.pdf_path) return fail('file', error);
        const file = await db.storage.from('offers').download(data.pdf_path as string);
        if (file.error) return fail('download', file.error);
        return reply(200, { pdf: Buffer.from(await file.data.arrayBuffer()).toString('base64'), file: (data.pdf_path as string).split('/')[1] });
      }
      // After looking in the e-mail service: it went out, or it did not and may be sent again.
      case 'resolve': {
        const sent = input.sent === true;
        const { data, error } = await db.from('offers')
          .update({ status: sent ? 'sent' : 'draft', ...(sent ? { sent_at: new Date().toISOString() } : {}) })
          .eq('id', idOf(input.id)).in('status', ['unknown', 'sending']).select('id');
        if (error) return fail('resolve', error);
        return data?.length ? reply(200, {}) : reply(409, { code: 'conflict' });
      }
      case 'send': {
        const id = idOf(input.id);
        const token = process.env.POSTMARK_SERVER_TOKEN;
        if (!token) return reply(503, { code: 'not-configured' });
        const found = await db.from('offers').select('data,status').eq('id', id).maybeSingle();
        if (found.error || !found.data) return fail('read', found.error);
        if (found.data.status === 'sent') return reply(409, { code: 'already-sent' });
        const offer = parseOffer(found.data.data);
        if (NOT_YET.has(offer.template)) return reply(400, { code: 'not-yet' });
        if (offer.until < new Date().toISOString().slice(0, 10)) return reply(400, { code: 'expired' });
        // The claim: of two clicks only one gets the row.
        const claim = await db.from('offers').update({ status: 'sending', updated_at: new Date().toISOString() })
          .eq('id', id).eq('status', 'draft').select('id');
        if (claim.error) return fail('claim', claim.error);
        if (!claim.data?.length) return reply(409, { code: 'conflict' });
        const release = () => db.from('offers').update({ status: 'draft' }).eq('id', id);

        const signed = await signature();
        let path: string;
        let content: string;
        try {
          const pdf = await offerPdf(offer, signed);
          path = `${id}/${fileName(offer)}`;
          content = Buffer.from(pdf).toString('base64');
          const stored = await db.storage.from('offers').upload(path, pdf, { contentType: 'application/pdf', upsert: true });
          if (stored.error) throw new Error('storage');
        } catch (error) {
          await release();
          return fail('file', error as Error);
        }
        const mail = offerMail(offer, signed);
        let response: Response;
        try {
          response = await fetch('https://api.postmarkapp.com/email', {
            method: 'POST',
            headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Postmark-Server-Token': token },
            body: JSON.stringify({
              From: `Tactics Made Clear <${EMAIL_FROM_ADDRESS}>`, ReplyTo: REPLY_TO, To: offer.email,
              Subject: mail.subject, TextBody: mail.text, HtmlBody: mail.html,
              Attachments: [{ Name: path.split('/')[1], Content: content, ContentType: 'application/pdf' }],
              MessageStream: 'outbound', TrackOpens: false, TrackLinks: 'None',
            }),
            signal: AbortSignal.timeout(8_000),
          });
        } catch {
          await db.from('offers').update({ status: 'unknown', pdf_path: path, signature: signed }).eq('id', id);
          return reply(502, { code: 'unknown-result' });
        }
        if (!response.ok) {
          // A clear refusal (4xx) sent nothing; anything else may have.
          if (response.status < 500) {
            await release();
            return reply(502, { code: 'refused' });
          }
          await db.from('offers').update({ status: 'unknown', pdf_path: path, signature: signed }).eq('id', id);
          return reply(502, { code: 'unknown-result' });
        }
        const messageId = ((await response.json().catch(() => ({}))) as { MessageID?: string }).MessageID ?? null;
        const done = await db.from('offers').update({
          status: 'sent', sent_at: new Date().toISOString(), pdf_path: path, signature: signed, message_id: messageId,
        }).eq('id', id);
        if (done.error) return fail('mark sent', done.error);
        return reply(200, { sent: true, date: dateText(new Date().toISOString().slice(0, 10), offer.lang) });
      }
      default:
        return reply(400, { code: 'invalid-input' });
    }
  } catch (error) {
    if (error instanceof Invalid || error instanceof SyntaxError) return reply(400, { code: 'invalid-input' });
    return fail('request', error as Error);
  }
};
