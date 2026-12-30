/** One published drill, one post per picked account, each in its own language. */
import { useState } from "react";
import type { CloudSession } from "./cloud";
import { CHANNELS_COPY } from "./channelsCopy";
import { caption, drillPage } from "./composeData";
import { accountName, fromLocalInput, maxLength, suggestCode, type SocialOverview } from "./socialData";
import { SOCIAL_COPY } from "./socialCopy";
import type { Lang } from "./types";

const LANGS: Lang[] = ["pl", "en", "es"];

export function Compose({ lang, session, data, dirty, onDone, onClose }: {
  lang: Lang;
  session: CloudSession;
  data: SocialOverview;
  dirty: React.MutableRefObject<boolean>;
  onDone: () => void;
  onClose: () => void;
}) {
  const copy = CHANNELS_COPY[lang];
  const social = SOCIAL_COPY[lang];
  const drills = data.drills ?? [];
  const accounts = (data.accounts_list ?? []).filter((item) => item.enabled);
  const [drillId, setDrillId] = useState(drills[0]?.id ?? "");
  const [picked, setPicked] = useState<string[]>([]);
  const [when, setWhen] = useState("");
  const [langs, setLangs] = useState<Record<string, Lang>>({});
  /** Only the texts somebody typed; the others follow the template. */
  const [typed, setTyped] = useState<Record<string, string>>({});
  /** Saved in this round, so a retry after a failure does not make them twice. */
  const [saved, setSaved] = useState<string[]>([]);
  const [campaign] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const drill = drills.find((item) => item.id === drillId);

  // Each account gets its own short link, so their visits are counted apart.
  const taken = data.posts.map((post) => post.code);
  const posts = accounts.filter((account) => picked.includes(account.id)).map((account) => {
    const code = drill ? suggestCode(drill.title, account.network, taken) : "";
    taken.push(code);
    const language = langs[account.id] ?? "pl";
    const text = typed[account.id] ?? (drill ? caption(drill, account.network, language, `https://tmcstudio.app/r/${code}`) : "");
    return { account, code, language, text, max: maxLength(account.network) };
  });
  const valid = drill !== undefined && posts.length > 0 && posts.every((post) => post.text.trim() && post.text.length <= post.max);

  const change = () => {
    dirty.current = true;
    setCopied(null);
  };

  const save = async () => {
    if (!drill) return;
    setBusy(true);
    setProblem(null);
    const done = [...saved];
    try {
      for (const post of posts) {
        if (done.includes(post.account.id)) continue;
        await session.read("admin_social_save", {
          p_post: {
            id: "",
            code: post.code,
            title: drill.title.slice(0, 120),
            channel: post.account.network,
            accountId: post.account.id,
            campaign,
            draftId: drill.id,
            lang: post.language,
            scheduledAt: fromLocalInput(when) ?? "",
            caption: post.text,
            target: drillPage(drill),
            animationId: "",
            postedUrl: "",
          },
        });
        done.push(post.account.id);
      }
      onDone();
    } catch {
      setSaved(done);
      setProblem(done.length ? copy.partly(done.length, posts.length) : social.saveFailed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="adm-ov-head">
        <h1>{copy.composeTitle}</h1>
        <button type="button" className="adm-ov-btn" onClick={onClose}>{social.back}</button>
      </div>
      {problem && <p className="adm-ov-alert" role="alert">{problem}</p>}
      <div className="adm-ov-grid">
        <section className="adm-ov-card adm-ov-full">
          {drills.length === 0 ? <p className="adm-ov-muted">{copy.noDrills}</p> : (
            <>
              <label className="adm-ov-field">
                <span className="adm-ov-muted">{copy.drill}</span>
                <select value={drillId} disabled={busy || saved.length > 0} onChange={(event) => { change(); setDrillId(event.target.value); setTyped({}); }}>
                  {drills.map((item) => <option key={item.id} value={item.id}>{item.code} · {item.title}</option>)}
                </select>
              </label>
              {drill?.access === "premium" && <p className="adm-ov-muted">{copy.premium}</p>}
              <fieldset className="adm-so-accounts">
                <legend>{copy.pickAccounts}</legend>
                {accounts.map((account) => (
                  <label key={account.id}>
                    <input
                      type="checkbox"
                      checked={picked.includes(account.id)}
                      disabled={busy || saved.includes(account.id)}
                      onChange={(event) => {
                        change();
                        setPicked(event.target.checked ? [...picked, account.id] : picked.filter((id) => id !== account.id));
                      }}
                    />
                    {accountName(account)}
                  </label>
                ))}
              </fieldset>
              <label className="adm-ov-field">
                <span className="adm-ov-muted">{social.when}</span>
                <input type="datetime-local" value={when} disabled={busy} onChange={(event) => { change(); setWhen(event.target.value); }} />
              </label>
            </>
          )}
        </section>
        {posts.map(({ account, language, text, max }) => (
          <section className="adm-ov-card adm-ov-full" key={account.id}>
            <label className="adm-ov-field">
              <span className="adm-ov-muted">{copy.language}</span>
              <select
                value={language}
                disabled={busy || saved.includes(account.id)}
                onChange={(event) => {
                  change();
                  setLangs({ ...langs, [account.id]: event.target.value as Lang });
                  setTyped(Object.fromEntries(Object.entries(typed).filter(([id]) => id !== account.id)));
                }}
              >
                {LANGS.map((id) => <option key={id} value={id}>{id.toUpperCase()}</option>)}
              </select>
            </label>
            {language !== "pl" && <p className="adm-so-bad">{copy.untranslated}</p>}
            <label className="adm-ov-field">
              <span className="adm-ov-muted">{copy.text(accountName(account))}</span>
              <textarea rows={7} value={text} disabled={busy || saved.includes(account.id)} onChange={(event) => { change(); setTyped({ ...typed, [account.id]: event.target.value }); }} />
              <span className={text.length > max ? "adm-so-bad" : "adm-ov-muted"}>{copy.count(text.length, max)}</span>
            </label>
            <div className="adm-so-head">
              <button type="button" className="adm-ov-btn" onClick={() => void navigator.clipboard.writeText(text).then(() => setCopied(account.id))}>
                {copied === account.id ? social.copied : social.copyCaption}
              </button>
              {posts.length > 1 && (
                <button type="button" className="adm-ov-btn" disabled={busy} onClick={() => { change(); setTyped(Object.fromEntries(posts.map((post) => [post.account.id, text]))); }}>
                  {copy.useEverywhere}
                </button>
              )}
              {!account.connected && <span className="adm-ov-muted">{copy.byHandHint}</span>}
            </div>
          </section>
        ))}
        {posts.length > 0 && (
          <section className="adm-ov-full">
            <button type="button" className="adm-ov-btn adm-so-main" disabled={busy || !valid} onClick={() => void save()}>
              {busy ? social.saving : copy.savePosts(posts.length - saved.length)}
            </button>
          </section>
        )}
      </div>
    </>
  );
}
