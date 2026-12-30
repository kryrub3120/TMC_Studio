/** Social Media: the week's plan, short links and what came from them. The owner publishes by hand. */
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { BufferPanel } from "./BufferPanel";
import { Channels } from "./Channels";
import { CHANNELS_COPY } from "./channelsCopy";
import { Compose } from "./Compose";
import type { CloudSession } from "./cloud";
import { useLoad } from "./Ops";
import { OVERVIEW_COPY } from "./overviewCopy";
import {
  CHANNELS, CHANNEL_NAMES, SITE, accountName, maxLength, fromLocalInput, isCode, isTarget, sameDay, statusOf, suggestCode, toLocalInput, weekOf,
  type Channel, type SocialOverview, type SocialPost,
} from "./socialData";
import { SOCIAL_COPY, type SocialCopy } from "./socialCopy";
import type { Lang } from "./types";
import "./social.css";

const channelName = (copy: SocialCopy, channel: Channel) => (channel === "other" ? copy.other : CHANNEL_NAMES[channel]);
const time = (lang: Lang, iso: string) => new Date(iso).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" });
const dayMonth = (lang: Lang, date: Date) => date.toLocaleDateString(lang, { day: "numeric", month: "numeric" });
const statusClass = { published: "is-ok", ready: "is-ok", waiting: "is-warn", "no-caption": "is-warn" } as const;

/** The post being written: null is the plan, "new" an empty form. */
type Open = { id: string | "new" | "drill"; day?: Date } | null;

export function SocialPage({ lang, session, owner }: { lang: Lang; session: CloudSession; owner: boolean }) {
  const shared = OVERVIEW_COPY[lang];
  const load = useCallback(() => session.read("admin_social_overview", {}) as Promise<SocialOverview>, [session]);
  const { data, error, retry } = useLoad(load);
  const [open, setOpen] = useState<Open>(null);
  const [tab, setTab] = useState<"plan" | "channels">("plan");
  const dirty = useRef(false);
  const copy = SOCIAL_COPY[lang];

  // The browser's back button returns to the plan, not out of the panel.
  useEffect(() => {
    if (!open) return;
    const back = () => {
      if (dirty.current && !window.confirm(copy.discard)) {
        window.history.pushState({ social: true }, "");
        return;
      }
      dirty.current = false;
      setOpen(null);
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [open, copy]);

  const show = (next: NonNullable<Open>) => {
    if (!open) window.history.pushState({ social: true }, "");
    setOpen(next);
  };
  const close = () => window.history.back();

  if (error || !data) {
    return error ? (
      <p className="adm-ov-alert" role="alert">
        {shared.failed} <button type="button" className="adm-ov-btn" onClick={retry}>{shared.retry}</button>
      </p>
    ) : (
      <p role="status">{shared.loading}</p>
    );
  }

  if (open?.id === "drill") {
    return (
      <Compose
        lang={lang}
        session={session}
        data={data}
        dirty={dirty}
        onDone={() => {
          retry();
          dirty.current = false;
          close();
        }}
        onClose={close}
      />
    );
  }
  if (open) {
    return (
      <PostForm
        owner={owner}
        key={open.id}
        lang={lang}
        session={session}
        data={data}
        post={data.posts.find((item) => item.id === open.id) ?? null}
        day={open.day}
        dirty={dirty}
        onDone={() => {
          retry();
          dirty.current = false;
          close();
        }}
        onClose={close}
      />
    );
  }
  const tabs = (
    <div className="adm-ov-seg" role="group" aria-label="Social Media">
      {(["plan", "channels"] as const).map((id) => (
        <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>{CHANNELS_COPY[lang].tabs[id]}</button>
      ))}
    </div>
  );
  return tab === "plan"
    ? <Plan lang={lang} data={data} onOpen={show} tabs={tabs} />
    : <Channels lang={lang} session={session} accounts={data.accounts_list ?? []} owner={owner} tabs={tabs} onSaved={retry} />;
}

function Plan({ lang, data, onOpen, tabs }: { lang: Lang; data: SocialOverview; onOpen: (open: NonNullable<Open>) => void; tabs: ReactNode }) {
  const copy = SOCIAL_COPY[lang];
  const [offset, setOffset] = useState(0);
  const now = new Date();
  const days = weekOf(now, offset);
  const planned = data.posts.filter((post) => post.scheduledAt);
  const links = data.posts.filter((post) => !post.scheduledAt);
  const todo = planned.filter((post) => ["waiting", "no-caption"].includes(statusOf(post, now)));
  const known = Object.values(data.channels).reduce((sum, n) => sum + (n ?? 0), 0);
  const sources: [string, number][] = [
    ...CHANNELS.filter((channel) => data.channels[channel]).map((channel): [string, number] => [channelName(copy, channel), data.channels[channel] ?? 0]),
    [copy.unknown, Math.max(data.accounts - known, 0)],
  ];
  const most = Math.max(...sources.map(([, n]) => n), 1);

  return (
    <>
      <div className="adm-ov-head">
        <h1>Social Media</h1>
        {tabs}
        <button type="button" className="adm-ov-btn adm-so-main" onClick={() => onOpen({ id: "drill" })}>{CHANNELS_COPY[lang].fromDrill}</button>
        <button type="button" className="adm-ov-btn" onClick={() => onOpen({ id: "new" })}>{copy.add}</button>
      </div>
      <div className="adm-ov-grid">
        <section className="adm-ov-card adm-ov-full">
          <div className="adm-so-head">
            <h2>{copy.week}</h2>
            <button type="button" className="adm-ov-btn" aria-label={copy.previousWeek} onClick={() => setOffset(offset - 1)}>‹</button>
            <span className="adm-ov-muted">{dayMonth(lang, days[0]!)} – {dayMonth(lang, days[6]!)}</span>
            <button type="button" className="adm-ov-btn" aria-label={copy.nextWeek} onClick={() => setOffset(offset + 1)}>›</button>
          </div>
          <div className="adm-so-week">
            {days.map((day) => {
              const posts = planned.filter((post) => sameDay(post.scheduledAt, day));
              const today = sameDay(now.toISOString(), day);
              return (
                <div key={day.toISOString()} className={`adm-so-day${today ? " is-today" : ""}`}>
                  <button type="button" className="adm-so-date" title={copy.add} onClick={() => onOpen({ id: "new", day })}>
                    {day.toLocaleDateString(lang, { weekday: "short", day: "numeric" })} <span aria-hidden="true">+</span>
                  </button>
                  {[...posts].reverse().map((post) => {
                    const status = statusOf(post, now);
                    return (
                      <button type="button" key={post.id} className="adm-so-post" onClick={() => onOpen({ id: post.id })}>
                        <b>{post.title}</b>
                        <span className="adm-ov-muted">{channelName(copy, post.channel)} {time(lang, post.scheduledAt!)}</span>
                        {post.approval === "waiting" && <span className="adm-ov-tag is-warn">{CHANNELS_COPY[lang].waiting}</span>}
                        <span className={`adm-ov-tag ${statusClass[status]}`}>{copy.status[status]}</span>
                      </button>
                    );
                  })}
                  {posts.length === 0 && <span className="adm-ov-muted adm-so-none">{copy.emptyDay}</span>}
                </div>
              );
            })}
          </div>
        </section>
        <section className="adm-ov-card adm-ov-full">
          <h2>{copy.todo}</h2>
          {todo.length === 0 && <p className="adm-ov-muted">{copy.nothing}</p>}
          {todo.map((post) => {
            const waiting = statusOf(post, now) === "waiting";
            return (
              <div className="adm-ov-row" key={post.id}>
                <div>
                  <strong>{waiting ? copy.askPosted(post.title) : copy.noCaption(post.title)}</strong>
                  <p className="adm-ov-muted">{waiting ? copy.askPostedHint : new Date(post.scheduledAt!).toLocaleString(lang, { dateStyle: "short", timeStyle: "short" })}</p>
                </div>
                <button type="button" className="adm-ov-btn" onClick={() => onOpen({ id: post.id })}>{copy.open}</button>
              </div>
            );
          })}
        </section>
        <section className={`adm-ov-card ${data.sourceOn ? "adm-ov-wide" : "adm-ov-full"}`}>
          <h2>{data.sourceOn ? copy.results : copy.visits}</h2>
          {!data.sourceOn && <p className="adm-ov-muted">{copy.sourceOff}</p>}
          {data.posts.length === 0 ? (
            <p className="adm-ov-muted">{copy.noResults}</p>
          ) : (
            <table className="adm-ov-table">
              <thead>
                <tr>
                  <th scope="col">{copy.post}</th>
                  <th scope="col">{copy.visits}</th>
                  {data.sourceOn && <th scope="col">{copy.accounts}</th>}
                  {data.sourceOn && <th scope="col" className="adm-ov-extra">{copy.firstBoard}</th>}
                </tr>
              </thead>
              <tbody>
                {[...data.posts].sort((a, b) => b.hits - a.hits).map((post) => (
                  <tr key={post.id}>
                    <th scope="row">
                      <button type="button" className="adm-ov-link" onClick={() => onOpen({ id: post.id })}>{post.title}</button>
                      <span className="adm-ov-muted">
                        {channelName(copy, post.channel)}{post.scheduledAt ? `, ${dayMonth(lang, new Date(post.scheduledAt))}` : ""} · /r/{post.code}
                      </span>
                    </th>
                    <td>{post.hits}</td>
                    {data.sourceOn && <td><b>{post.signups}</b></td>}
                    {data.sourceOn && <td className="adm-ov-extra">{post.boards}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {data.sourceOn && <p className="adm-ov-muted">{copy.rule}</p>}
        </section>
        {data.sourceOn && (
          <section className="adm-ov-card adm-ov-narrow">
            <h2>{copy.sources}</h2>
            <p className="adm-ov-muted">{copy.lastDays(data.accounts)}</p>
            {sources.map(([name, n]) => (
              <div className="adm-ov-step" key={name}>
                <span>{name}</span>
                <span><span className="adm-ov-fill" style={{ width: `${(n / most) * 100}%` }} /></span>
                <span className="adm-ov-value">{n}</span>
              </div>
            ))}
          </section>
        )}
        {links.length > 0 && (
          <section className="adm-ov-card adm-ov-full">
            <h2>{copy.links}</h2>
            {links.map((post) => (
              <div className="adm-ov-row" key={post.id}>
                <div>
                  <strong>{post.title}</strong>
                  <p className="adm-ov-muted">tmcstudio.app/r/{post.code}</p>
                </div>
                <button type="button" className="adm-ov-btn" onClick={() => onOpen({ id: post.id })}>{copy.open}</button>
              </div>
            ))}
          </section>
        )}
      </div>
    </>
  );
}

type TargetKind = "animation" | "home" | "board" | "custom";

function initialValues(post: SocialPost | null, day: Date | undefined) {
  const at = day ? new Date(day.getFullYear(), day.getMonth(), day.getDate(), 18, 0).toISOString() : null;
  const target: TargetKind = !post
    ? "animation"
    : post.animationId && post.target === `/a/${post.animationId}`
      ? "animation"
      : post.target === "/" ? "home" : post.target === "/board" ? "board" : "custom";
  return {
    title: post?.title ?? "",
    channel: post?.channel ?? ("instagram" as Channel),
    accountId: post?.accountId ?? "",
    when: toLocalInput(post ? post.scheduledAt : at),
    animationId: post?.animationId ?? "",
    target,
    address: target === "custom" ? post!.target : "",
    caption: post?.caption ?? "",
    code: post?.code ?? "",
    postedUrl: post?.postedUrl ?? "",
  };
}

function PostForm({ lang, session, data, post, day, dirty, onDone, onClose, owner }: {
  owner: boolean;
  lang: Lang;
  session: CloudSession;
  data: SocialOverview;
  post: SocialPost | null;
  day?: Date;
  dirty: React.MutableRefObject<boolean>;
  /** Saved or deleted: back to the plan, read again. */
  onDone: () => void;
  onClose: () => void;
}) {
  const copy = SOCIAL_COPY[lang];
  const extra = CHANNELS_COPY[lang];
  const [values, setValues] = useState(() => initialValues(post, day));
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [sure, setSure] = useState(false);

  const set = (change: Partial<typeof values>) => {
    dirty.current = true;
    setNote(null);
    setSure(false);
    setValues({ ...values, ...change });
  };

  const taken = data.posts.filter((item) => item.id !== post?.id).map((item) => item.code);
  const code = values.code || suggestCode(values.title, values.channel, taken);
  // A visited link is already out in the world, so its end stays.
  const locked = (post?.hits ?? 0) > 0;
  // Without an animation there is nothing for "this animation" to open.
  const target = values.target === "animation" && !values.animationId ? "board" : values.target;
  const address = target === "animation" ? `/a/${values.animationId}` : target === "home" ? "/" : target === "board" ? "/board" : values.address.trim();
  const animations = data.animations.some((item) => item.id === values.animationId) || !values.animationId
    ? data.animations
    : [{ id: values.animationId, title: values.title }, ...data.animations];
  const badCode = !isCode(code) ? copy.codeHint : taken.includes(code) ? copy.codeTaken : null;
  const badAddress = !isTarget(address);
  const badUrl = values.postedUrl.trim() !== "" && !/^https:\/\/\S+$/.test(values.postedUrl.trim());
  const max = maxLength(values.channel);
  const tooLong = values.caption.length > max;
  const valid = values.title.trim() !== "" && !badCode && !badAddress && !badUrl && !tooLong;
  const accounts = (data.accounts_list ?? []).filter((item) => item.enabled || item.id === values.accountId);
  const link = `tmcstudio.app/r/${post?.code ?? code}`;

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setProblem(null);
    try {
      await task();
    } catch (failure) {
      const reason = (failure as { code?: string }).code;
      setProblem(reason === "conflict" ? extra.changedMeanwhile : copy.saveFailed);
    } finally {
      setBusy(false);
    }
  };

  const save = () => run(async () => {
    await session.read("admin_social_save", {
      p_post: {
        id: post?.id ?? "",
        code,
        title: values.title.trim(),
        channel: values.channel,
        accountId: values.accountId,
        campaign: post?.campaign ?? "",
        draftId: post?.draftId ?? "",
        lang: post?.lang ?? "pl",
        scheduledAt: fromLocalInput(values.when) ?? "",
        caption: values.caption,
        target: address,
        animationId: values.animationId,
        postedUrl: values.postedUrl.trim(),
      },
    });
    onDone();
  });

  const clipboard = (text: string) => void navigator.clipboard.writeText(text).then(
    () => setNote(copy.copied),
    () => setProblem(text),
  );

  return (
    <>
      <div className="adm-ov-head">
        <h1>{post ? copy.editPost : copy.newPost}</h1>
        <button type="button" className="adm-ov-btn" onClick={onClose}>{copy.back}</button>
      </div>
      {problem && <p className="adm-ov-alert" role="alert">{problem}</p>}
      {owner && post?.accountId && (
        <BufferPanel lang={lang} session={session} postId={post.id} scheduledAt={post.scheduledAt} unsaved={dirty.current || post.approval === "waiting"} />
      )}
      <div className="adm-ov-grid">
        <section className="adm-ov-card adm-ov-wide">
          <label className="adm-ov-field">
            <span className="adm-ov-muted">{copy.title}</span>
            <input maxLength={120} value={values.title} disabled={busy} onChange={(event) => set({ title: event.target.value })} />
          </label>
          <label className="adm-ov-field">
            <span className="adm-ov-muted">{copy.animation}</span>
            <select
              value={values.animationId}
              disabled={busy}
              onChange={(event) => {
                const picked = data.animations.find((item) => item.id === event.target.value);
                set({ animationId: event.target.value, target: event.target.value ? "animation" : values.target, title: values.title || picked?.title || "" });
              }}
            >
              <option value="">{copy.noAnimation}</option>
              {animations.map((item) => <option key={item.id} value={item.id}>{item.title || item.id.slice(0, 6)}</option>)}
            </select>
          </label>
          <p className="adm-ov-muted">{copy.animationHint}</p>
          <label className="adm-ov-field">
            <span className="adm-ov-muted">{copy.caption}</span>
            <textarea rows={6} maxLength={5000} value={values.caption} disabled={busy} onChange={(event) => set({ caption: event.target.value })} />
            <span className={tooLong ? "adm-so-bad" : "adm-ov-muted"}>{extra.count(values.caption.length, max)}</span>
          </label>
          {accounts.length > 0 && (
            <label className="adm-ov-field">
              <span className="adm-ov-muted">{extra.account}</span>
              <select
                value={values.accountId}
                disabled={busy}
                onChange={(event) => {
                  const picked = accounts.find((item) => item.id === event.target.value);
                  set({ accountId: event.target.value, channel: picked?.network ?? values.channel });
                }}
              >
                <option value="">{extra.noAccount}</option>
                {accounts.map((item) => <option key={item.id} value={item.id}>{accountName(item)}</option>)}
              </select>
            </label>
          )}
          <div className="adm-so-two">
            <label className="adm-ov-field">
              <span className="adm-ov-muted">{copy.channel}</span>
              <select value={values.channel} disabled={busy || values.accountId !== ""} onChange={(event) => set({ channel: event.target.value as Channel })}>
                {CHANNELS.map((channel) => <option key={channel} value={channel}>{channelName(copy, channel)}</option>)}
              </select>
            </label>
            <label className="adm-ov-field">
              <span className="adm-ov-muted">{copy.when}</span>
              <input type="datetime-local" value={values.when} disabled={busy} onChange={(event) => set({ when: event.target.value })} />
            </label>
          </div>
          <p className="adm-ov-muted">{copy.whenHint}</p>
          <label className="adm-ov-field">
            <span className="adm-ov-muted">{copy.target}</span>
            <select value={target} disabled={busy} onChange={(event) => set({ target: event.target.value as TargetKind })}>
              {(Object.keys(copy.targets) as TargetKind[])
                .filter((kind) => kind !== "animation" || values.animationId)
                .map((kind) => <option key={kind} value={kind}>{copy.targets[kind]}</option>)}
            </select>
          </label>
          {target === "custom" && (
            <label className="adm-ov-field">
              <span className="adm-ov-muted">{copy.address}</span>
              <input value={values.address} disabled={busy} placeholder="https://rondopedia.com/" onChange={(event) => set({ address: event.target.value })} />
              {values.address && badAddress && <span className="adm-so-bad">{copy.badAddress}</span>}
            </label>
          )}
          <label className="adm-ov-field">
            <span className="adm-ov-muted">{copy.code}</span>
            <input maxLength={40} value={code} disabled={busy || locked} onChange={(event) => set({ code: event.target.value.toLowerCase() })} />
            {locked && <span className="adm-ov-muted">{copy.codeUsed}</span>}
            {badCode && <span className="adm-so-bad">{badCode}</span>}
          </label>
          <label className="adm-ov-field">
            <span className="adm-ov-muted">{copy.postedUrl}</span>
            <input value={values.postedUrl} disabled={busy || (!owner && post?.approval !== "ok")} placeholder="https://" onChange={(event) => set({ postedUrl: event.target.value })} />
            {badUrl && <span className="adm-so-bad">{copy.badUrl}</span>}
          </label>
          {post?.approval === "waiting" && (
            <div className="adm-so-head" role="status">
              <span className="adm-ov-tag is-warn">{extra.waiting}</span>
              {owner ? (
                <button
                  type="button"
                  className="adm-ov-btn adm-so-main"
                  // What is accepted is the saved text, so unsaved changes are saved instead.
                  disabled={busy || values.caption !== post.caption}
                  onClick={() => void run(async () => {
                    await session.read("admin_social_approve", { p_id: post.id, p_updated_caption: post.caption });
                    onDone();
                  })}
                >
                  {extra.approve}
                </button>
              ) : <span className="adm-ov-muted">{extra.waitingHint}</span>}
            </div>
          )}
          <div className="adm-so-head">
            <button type="button" className="adm-ov-btn adm-so-main" disabled={busy || !valid} onClick={() => void save()}>
              {busy ? copy.saving : copy.save}
            </button>
            <span role="status" className="adm-ov-muted">{note}</span>
            {post && post.hits === 0 && post.signups === 0 && (owner || post.approval === "waiting") && (
              <button
                type="button"
                className="adm-ov-btn adm-so-remove"
                disabled={busy}
                onClick={() => {
                  if (!sure) setSure(true);
                  else void run(async () => {
                    await session.read("admin_social_delete", { p_id: post.id });
                    onDone();
                  });
                }}
              >
                {sure ? copy.confirmRemove : copy.remove}
              </button>
            )}
          </div>
        </section>
        <section className="adm-ov-card adm-ov-narrow adm-so-side">
          <h2>{copy.preview}</h2>
          <div className="adm-so-preview">
            {values.animationId && <img src={`${SITE}/a/${values.animationId}/preview.jpg`} alt="" />}
            <p className="adm-ov-letter">{values.caption}</p>
          </div>
          <h2>{copy.ready}</h2>
          <code className="adm-so-link">{link}</code>
          {/* A link works only once it is saved. */}
          <div className="adm-so-head">
            <button type="button" className="adm-ov-btn" disabled={!post} onClick={() => clipboard(`https://${link}`)}>{copy.copy}</button>
            <button type="button" className="adm-ov-btn" disabled={!values.caption} onClick={() => clipboard(values.caption)}>{copy.copyCaption}</button>
            {values.animationId && (
              <a className="adm-ov-btn adm-ov-anchor" href={`${SITE}/a/${values.animationId}`} target="_blank" rel="noreferrer">{copy.openAnimation}</a>
            )}
          </div>
          <p className="adm-ov-muted">{copy.selfPublish}</p>
        </section>
      </div>
    </>
  );
}
