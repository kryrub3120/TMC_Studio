/** Newsletter screen. Only confirmed subscribers receive anything; the server checks that. */
import { useCallback, useState } from "react";
import type { CloudSession } from "./cloud";
import { NEWSLETTER_COPY, type NewsletterCopy } from "./newsletterCopy";
import { useLoad } from "./Ops";
import { OVERVIEW_COPY } from "./overviewCopy";
import type { Lang } from "./types";

interface Group {
  list: string;
  locale: string;
  ok: number;
  excluded: number;
}

interface Sent {
  id: string;
  subject: string;
  list: string;
  locale: string;
  createdAt: string;
  sent: number;
  waiting: number;
  missed: number;
}

export interface BatchResult {
  id: string;
  sent: number;
  failed: number;
  left: number;
}

/** Calls the server batch by batch until nobody is waiting. */
export async function sendAll(
  send: (payload: Record<string, unknown>) => Promise<BatchResult>,
  first: Record<string, unknown>,
  onProgress: (left: number) => void,
): Promise<{ sent: number; failed: number }> {
  let payload = first;
  let sent = 0;
  let failed = 0;
  for (;;) {
    const batch = await send(payload);
    sent += batch.sent;
    failed += batch.failed;
    // A batch that moved nobody would repeat for ever.
    if (batch.left <= 0 || batch.sent + batch.failed === 0) return { sent, failed };
    onProgress(batch.left);
    payload = { action: "send", id: batch.id };
  }
}

function problemText(copy: NewsletterCopy, code: string | undefined): string {
  if (code === "sending-off") return copy.off;
  if (code === "already-sent") return copy.alreadySent;
  if (code === "nobody") return copy.nobody;
  return copy.failed;
}

export function NewsletterPage({ lang, session, canSend }: { lang: Lang; session: CloudSession; canSend: boolean }) {
  const copy = NEWSLETTER_COPY[lang];
  const shared = OVERVIEW_COPY[lang];
  const load = useCallback(
    () => session.read("admin_newsletter_overview", {}) as Promise<{ groups: Group[]; sent: Sent[] }>,
    [session],
  );
  const { data, error, retry } = useLoad(load);
  const status = useLoad(useCallback(
    () => (canSend ? session.newsletter<{ sendingOn: boolean }>({ action: "status" }) : Promise.resolve({ sendingOn: false })),
    [session, canSend],
  ));
  const [writing, setWriting] = useState(false);
  const [picked, setPicked] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const groups = (data?.groups ?? []).filter((item) => item.ok > 0);
  const key = (item: Group) => `${item.list}/${item.locale}`;
  const group = groups.find((item) => key(item) === picked) ?? groups[0];
  const name = (list: string) => copy.lists[list] ?? list;
  const filled = subject.trim() !== "" && body.trim() !== "";
  const sendingOn = status.data?.sendingOn === true;

  const run = async (task: () => Promise<string>) => {
    setBusy(true);
    setNote(null);
    setProblem(null);
    try {
      setNote(await task());
    } catch (failure) {
      setProblem(problemText(copy, (failure as { code?: string }).code));
    } finally {
      setBusy(false);
      setSure(false);
    }
  };

  const deliver = (first: Record<string, unknown>) =>
    run(async () => {
      try {
        const result = await sendAll(
          (payload) => session.newsletter<BatchResult>(payload),
          first,
          (left) => setNote(copy.sending(left)),
        );
        setWriting(false);
        setSubject("");
        setBody("");
        return copy.done(result.sent, result.failed);
      } finally {
        retry();
      }
    });

  // Any edit takes back the "are you sure".
  const edit = (change: () => void) => {
    change();
    setSure(false);
  };

  return (
    <>
      <div className="adm-ov-head">
        <h1>{copy.newsletter}</h1>
        {canSend && (
          <button type="button" className="adm-ov-btn" aria-expanded={writing} onClick={() => setWriting(!writing)}>
            {copy.write}
          </button>
        )}
      </div>
      {canSend && status.data && !sendingOn && <p className="adm-ov-alert">{copy.off}</p>}
      {problem && <p className="adm-ov-alert" role="alert">{problem}</p>}
      {note && <p role="status">{note}</p>}
      {error && (
        <p className="adm-ov-alert" role="alert">
          {shared.failed}{" "}
          <button type="button" className="adm-ov-btn" onClick={retry}>{shared.retry}</button>
        </p>
      )}
      {!data && !error && <p role="status">{shared.loading}</p>}
      {data && (
        <div className="adm-ov-grid">
          {writing && (
            <>
              <section className="adm-ov-card adm-ov-wide">
                <label className="adm-ov-field">
                  <span className="adm-ov-muted">{copy.to}</span>
                  <select
                    value={group ? key(group) : ""}
                    disabled={!group || busy}
                    onChange={(event) => edit(() => setPicked(event.target.value))}
                  >
                    {groups.map((item) => (
                      <option key={key(item)} value={key(item)}>
                        {copy.group(name(item.list), item.locale.toUpperCase(), item.ok)}
                      </option>
                    ))}
                  </select>
                </label>
                {!group && <p className="adm-ov-muted">{copy.nobody}</p>}
                {group && group.excluded > 0 && <p className="adm-ov-muted">{copy.excluded(group.excluded)}</p>}
                <label className="adm-ov-field">
                  <span className="adm-ov-muted">{copy.subject}</span>
                  <input maxLength={150} value={subject} disabled={busy} onChange={(event) => edit(() => setSubject(event.target.value))} />
                </label>
                <label className="adm-ov-field">
                  <span className="adm-ov-muted">{copy.body}</span>
                  <textarea rows={8} maxLength={20000} value={body} disabled={busy} onChange={(event) => edit(() => setBody(event.target.value))} />
                </label>
                <div className="adm-ov-row">
                  <button
                    type="button"
                    className="adm-ov-btn"
                    disabled={busy || !filled}
                    onClick={() => void run(async () => {
                      const answer = await session.newsletter<{ to: string }>({ action: "test", subject, body, locale: group?.locale ?? lang });
                      return copy.testSent(answer.to);
                    })}
                  >
                    {copy.test}
                  </button>
                  <button
                    type="button"
                    className="adm-ov-btn"
                    disabled={busy || !filled || !group || !sendingOn}
                    onClick={() => {
                      if (!sure) setSure(true);
                      else if (group) void deliver({ action: "send", subject, body, list: group.list, locale: group.locale });
                    }}
                  >
                    {sure ? copy.confirm : copy.send(group?.ok ?? 0)}
                  </button>
                  <button type="button" className="adm-ov-btn" disabled={busy} onClick={() => setWriting(false)}>{copy.close}</button>
                </div>
              </section>
              <section className="adm-ov-card adm-ov-narrow">
                <p className="adm-ov-muted">{copy.preview}</p>
                <strong>{subject}</strong>
                <p className="adm-ov-letter">{body}</p>
                <p className="adm-ov-muted">{copy.footer}</p>
              </section>
            </>
          )}
          <section className="adm-ov-card adm-ov-narrow">
            <h2>{copy.groups}</h2>
            {data.groups.length === 0 && <p className="adm-ov-muted">{copy.nobody}</p>}
            {data.groups.map((item) => (
              <div className="adm-ov-row" key={key(item)}>
                <div>
                  <strong>{copy.group(name(item.list), item.locale.toUpperCase(), item.ok)}</strong>
                  {item.excluded > 0 && <p className="adm-ov-muted">{copy.excluded(item.excluded)}</p>}
                </div>
              </div>
            ))}
          </section>
          <section className="adm-ov-card adm-ov-wide">
            <h2>{copy.history}</h2>
            {data.sent.length === 0 && <p className="adm-ov-muted">{copy.noHistory}</p>}
            {data.sent.map((item) => (
              <div className="adm-ov-row" key={item.id}>
                <div>
                  <strong>{item.subject}</strong>
                  <p className="adm-ov-muted">
                    {new Date(item.createdAt).toLocaleString(lang)}, {name(item.list)}, {item.locale.toUpperCase()}
                  </p>
                  <p className="adm-ov-muted">{copy.counts(item.sent, item.waiting, item.missed)}</p>
                </div>
                {canSend && sendingOn && item.waiting > 0 && (
                  <button type="button" className="adm-ov-btn" disabled={busy} onClick={() => void deliver({ action: "send", id: item.id })}>
                    {copy.finish}
                  </button>
                )}
              </div>
            ))}
            <p className="adm-ov-muted">{copy.noClicks}</p>
          </section>
        </div>
      )}
    </>
  );
}
