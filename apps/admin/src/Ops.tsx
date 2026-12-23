/** Payments and Services screens (read only). */
import { useCallback, useEffect, useState } from "react";
import type { CloudSession, PaymentsResult } from "./cloud";
import { OPS_COPY, type OpsCopy } from "./opsCopy";
import { OVERVIEW_COPY } from "./overviewCopy";
import type { Lang } from "./types";

export interface Service {
  id: string;
  state: "ok" | "warn" | "down" | "unknown";
  detail: Record<string, number>;
  checkedAt: string;
  days: { day: string; checks: number; failures: number }[];
}

export function money(lang: Lang, amounts: Record<string, number>, none = "—"): string {
  const parts = Object.entries(amounts).map(([currency, minor]) =>
    new Intl.NumberFormat(lang, { style: "currency", currency }).format(minor / 100),
  );
  return parts.length ? parts.join(" + ") : none;
}

export function uptime(days: Service["days"]): number | null {
  const checks = days.reduce((sum, day) => sum + day.checks, 0);
  const failures = days.reduce((sum, day) => sum + day.failures, 0);
  return checks ? 1 - failures / checks : null;
}

const percent = (lang: Lang, value: number) =>
  new Intl.NumberFormat(lang, { style: "percent", maximumFractionDigits: 1 }).format(value);
const date = (lang: Lang, seconds: number) => new Date(seconds * 1000).toLocaleDateString(lang);
const dateTime = (lang: Lang, iso: string) =>
  new Date(iso).toLocaleString(lang, { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });

/** Loads once and again on retry. */
export function useLoad<T>(load: () => Promise<T>) {
  const [state, setState] = useState<{ data?: T; error?: string }>({});
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setState((previous) => ({ data: previous.data }));
    load()
      .then((data) => !cancelled && setState({ data }))
      .catch((error: { code?: string }) =>
        !cancelled && setState((previous) => ({ data: previous.data, error: error?.code ?? "unavailable" })));
    return () => {
      cancelled = true;
    };
  }, [load, attempt]);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  return { ...state, retry };
}

const FILTERS = {
  all: null,
  paid: ["paid"],
  failed: ["failed"],
  out: ["refund", "cancel"],
} as const;

export function PaymentsPage({ lang, session }: { lang: Lang; session: CloudSession }) {
  const copy = OPS_COPY[lang];
  const shared = OVERVIEW_COPY[lang];
  const [filter, setFilter] = useState<keyof typeof FILTERS>("all");
  const load = useCallback(() => session.payments(), [session]);
  const { data, error, retry } = useLoad<PaymentsResult>(load);
  const events = data?.events.filter((event) =>
    !FILTERS[filter] || (FILTERS[filter] as readonly string[]).includes(event.type));

  const numbers = data && [
    [copy.mrr, money(lang, data.mrr), copy.mrrHint],
    [copy.received, money(lang, data.received), copy.receivedHint],
    [copy.trials, String(data.trials.count), copy.trialsHint(data.trials.endingThisWeek)],
    [copy.failedPayments, String(data.failed.count), money(lang, data.failed.amount, "")],
    [copy.cancellations, String(data.cancellations), copy.last30],
  ];

  return (
    <>
      <div className="adm-ov-head">
        <h1>{copy.payments}</h1>
        {data && !data.stale && <span className="adm-ov-muted">{copy.readAt(dateTime(lang, data.readAt))}</span>}
        <a className="adm-ov-btn adm-ov-anchor" href="https://dashboard.stripe.com/" target="_blank" rel="noreferrer">
          {copy.openStripe}
        </a>
      </div>
      {data?.stale && <p className="adm-ov-alert" role="alert">{copy.stale(dateTime(lang, data.readAt))}</p>}
      {error === "not-configured" && <p className="adm-ov-alert" role="alert">{copy.notConfigured}</p>}
      {error && error !== "not-configured" && (
        <p className="adm-ov-alert" role="alert">
          {error === "stripe-unavailable" ? copy.noAnswer : shared.failed}{" "}
          <button type="button" className="adm-ov-btn" onClick={retry}>{shared.retry}</button>
        </p>
      )}
      {!data && !error && <p role="status">{shared.loading}</p>}
      {data && numbers && (
        <div className="adm-ov-grid">
          <section className="adm-ov-card adm-ov-full">
            <dl className="adm-ov-kpi adm-ov-kpi-row">
              {numbers.map(([label, value, hint]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                  <dd className="adm-ov-note">{hint}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="adm-ov-card adm-ov-full">
            <div className="adm-ov-head">
              <h2>{copy.events}</h2>
              <div className="adm-ov-seg" role="group" aria-label={copy.events}>
                {(Object.keys(FILTERS) as (keyof typeof FILTERS)[]).map((id) => (
                  <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>
                    {copy.filters[id]}
                  </button>
                ))}
              </div>
            </div>
            {events?.length === 0 && <p className="adm-ov-muted">{copy.noEvents}</p>}
            {!!events?.length && (
              <table className="adm-ov-table">
                <thead>
                  <tr>
                    <th scope="col">{copy.person}</th>
                    <th scope="col">{copy.what}</th>
                    <th scope="col" className="adm-ov-extra">{copy.plan}</th>
                    <th scope="col">{copy.amount}</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((event) => {
                    const person = event.customerId ? data.people[event.customerId] : undefined;
                    return (
                      <tr key={event.id}>
                        <th scope="row">{person?.name || person?.email || event.email || copy.unknownPerson}</th>
                        <td>
                          <span className={`adm-ov-tag is-${event.type}`}>{copy.types[event.type]}</span>
                          <span className="adm-ov-muted adm-ov-block">
                            {date(lang, event.at)}
                            {event.until && event.type === "failed" ? `, ${copy.nextAttempt(date(lang, event.until))}` : ""}
                            {event.until && event.type === "cancel" ? `, ${copy.accessUntil(date(lang, event.until))}` : ""}
                          </span>
                        </td>
                        <td className="adm-ov-extra">{event.plan ? copy.plans[event.plan] ?? event.plan : "—"}</td>
                        <td>
                          {event.amount !== null && event.currency ? money(lang, { [event.currency]: event.amount }) : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
            <p className="adm-ov-muted">{copy.readOnly}</p>
          </section>
        </div>
      )}
    </>
  );
}

export function serviceNote(copy: OpsCopy, detail: Service["detail"]): string {
  if (detail.outdated) return copy.outdated(detail.outdated);
  if (detail.status) return copy.httpStatus(detail.status);
  if (detail.undelivered) return copy.undelivered(detail.undelivered);
  if (detail.sent !== undefined) return copy.mail(detail.sent, detail.bounced ?? 0);
  return "";
}

export function ServicesPage({ lang, session }: { lang: Lang; session: CloudSession }) {
  const copy = OPS_COPY[lang];
  const shared = OVERVIEW_COPY[lang];
  const load = useCallback(() => session.read("admin_services", {}) as Promise<Service[]>, [session]);
  const { data, error, retry } = useLoad<Service[]>(load);
  const [checking, setChecking] = useState(false);
  const [failed, setFailed] = useState(false);
  const checkedAt = data?.map((item) => item.checkedAt).sort().at(-1);

  const checkNow = async () => {
    setChecking(true);
    setFailed(false);
    try {
      await session.checkServices();
      retry();
    } catch {
      setFailed(true);
    } finally {
      setChecking(false);
    }
  };

  return (
    <>
      <div className="adm-ov-head">
        <h1>{copy.services}</h1>
        {checkedAt && <span className="adm-ov-muted">{copy.checkedAt(dateTime(lang, checkedAt))}</span>}
        <button type="button" className="adm-ov-btn" disabled={checking} onClick={() => void checkNow()}>
          {checking ? copy.checking : copy.checkNow}
        </button>
      </div>
      {failed && <p className="adm-ov-alert" role="alert">{copy.checkFailed}</p>}
      {error && (
        <p className="adm-ov-alert" role="alert">
          {shared.failed}{" "}
          <button type="button" className="adm-ov-btn" onClick={retry}>{shared.retry}</button>
        </p>
      )}
      {!data && !error && <p role="status">{shared.loading}</p>}
      {data && (
        <div className="adm-ov-grid">
          <section className="adm-ov-card adm-ov-full">
            {data.length === 0 ? <p>{copy.neverChecked}</p> : (
              <table className="adm-ov-table">
                <thead>
                  <tr>
                    <th scope="col">{copy.what2}</th>
                    <th scope="col">{copy.state}</th>
                    <th scope="col" className="adm-ov-extra">{copy.history}</th>
                    <th scope="col">{copy.uptime}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((item) => {
                    const up = uptime(item.days);
                    return (
                      <tr key={item.id}>
                        <th scope="row">
                          {copy.names[item.id] ?? item.id}
                          <span className="adm-ov-muted">{serviceNote(copy, item.detail)}</span>
                        </th>
                        <td><span className={`adm-ov-tag is-${item.state}`}>{copy.states[item.state]}</span></td>
                        <td className="adm-ov-extra">
                          <div className="adm-ov-days" role="img" aria-label={up === null ? copy.noChart : copy.chart(percent(lang, up))}>
                            {item.days.map((day) => (
                              <span key={day.day} className={day.failures ? "is-bad" : undefined} title={day.day} />
                            ))}
                          </div>
                        </td>
                        <td>{up === null ? "—" : percent(lang, up)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </section>
          <section className="adm-ov-card adm-ov-full">
            <h2>{copy.manual}</h2>
            {copy.manualNotes.map((note) => <p key={note} className="adm-ov-muted">{note}</p>)}
          </section>
        </div>
      )}
    </>
  );
}
