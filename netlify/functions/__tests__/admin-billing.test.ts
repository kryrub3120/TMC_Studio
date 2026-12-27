import { beforeEach, describe, expect, it, vi } from 'vitest';

const stripe = vi.hoisted(() => ({
  invoices: { retrieve: vi.fn(), list: vi.fn() },
  creditNotes: { list: vi.fn(), create: vi.fn() },
  subscriptions: { retrieve: vi.fn(), cancel: vi.fn(), update: vi.fn(), list: vi.fn() },
}));
const rpc = vi.hoisted(() => vi.fn());
vi.mock('stripe', () => ({ default: vi.fn(function Stripe() { return stripe; }) }));
vi.mock('../_adminAuth', () => ({
  requireOwner: async () => ({
    user: { rpc },
    reply: (statusCode: number, body: object) => ({ statusCode, body: JSON.stringify(body) }),
  }),
}));

import { handler, refundable } from '../admin-billing';

const token = (aal: string) => `Bearer x.${Buffer.from(JSON.stringify({ aal })).toString('base64url')}.y`;
const call = async (body: object, aal = 'aal2') => {
  const response = (await handler({ headers: { authorization: token(aal) }, body: JSON.stringify(body) } as never, {} as never))!;
  return { status: response.statusCode, body: JSON.parse(response.body!) };
};
const invoice = {
  status: 'paid', amount_paid: 2900, post_payment_credit_notes_amount: 900,
  parent: { subscription_details: { subscription: 'sub_1' } },
};
const request = { action: 'refund', invoiceId: 'in_1', amount: 2000, access: 'end', requestId: '00000000-0000-4000-8000-000000000001' };

beforeEach(() => {
  vi.clearAllMocks();
  process.env.STRIPE_ADMIN_WRITE_KEY = 'rk_test_1';
  rpc.mockResolvedValue({ error: null });
  stripe.invoices.retrieve.mockResolvedValue(invoice);
  stripe.creditNotes.list.mockResolvedValue({ data: [] });
  stripe.subscriptions.retrieve.mockResolvedValue({ status: 'active' });
});

describe('refunds from the panel', () => {
  it('needs the second step and a restricted key', async () => {
    expect((await call(request, 'aal1')).status).toBe(403);
    process.env.STRIPE_ADMIN_WRITE_KEY = 'sk_test_1';
    expect((await call(request)).status).toBe(503);
    expect(stripe.creditNotes.create).not.toHaveBeenCalled();
  });

  it('never gives back more than is left', async () => {
    expect(refundable(invoice as never)).toBe(2000);
    const result = await call({ ...request, amount: 2001 });
    expect(result.body).toEqual({ stale: true });
    expect(stripe.creditNotes.create).not.toHaveBeenCalled();
  });

  it('refunds once, ends access and logs both sides', async () => {
    expect((await call(request)).body).toEqual({ accessEnded: true });
    expect(stripe.creditNotes.create.mock.calls[0]![1]).toEqual({ idempotencyKey: `refund-${request.requestId}` });
    expect(stripe.subscriptions.cancel).toHaveBeenCalledWith('sub_1');
    expect(rpc.mock.calls.map((c) => c[1].p_action)).toEqual(['money_refund_requested', 'money_refund_done']);

    // The same click again, after Stripe has booked it.
    stripe.creditNotes.create.mockClear();
    stripe.creditNotes.list.mockResolvedValue({ data: [{ metadata: { request: request.requestId } }] });
    stripe.invoices.retrieve.mockResolvedValue({ ...invoice, post_payment_credit_notes_amount: 2900 });
    expect((await call(request)).body).toEqual({ accessEnded: true });
    expect(stripe.creditNotes.create).not.toHaveBeenCalled();
  });

  it('does nothing when the log cannot be written', async () => {
    rpc.mockResolvedValue({ error: { code: 'XX000' } });
    expect((await call(request)).status).toBe(500);
    expect(stripe.creditNotes.create).not.toHaveBeenCalled();
  });
});
