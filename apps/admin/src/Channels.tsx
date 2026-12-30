/** Social Media, the accounts we post on. Only the main admin changes them; the server checks it. */
import { useState, type FormEvent, type ReactNode } from "react";
import { BUFFER_COPY, bufferProblem } from "./bufferCopy";
import type { CloudSession } from "./cloud";
import { CHANNELS_COPY } from "./channelsCopy";
import { BRANDS, CHANNEL_NAMES, NETWORKS, accountName, type Brand, type Network, type SocialAccount } from "./socialData";
import type { Lang } from "./types";

export function Channels({ lang, session, accounts, owner, tabs, onSaved }: {
  lang: Lang;
  session: CloudSession;
  accounts: SocialAccount[];
  owner: boolean;
  tabs: ReactNode;
  onSaved: () => void;
}) {
  const copy = CHANNELS_COPY[lang];
  const [network, setNetwork] = useState<Network>("instagram");
  const [handle, setHandle] = useState("");
  const [brand, setBrand] = useState<Brand>("tmc");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [synced, setSynced] = useState<string | null>(null);
  const buffer = BUFFER_COPY[lang];

  const sync = async () => {
    setBusy(true);
    try {
      const result = await session.buffer<{ connected: number; inBuffer: string[] }>({ action: "sync" });
      setSynced(buffer.synced(result.connected, result.inBuffer.join(", ")));
      onSaved();
    } catch (error) {
      setSynced(bufferProblem(buffer, error));
    } finally {
      setBusy(false);
    }
  };

  const save = async (account: Record<string, unknown>) => {
    setBusy(true);
    setFailed(false);
    try {
      await session.read("admin_social_account_save", { p_account: account });
      setHandle("");
      onSaved();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  const add = (event: FormEvent) => {
    event.preventDefault();
    void save({ network, handle, brand, enabled: true });
  };

  return (
    <>
      <div className="adm-ov-head">
        <h1>Social Media</h1>
        {tabs}
      </div>
      {failed && <p className="adm-ov-alert" role="alert">{copy.failed}</p>}
      <div className="adm-ov-grid">
        <section className="adm-ov-card adm-ov-wide">
          <h2>{copy.accounts}</h2>
          {accounts.length === 0 && <p className="adm-ov-muted">{copy.noAccounts}</p>}
          {accounts.map((account) => (
            <div className="adm-ov-row" key={account.id}>
              <div>
                <strong>{accountName(account)}</strong>
                <p className="adm-ov-muted">
                  {copy.brands[account.brand]} · {account.enabled ? copy.on : copy.off} · {account.connected ? copy.connected : copy.byHand}
                </p>
              </div>
              {owner && (
                <button type="button" className="adm-ov-btn" disabled={busy} onClick={() => void save({ ...account, enabled: !account.enabled })}>
                  {account.enabled ? copy.switchOff : copy.switchOn}
                </button>
              )}
            </div>
          ))}
          <p className="adm-ov-muted">{copy.hint}</p>
          {owner && <div><button type="button" className="adm-ov-btn" disabled={busy} onClick={() => void sync()}>{buffer.sync}</button></div>}
          {synced && <p role="status">{synced}</p>}
        </section>
        {owner && (
          <form className="adm-ov-card adm-ov-narrow adm-so-side" onSubmit={add}>
            <h2>{copy.add}</h2>
            <label className="adm-ov-field">
              <span className="adm-ov-muted">{copy.network}</span>
              <select value={network} onChange={(event) => setNetwork(event.target.value as Network)}>
                {NETWORKS.map((id) => <option key={id} value={id}>{CHANNEL_NAMES[id]}</option>)}
              </select>
            </label>
            <label className="adm-ov-field">
              <span className="adm-ov-muted">{copy.handle}</span>
              <input required minLength={2} maxLength={41} value={handle} onChange={(event) => setHandle(event.target.value)} />
            </label>
            <label className="adm-ov-field">
              <span className="adm-ov-muted">{copy.brand}</span>
              <select value={brand} onChange={(event) => setBrand(event.target.value as Brand)}>
                {BRANDS.map((id) => <option key={id} value={id}>{copy.brands[id]}</option>)}
              </select>
            </label>
            <div><button type="submit" className="adm-ov-btn" disabled={busy}>{copy.save}</button></div>
          </form>
        )}
      </div>
    </>
  );
}
