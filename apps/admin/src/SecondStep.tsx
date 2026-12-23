import { useState, type FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  AUTH_COPY,
  authMessage,
  startEnrollment,
  verifyCode,
  type Enrollment,
} from "./auth";
import type { Lang } from "./types";

/** The 6-digit field. Signs in, or confirms a new device when `factorId` is given. */
export function CodeForm({
  lang,
  client,
  factorId,
  onDone,
}: {
  lang: Lang;
  client: SupabaseClient;
  factorId?: string;
  onDone: () => void;
}) {
  const copy = AUTH_COPY[lang];
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await verifyCode(client, code, factorId);
      onDone();
    } catch (failure) {
      setError(authMessage(lang, failure));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="adm-cloud-form" onSubmit={submit} noValidate>
      <label className="adm-cloud-label" htmlFor="adm-code">
        {copy.code}
      </label>
      <input
        id="adm-code"
        className="adm-cloud-input adm-cloud-code"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={7}
        autoFocus
        value={code}
        onChange={(event) => setCode(event.target.value)}
      />
      <button type="submit" className="adm-cloud-btn adm-cloud-btn-primary" disabled={busy}>
        {copy.confirm}
      </button>
      {error && (
        <p className="adm-cloud-alert" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

/** QR code and confirmation for a new code device. */
export function EnrollDevice({
  lang,
  client,
  label,
  onDone,
}: {
  lang: Lang;
  client: SupabaseClient;
  label: string;
  onDone: () => void;
}) {
  const copy = AUTH_COPY[lang];
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      setEnrollment(await startEnrollment(client, `TMC Admin ${new Date().toISOString().slice(0, 19)}`));
    } catch (failure) {
      setError(authMessage(lang, failure));
    } finally {
      setBusy(false);
    }
  };

  if (!enrollment) {
    return (
      <div className="adm-cloud-form">
        <button type="button" className="adm-cloud-btn adm-cloud-btn-primary" disabled={busy} onClick={() => void start()}>
          {label}
        </button>
        {error && (
          <p className="adm-cloud-alert" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="adm-cloud-form">
      <p className="adm-cloud-body">{copy.scan}</p>
      <img className="adm-cloud-qr" src={enrollment.qr} alt="QR" width={196} height={196} />
      <p className="adm-cloud-hint">
        {copy.secret} <code className="adm-cloud-secret">{enrollment.secret}</code>
      </p>
      <CodeForm lang={lang} client={client} factorId={enrollment.factorId} onDone={onDone} />
    </div>
  );
}
