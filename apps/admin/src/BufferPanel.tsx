/** One saved post in Buffer: send it, see where it is, its numbers. Main admin only; the server checks. */
import { useCallback, useEffect, useState } from "react";
import { BUFFER_COPY, bufferProblem } from "./bufferCopy";
import type { CloudSession } from "./cloud";
import type { Lang } from "./types";

interface Status {
  configured: boolean;
  send: { state: "sending" | "unknown" | "queued" | "sent"; metrics: Record<string, number> | null } | null;
}

export function BufferPanel({ lang, session, postId, scheduledAt, unsaved }: {
  lang: Lang;
  session: CloudSession;
  postId: string;
  scheduledAt: string | null;
  unsaved: boolean;
}) {
  const copy = BUFFER_COPY[lang];
  const [status, setStatus] = useState<Status | null>(null);
  const [picture, setPicture] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const read = useCallback(async () => setStatus(await session.buffer<Status>({ action: "status", postId })), [session, postId]);
  useEffect(() => {
    read().catch((error) => setProblem(bufferProblem(BUFFER_COPY[lang], error)));
  }, [read, lang]);

  const act = async (action: "send" | "check" | "release") => {
    setBusy(true);
    setProblem(null);
    try {
      await session.buffer({ action, postId, ...(action === "send" ? { mediaUrl: picture.trim() } : {}) });
    } catch (error) {
      setProblem(bufferProblem(copy, error));
    } finally {
      await read().catch(() => undefined);
      setBusy(false);
    }
  };
  const send = () => {
    const future = scheduledAt && new Date(scheduledAt).getTime() > Date.now() + 60_000;
    if (future || window.confirm(copy.confirmNow)) void act("send");
  };

  const state = status?.send?.state;
  const button = (label: string, onClick: () => void, disabled = false) => (
    <button type="button" className="adm-ov-btn" disabled={busy || disabled} onClick={onClick}>{label}</button>
  );
  // Buffer reports a number it does not have as 0.
  const numbers = (["reach", "impressions"] as const).map((name) => `${copy.names[name]}: ${status?.send?.metrics?.[name] || copy.noData}`);

  return (
    <div className="adm-ov-card">
      <h2>Buffer</h2>
      {problem && <p className="adm-ov-alert" role="alert">{problem}</p>}
      {status && !status.configured && <p className="adm-ov-muted">{copy.errors["not-configured"]}</p>}
      {status && !status.send && (
        <>
          <label className="adm-ov-field">
            <span className="adm-ov-muted">{copy.picture}</span>
            <input type="url" maxLength={500} value={picture} onChange={(event) => setPicture(event.target.value)} />
            <span className="adm-ov-muted">{copy.pictureHint}</span>
          </label>
          {unsaved && <p className="adm-ov-muted">{copy.unsaved}</p>}
          <div>{button(copy.send, send, unsaved || !status.configured)}</div>
        </>
      )}
      {state && <p role="status">{state === "queued" ? copy.queued : state === "sent" ? copy.sent : copy.unknown}</p>}
      {state === "sent" && <p className="adm-ov-muted">{numbers.join(" · ")}</p>}
      {state && (
        <div className="adm-ov-tools">
          {button(copy.check, () => void act("check"))}
          {state !== "sent" && button(copy.release, () => window.confirm(copy.confirmRelease) && void act("release"))}
        </div>
      )}
    </div>
  );
}
