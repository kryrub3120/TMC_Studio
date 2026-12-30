import { beforeEach, describe, expect, it, vi } from 'vitest';

const gate = vi.hoisted(() => ({ refused: false }));
vi.mock('../_adminAuth', () => ({
  requireOwner: async () => gate.refused ? { statusCode: 403, body: '{"code":"no-access"}' } : {
    reply: (statusCode: number, body: object) => ({ statusCode, body: JSON.stringify(body) }), service: {},
  },
}));

import { footballTerms } from '../_footballTerms';
import { handler } from '../admin-translate';

const call = async (body: object) => {
  const response = (await handler({ body: JSON.stringify(body) } as never, {} as never))!;
  return { status: response.statusCode, body: JSON.parse(response.body!) };
};
const answer = (content: string) => new Response(JSON.stringify({ choices: [{ message: { content } }] }));
const model = vi.fn();
const sent = () => JSON.parse(model.mock.calls[0]![1].body);
const items = [{ field: 'title', text: 'Tajny tytuł' }, { field: 'steps', text: 'Podaj' }];

beforeEach(() => {
  gate.refused = false;
  process.env.OPENROUTER_API_KEY = 'k';
  model.mockReset().mockImplementation(async () => answer('{"t1":"Pass","t0":" Title "}'));
  vi.stubGlobal('fetch', model);
});

describe('translating a drill', () => {
  it('returns the texts in the order they were asked for', async () => {
    expect(await call({ language: 'en', items })).toEqual({ status: 200, body: { texts: ['Title', 'Pass'] } });
    expect(sent().provider.data_collection).toBe('deny');
    expect(sent().messages[0].content).toContain('Translate the "text"');
  });

  it('gives the model the football vocabulary of the one language', async () => {
    await call({ language: 'es', items });
    expect(sent().messages[0].content).toContain('chutar / tirar a portería');
    expect(sent().messages[0].content).not.toContain('first-time shot');
    for (const language of ['en', 'es'] as const) {
      const terms = footballTerms(language).split('\n');
      expect(terms.length).toBeGreaterThan(80);
      expect(terms.filter((term) => !/^.+ = \S.*$/.test(term) || /undefined|\|/.test(term))).toEqual([]);
    }
  });

  it('checks an existing translation', async () => {
    await call({ language: 'es', items: items.map((item) => ({ ...item, current: 'x' })) });
    expect(sent().messages[0].content).toContain('Correct every mistake');
  });

  it('refuses an incomplete or broken answer and keeps the texts out of the logs', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    for (const content of ['{"t0":"Title"}', '{"t0":"Title","t1":""}', 'Tajny tytuł']) {
      model.mockImplementationOnce(async () => answer(content));
      expect((await call({ language: 'en', items })).status).toBe(502);
    }
    expect(JSON.stringify(log.mock.calls)).not.toContain('Tajny');
    log.mockRestore();
  });

  it('never calls the model without the owner, a key or valid input', async () => {
    expect((await call({ language: 'de', items })).status).toBe(400);
    expect((await call({ language: 'en', items: [] })).status).toBe(400);
    expect((await call({ language: 'en', items: [{ field: 'title', text: 5 }] })).status).toBe(400);
    delete process.env.OPENROUTER_API_KEY;
    expect((await call({ language: 'en', items })).body.code).toBe('not-configured');
    gate.refused = true;
    expect((await call({ language: 'en', items })).status).toBe(403);
    expect(model).not.toHaveBeenCalled();
  });
});
