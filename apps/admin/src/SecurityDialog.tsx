import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  AUTH_COPY,
  MIN_PASSWORD,
  authMessage,
  listCodeDevices,
  removeCodeDevice,
  setPassword,
  type CodeDevice,
} from "./auth";
import { EnrollDevice } from "./SecondStep";
import type { Lang } from "./types";
import "./cloud.css";

/** Own code devices and password. */
export function SecurityDialog({
  lang,
  client,
  onClose,
}: {
  lang: Lang;
  client: SupabaseClient;
  onClose: () => void;
}) {
  const copy = AUTH_COPY[lang];
  const dialog = useRef<HTMLDialogElement>(null);
  const [devices, setDevices] = useState<CodeDevice[] | null>(null);
  const [adding, setAdding] = useState(0);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [password, setNewPassword] = useState("");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setDevices(await listCodeDevices(client));
    } catch (failure) {
      setError(authMessage(lang, failure));
    }
  }, [client, lang]);

  useEffect(() => {
    dialog.current?.showModal();
    void load();
  }, [load]);

  const remove = async (id: string) => {
    if (confirmId !== id) {
      setConfirmId(id);
      return;
    }
    setConfirmId(null);
    setError(null);
    try {
      await removeCodeDevice(client, id);
    } catch (failure) {
      setError(authMessage(lang, failure));
    }
    await load();
  };

  const savePassword = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaved(false);
    try {
      await setPassword(client, password);
      setNewPassword("");
      setSaved(true);
    } catch (failure) {
      setError(authMessage(lang, failure));
    }
  };

  return (
    <dialog ref={dialog} className="adm-cloud-dialog" aria-labelledby="adm-security-title" onClose={onClose}>
      <h2 id="adm-security-title" className="adm-cloud-title">
        {copy.security}
      </h2>
      <h3 className="adm-cloud-subtitle">{copy.devices}</h3>
      {devices?.length === 0 && <p className="adm-cloud-body">{copy.noDevices}</p>}
      {devices && devices.length > 0 && (
        <ul className="adm-cloud-devices">
          {devices.map((device, index) => (
            <li key={device.id}>
              <span>
                {index + 1}. {copy.added(new Date(device.addedAt).toLocaleDateString(lang))}
              </span>
              {/* The last device stays: removing it would turn the requirement off for everyone. */}
              {devices.length > 1 && (
                <button type="button" className="adm-cloud-btn" onClick={() => void remove(device.id)}>
                  {confirmId === device.id ? copy.removeSure : copy.remove}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {devices?.length === 1 && <p className="adm-cloud-note">{copy.secondHint}</p>}
      {devices && (
        <EnrollDevice
          key={adding}
          lang={lang}
          client={client}
          label={devices.length === 0 ? copy.turnOn : copy.addDevice}
          onDone={() => {
            setAdding((value) => value + 1);
            void load();
          }}
        />
      )}
      <h3 className="adm-cloud-subtitle">{copy.password}</h3>
      <form className="adm-cloud-form" onSubmit={savePassword} noValidate>
        <label className="adm-cloud-label" htmlFor="adm-security-password">
          {copy.newPassword}
        </label>
        <input
          id="adm-security-password"
          className="adm-cloud-input"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD}
          value={password}
          onChange={(event) => setNewPassword(event.target.value)}
        />
        <p className="adm-cloud-hint">{copy.passwordRule}</p>
        <button type="submit" className="adm-cloud-btn" disabled={!password}>
          {copy.savePassword}
        </button>
        {saved && (
          <p className="adm-cloud-note" role="status">
            {copy.passwordSaved}
          </p>
        )}
      </form>
      {error && (
        <p className="adm-cloud-alert" role="alert">
          {error}
        </p>
      )}
      <button type="button" className="adm-cloud-btn" onClick={() => dialog.current?.close()}>
        {copy.close}
      </button>
    </dialog>
  );
}
