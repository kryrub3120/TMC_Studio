import { PDFDocument } from 'pdf-lib';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ offer: { data: {} as object, status: 'draft' } }));
vi.mock('../_adminAuth', () => ({
  requireOwner: async () => ({
    reply: (statusCode: number, body: object) => ({ statusCode, body: JSON.stringify(body) }),
    service: {
      storage: { from: () => ({ upload: async () => ({ error: null }) }) },
      from: (table: string) => {
        if (table === 'offer_signatures') return { select: () => ({ order: () => ({ limit: async () => ({ data: [], error: null }) }) }) };
        return {
          select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { ...state.offer }, error: null }) }) }),
          // The row changes only when its status still matches, as in the database.
          update: (change: { status: string }) => {
            const run = (wanted?: string) => {
              const match = !wanted || state.offer.status === wanted;
              if (match) Object.assign(state.offer, change);
              return { data: match ? [{ id: 'x' }] : [], error: null };
            };
            return { eq: () => ({ then: (done: (v: object) => void) => done(run()), eq: (_: string, wanted: string) => ({ select: async () => run(wanted) }) }) };
          },
        };
      },
    },
  }),
}));

import { handler, parseOffer } from '../admin-offers';
import { offerPdf } from '../_offerPdf';

const offer = {
  template: 'team', lang: 'pl', club: 'UKS Łąka Żółć', contact: 'Ewa', email: 'ewa@example.org', price: 990,
  currency: 'PLN', vat: 'br', from: '2027-01-01', until: '2099-01-31', intro: 'Zażółć gęślą jaźń 😀.',
  points: [true, true, true, true], teams: 0, coaches: 5,
};
const send = async () => {
  const response = (await handler({ body: JSON.stringify({ action: 'send', id: '00000000-0000-4000-8000-000000000001' }) } as never, {} as never))!;
  return { status: response.statusCode, body: JSON.parse(response.body!) };
};
const post = vi.fn();

beforeEach(() => {
  state.offer = { data: offer, status: 'draft' };
  process.env.POSTMARK_SERVER_TOKEN = 't';
  post.mockReset().mockResolvedValue(new Response('{"MessageID":"m"}'));
  vi.stubGlobal('fetch', post);
});

describe('offers', () => {
  it('draws two A4 pages in every language, also with Polish letters', async () => {
    for (const lang of ['pl', 'en', 'es'] as const) {
      const pdf = await PDFDocument.load(await offerPdf(parseOffer({ ...offer, template: 'szkol', lang }), {
        names: { pl: 'dr A', en: 'A, PhD', es: 'Dr. A' }, line: 'TMC', phone: '1', email: 'a@b.pl',
      }));
      expect(pdf.getPageCount()).toBe(2);
    }
  });

  it('takes one recipient only', () => {
    expect(() => parseOffer({ ...offer, email: 'a@example.org, b@example.org' })).toThrow();
  });

  it('sends one e-mail for two clicks', async () => {
    const results = await Promise.all([send(), send()]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(post).toHaveBeenCalledTimes(1);
    expect(JSON.parse(post.mock.calls[0]![1].body).To).toBe('ewa@example.org');
  });

  it('does not send again when the answer was lost', async () => {
    post.mockRejectedValue(new Error('network'));
    expect((await send()).body.code).toBe('unknown-result');
    expect(state.offer.status).toBe('unknown');
    expect((await send()).status).toBe(409);
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('keeps the club offer back and refuses an expired one', async () => {
    state.offer.data = { ...offer, template: 'klub' };
    expect((await send()).body.code).toBe('not-yet');
    state.offer.data = { ...offer, from: '2020-01-01', until: '2020-02-01' };
    expect((await send()).body.code).toBe('expired');
    expect(post).not.toHaveBeenCalled();
  });
});
