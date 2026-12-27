/** Refunds, cancellations and discount codes, under Payments. Every rule is checked on the server. */
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { BILLING_COPY, type BillingCopy } from "./billingCopy";
import type { CloudSession } from "./cloud";
import { money } from "./Ops";
import type { Lang } from "./types";

interface Customer {
  found: boolean;
  invoices: { id: string; number: string | null; at: number; amount: number; refundable: number; currency: string }[];
  subscriptions: { id: string; status: string; plan: string | null; periodEnd: number | null; cancelAtPeriodEnd: boolean }[];
}

interface Code {
  id: string;
  code: string;
  active: boolean;
  percent: number | null;
  duration: keyof BillingCopy["durations"] | null;
  months: number | null;
  used: number;
  limit: number | null;
  expiresAt: number | null;
  product: string;
}

const problemText = (copy: BillingCopy, error: unknown) => {
  const code = (error as { code?: string }).code;
  if (code === "not-configured") return copy.notConfigured;
  if (code === "second-step") return copy.secondStep;
  return code === "invalid-input" ? copy.invalid : copy.failed;
};

export function Billing({ lang, session }: { lang: Lang; session: CloudSession }) {
  const copy = BILLING_COPY[lang];
  const day = (seconds: number) => new Date(seconds * 1000).toLocaleDateString(lang);
  const [email, setEmail] = useState("");
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [codes, setCodes] = useState<Code[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  /** The invoice whose refund form is open; the request id stays for a retry of the same refund. */
  const [open, setOpen] = useState<{ id: string; amount: string; access: "keep" | "end"; requestId: string } | null>(null);

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setProblem(null);
    setNote(null);
    try {
      await task();
    } catch (error) {
      setProblem(problemText(copy, error));
    } finally {
      setBusy(false);
    }
  };
  const loadCodes = useCallback(async () => setCodes((await session.billing<{ codes: Code[] }>({ action: "codes" })).codes), [session]);
  useEffect(() => {
    loadCodes().catch((error) => setProblem(problemText(BILLING_COPY[lang], error)));
  }, [loadCodes, lang]);
  const find = async () => setCustomer(await session.billing<Customer>({ action: "customer", email: email.trim() }));

  const search = (event: FormEvent) => {
    event.preventDefault();
    setOpen(null);
    void run(find);
  };

  const refund = (invoice: Customer["invoices"][number]) => {
    if (!open) return;
    // Amounts travel in the smallest unit of the currency.
    const amount = Math.round(Number(open.amount.replace(",", ".")) * 100);
    if (!(amount > 0 && amount <= invoice.refundable)) return setProblem(copy.invalid);
    if (!window.confirm(copy.confirmRefund(money(lang, { [invoice.currency]: amount }), open.access === "end"))) return;
    void run(async () => {
      const result = await session.billing<{ stale?: boolean; accessFailed?: boolean }>({
        action: "refund", invoiceId: invoice.id, amount, access: open.access, requestId: open.requestId,
      });
      setOpen(null);
      await find();
      if (result.stale) setProblem(copy.stale);
      else if (result.accessFailed) setProblem(copy.accessFailed);
      else setNote(invoice.currency === "PLN" ? `${copy.refunded} ${copy.ksef}` : copy.refunded);
    });
  };

  return (
    <div className="adm-ov-grid" style={{ marginTop: 16 }}>
      {problem && <p className="adm-ov-alert adm-ov-full" role="alert">{problem}</p>}
      {note && <p className="adm-ov-card adm-ov-full" role="status">{note}</p>}
      <section className="adm-ov-card adm-ov-full">
        <h2>{copy.title}</h2>
        <p className="adm-ov-muted">{copy.hint}</p>
        <form className="adm-ov-tools" onSubmit={search}>
          <label>
            <span className="adm-ov-muted">{copy.email}</span>
            <input type="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <button type="submit" className="adm-ov-btn" disabled={busy}>{copy.find}</button>
        </form>
        {customer && !customer.found && <p className="adm-ov-muted">{copy.notFound}</p>}
        {customer?.found && (
          <>
            <h3>{copy.subscriptions}</h3>
            {customer.subscriptions.length === 0 && <p className="adm-ov-muted">{copy.noSubscriptions}</p>}
            {customer.subscriptions.map((item) => (
              <div className="adm-ov-row" key={item.id}>
                <div>
                  <strong>{(item.plan && copy.products[item.plan]) || item.plan || item.id}</strong>
                  <p className="adm-ov-muted">
                    {item.periodEnd ? (item.cancelAtPeriodEnd ? copy.endsAt(day(item.periodEnd)) : copy.until(day(item.periodEnd))) : item.status}
                  </p>
                </div>
                <button
                  type="button"
                  className="adm-ov-btn"
                  disabled={busy}
                  onClick={() => {
                    if (!item.cancelAtPeriodEnd && !window.confirm(copy.confirmCancel)) return;
                    void run(async () => {
                      await session.billing({ action: "cancel", subscriptionId: item.id, atPeriodEnd: !item.cancelAtPeriodEnd });
                      await find();
                    });
                  }}
                >
                  {item.cancelAtPeriodEnd ? copy.resume : copy.cancel}
                </button>
              </div>
            ))}
            <h3>{copy.invoices}</h3>
            {customer.invoices.length === 0 && <p className="adm-ov-muted">{copy.noInvoices}</p>}
            {customer.invoices.map((invoice) => (
              <div key={invoice.id}>
                <div className="adm-ov-row">
                  <div>
                    <strong>{money(lang, { [invoice.currency]: invoice.amount })}</strong>
                    <p className="adm-ov-muted">
                      {day(invoice.at)} · {invoice.number} · {copy.left(money(lang, { [invoice.currency]: invoice.refundable }))}
                    </p>
                  </div>
                  {invoice.refundable > 0 && (
                    <button
                      type="button"
                      className="adm-ov-btn"
                      aria-expanded={open?.id === invoice.id}
                      onClick={() => setOpen(open?.id === invoice.id ? null : {
                        id: invoice.id, amount: (invoice.refundable / 100).toFixed(2), access: "end", requestId: crypto.randomUUID(),
                      })}
                    >
                      {copy.refund}
                    </button>
                  )}
                </div>
                {open?.id === invoice.id && (
                  <div className="adm-ov-tools">
                    <label>
                      <span className="adm-ov-muted">{copy.amount} ({invoice.currency})</span>
                      {/* Another amount is another refund, with its own request id. */}
                      <input inputMode="decimal" value={open.amount} onChange={(event) => setOpen({ ...open, amount: event.target.value, requestId: crypto.randomUUID() })} />
                    </label>
                    <label>
                      <span className="adm-ov-muted">{copy.access}</span>
                      <select value={open.access} onChange={(event) => setOpen({ ...open, access: event.target.value as "keep" | "end" })}>
                        <option value="end">{copy.end}</option>
                        <option value="keep">{copy.keep}</option>
                      </select>
                    </label>
                    <button type="button" className="adm-ov-btn" disabled={busy} onClick={() => refund(invoice)}>{copy.refund}</button>
                  </div>
                )}
              </div>
            ))}
          </>
        )}
      </section>
      <section className="adm-ov-card adm-ov-wide">
        <h2>{copy.codes}</h2>
        {codes?.length === 0 && <p className="adm-ov-muted">{copy.noCodes}</p>}
        {codes?.map((item) => (
          <div className="adm-ov-row" key={item.id}>
            <div>
              <strong>{item.code}</strong>
              <p className="adm-ov-muted">
                {[
                  item.percent ? `-${item.percent}%` : "",
                  item.duration === "repeating" ? `${item.months} × ` : item.duration ? copy.durations[item.duration] : "",
                  copy.products[item.product] ?? item.product,
                  copy.used(item.used, item.limit),
                  item.expiresAt ? day(item.expiresAt) : "",
                  item.active ? "" : copy.off,
                ].filter(Boolean).join(" · ")}
              </p>
            </div>
            {item.active && (
              <button
                type="button"
                className="adm-ov-btn"
                disabled={busy}
                onClick={() => void run(async () => {
                  await session.billing({ action: "end-code", id: item.id });
                  await loadCodes();
                })}
              >
                {copy.switchOff}
              </button>
            )}
          </div>
        ))}
      </section>
      <CodeForm copy={copy} busy={busy} onCreate={(input) => run(async () => {
        await session.billing({ action: "create-code", ...input });
        await loadCodes();
      })} />
    </div>
  );
}

function CodeForm({ copy, busy, onCreate }: { copy: BillingCopy; busy: boolean; onCreate: (input: Record<string, unknown>) => Promise<void> }) {
  const [values, setValues] = useState({ code: "", percent: "20", duration: "once", months: "3", product: "all", limit: "", expires: "", firstOnly: true });
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const set = (change: Partial<typeof values>) => {
    setValues({ ...values, ...change });
    setRequestId(crypto.randomUUID());
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void onCreate({
      requestId,
      code: values.code,
      percent: Number(values.percent),
      duration: values.duration,
      months: Number(values.months),
      product: values.product,
      limit: values.limit ? Number(values.limit) : null,
      // The code works through the whole chosen day.
      expiresAt: values.expires ? Math.floor(new Date(`${values.expires}T23:59:59`).getTime() / 1000) : null,
      firstOnly: values.firstOnly,
    });
  };
  const field = (label: string, key: "code" | "percent" | "months" | "limit" | "expires", type: string) => (
    <label className="adm-ov-field">
      <span className="adm-ov-muted">{label}</span>
      <input
        type={type}
        min={type === "number" ? 1 : undefined}
        required={key !== "limit" && key !== "expires"}
        value={values[key]}
        onChange={(event) => set({ [key]: key === "code" ? event.target.value.toUpperCase() : event.target.value })}
      />
    </label>
  );
  return (
    <form className="adm-ov-card adm-ov-narrow" onSubmit={submit}>
      <h2>{copy.newCode}</h2>
      {field(copy.code, "code", "text")}
      {field(copy.percent, "percent", "number")}
      <label className="adm-ov-field">
        <span className="adm-ov-muted">{copy.duration}</span>
        <select value={values.duration} onChange={(event) => set({ duration: event.target.value })}>
          {Object.entries(copy.durations).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      {values.duration === "repeating" && field(copy.months, "months", "number")}
      <label className="adm-ov-field">
        <span className="adm-ov-muted">{copy.product}</span>
        <select value={values.product} onChange={(event) => set({ product: event.target.value })}>
          {Object.entries(copy.products).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      {field(copy.limit, "limit", "number")}
      {field(copy.expires, "expires", "date")}
      <label className="adm-so-check">
        <input type="checkbox" checked={values.firstOnly} onChange={(event) => set({ firstOnly: event.target.checked })} />
        {copy.firstOnly}
      </label>
      <div><button type="submit" className="adm-ov-btn" disabled={busy}>{copy.create}</button></div>
    </form>
  );
}
