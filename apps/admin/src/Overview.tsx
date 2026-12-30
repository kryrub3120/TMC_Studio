import { useCallback, useEffect, useState } from "react";
import type { CloudSession, PaymentsResult } from "./cloud";
import { money, PaymentsPage, ServicesPage, useLoad, type Service } from "./Ops";
import { OPS_COPY } from "./opsCopy";
import { TeamPage } from "./Team";
import { NewsletterPage } from "./Newsletter";
import { SocialPage } from "./Social";
import { StatsPage } from "./Stats";
import { Billing } from "./Billing";
import { Offers } from "./Offers";
import { visitors, type Stats } from "./statsData";
import { STATS_COPY } from "./statsCopy";
import { ClubsPage, expiringClubs, GrantSection, type Club } from "./Clubs";
import { CLUBS_COPY } from "./clubsCopy";
import type { TeamRole } from "./roles";
import { OVERVIEW_COPY, type OverviewCopy } from "./overviewCopy";
import type { Lang } from "./types";
import "./overview.css";

export const SECTIONS = ["dashboard", "users", "clubs", "payments", "offers", "stats", "social", "newsletter", "drills", "team", "services"] as const;
export type Section = (typeof SECTIONS)[number];

/** The section survives a reload through the address (#users). */
export function readSection(hash: string = window.location.hash): Section {
  const id = hash.slice(1);
  return SECTIONS.find((section) => section === id) ?? "dashboard";
}

interface Dashboard {
  accounts: number;
  paying: number;
  active: number;
  activeSince: string | null;
  new: number;
  newWithBoard: number;
  newAnimated: number;
  newPaying: number;
  weeks: { from: string; to: string; count: number }[];
  outdated: { code: string; title: string }[];
  log: { at: string; action: string; target: string | null; actor: string }[];
}

interface Row {
  id: string;
  name: string;
  email: string;
  plan: string;
  joinedAt: string;
  lastSeenAt: string | null;
  boards: number;
}

interface Person extends Row {
  lastSignInAt: string | null;
  animated: boolean;
  providers: string[];
  clubs: { name: string; role: string }[];
}

type Filter = keyof OverviewCopy["filters"];

/** Loads again when a key part changes. Never shows zero for data it does not have. */
function useRead<T>(session: CloudSession, name: string, args: Record<string, unknown>, delayMs = 0) {
  const [state, setState] = useState<{ key: string; data?: T; failed?: boolean }>({ key: "" });
  const [attempt, setAttempt] = useState(0);
  const key = `${name}:${JSON.stringify(args)}:${attempt}`;
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      session
        .read(name, args)
        .then((data) => !cancelled && setState({ key, data: data as T }))
        .catch(() => !cancelled && setState({ key, failed: true }));
    }, delayMs);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // `key` stands for name, args and attempt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, session]);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  return { data: state.data, failed: state.key === key && state.failed === true, retry };
}

function formatDate(lang: Lang, value: string | null, fallback: string): string {
  return value ? new Date(value).toLocaleDateString(lang) : fallback;
}

function Failure({ copy, retry }: { copy: OverviewCopy; retry: () => void }) {
  return (
    <p className="adm-ov-alert" role="alert">
      {copy.failed}{" "}
      <button type="button" className="adm-ov-btn" onClick={retry}>
        {copy.retry}
      </button>
    </p>
  );
}

function DashboardPage({
  lang,
  session,
  devices,
  onSecurity,
  onOpen,
  onIdle,
  role,
}: {
  role: CloudSession["role"];
  lang: Lang;
  session: CloudSession;
  devices: number | null;
  onSecurity: () => void;
  onOpen: (section: Section) => void;
  onIdle: () => void;
}) {
  const copy = OVERVIEW_COPY[lang];
  const [days, setDays] = useState(30);
  const { data, failed, retry } = useRead<Dashboard>(session, "admin_dashboard", { p_days: days });
  const [week, setWeek] = useState(11);
  const ops = OPS_COPY[lang];
  // Stripe and the service checks load on their own: the dashboard never waits for them.
  const seesMoney = role === "owner";
  const payments = useLoad<PaymentsResult>(
    useCallback(() => (seesMoney ? session.payments() : Promise.reject({ code: "no-access" })), [session, seesMoney]),
  );
  const services = useLoad<Service[]>(
    useCallback(
      () => (role === "owner" || role === "viewer"
        ? (session.read("admin_services", {}) as Promise<Service[]>)
        : Promise.resolve([])),
      [session, role],
    ),
  );

  const clubs = useLoad<Club[]>(
    useCallback(
      () => (role === "content" || role === "newsletter"
        ? Promise.resolve([])
        : (session.read("admin_clubs", {}) as Promise<Club[]>)),
      [session, role],
    ),
  );
  const waiting = useLoad<{ reviews: number; posts: number }>(
    useCallback(async () => {
      if (role !== "owner") return { reviews: 0, posts: 0 };
      const [reviews, social] = await Promise.all([
        session.read("admin_reviews", {}) as Promise<{ status: string }[]>,
        session.read("admin_social_overview", {}) as Promise<{ posts: { approval?: string }[] }>,
      ]);
      return {
        reviews: reviews.filter((item) => item.status === "review").length,
        posts: social.posts.filter((post) => post.approval === "waiting").length,
      };
    }, [session, role]),
  );
  // Visitors come from the nightly copy, so the dashboard never waits for Google.
  const traffic = useLoad<Stats | null>(
    useCallback(
      () => (role === "owner" || role === "viewer"
        ? (session.read("admin_stats", { p_days: 28 }) as Promise<Stats>)
        : Promise.resolve(null)),
      [session, role],
    ),
  );
  const seen = traffic.data?.runs ? visitors(traffic.data) : null;
  const todo = data
    ? [
        ...(waiting.data?.reviews
          ? [{ title: copy.toReview(waiting.data.reviews), hint: copy.toReviewHint, action: copy.open, go: () => onOpen("drills") }]
          : []),
        ...(waiting.data?.posts
          ? [{ title: copy.toApprove(waiting.data.posts), hint: copy.toApproveHint, action: copy.open, go: () => onOpen("social") }]
          : []),
        ...expiringClubs(Array.isArray(clubs.data) ? clubs.data : []).map((club) => ({
          title: CLUBS_COPY[lang].expiring(club.name),
          hint: CLUBS_COPY[lang].until(formatDate(lang, club.grant!.until, "")),
          action: copy.open,
          go: () => onOpen("clubs"),
        })),
        ...(payments.data?.failed.count
          ? [{ title: ops.todoFailed(payments.data.failed.count), hint: ops.todoFailedHint, action: copy.open, go: () => onOpen("payments") }]
          : []),
        ...(Array.isArray(services.data) ? services.data : [])
          .filter((item) => item.state === "down" || item.state === "warn")
          .map((item) => ({
            title: ops.todoService(ops.names[item.id] ?? item.id),
            hint: ops.states[item.state],
            action: copy.open,
            go: () => onOpen("services"),
          })),
        ...(devices === 0 ? [{ title: copy.noCode, hint: copy.noCodeHint, action: copy.turnOn, go: onSecurity }] : []),
        ...(devices === 1 ? [{ title: copy.oneDevice, hint: copy.oneDeviceHint, action: copy.open, go: onSecurity }] : []),
        ...data.outdated.map((item) => ({
          title: copy.outdated(item.title),
          hint: copy.outdatedHint(item.code),
          action: copy.open,
          go: () => onOpen("drills"),
        })),
      ]
    : [];
  const journey = data ? [data.new, data.newWithBoard, data.newAnimated, data.newPaying] : [];
  const top = Math.max(1, ...(data?.weeks.map((item) => item.count) ?? []));
  const picked = data?.weeks[week];

  return (
    <>
      <div className="adm-ov-head">
        <h1>{copy.sections.dashboard}</h1>
        <div className="adm-ov-seg" role="group" aria-label={copy.period}>
          {[7, 30, 90].map((value) => (
            <button key={value} type="button" aria-pressed={days === value} onClick={() => setDays(value)}>
              {copy.days(value)}
            </button>
          ))}
        </div>
      </div>
      {failed && <Failure copy={copy} retry={retry} />}
      {!data && !failed && <p role="status">{copy.loading}</p>}
      {data && (
        <div className="adm-ov-grid">
          <section className="adm-ov-card adm-ov-wide">
            <h2>{copy.todo}</h2>
            {todo.length === 0 && <p className="adm-ov-muted">{copy.nothing}</p>}
            {todo.map((item) => (
              <div className="adm-ov-row" key={item.title + item.hint}>
                <div>
                  <strong>{item.title}</strong>
                  <p className="adm-ov-muted">{item.hint}</p>
                </div>
                <button type="button" className="adm-ov-btn" onClick={item.go}>
                  {item.action}
                </button>
              </div>
            ))}
          </section>
          <section className="adm-ov-card adm-ov-narrow">
            <h2>{copy.numbers}</h2>
            <dl className="adm-ov-kpi">
              <div>
                <dt>{copy.accounts}</dt>
                <dd>{data.accounts}</dd>
                <dd className="adm-ov-note">{copy.inPeriod(data.new)}</dd>
              </div>
              <div>
                <dt>{copy.active}</dt>
                {data.activeSince ? (
                  <>
                    <dd>{data.active}</dd>
                    <dd className="adm-ov-note">
                      {copy.activeHint(days)}, {copy.activeSince(formatDate(lang, data.activeSince, ""))}
                    </dd>
                  </>
                ) : (
                  <dd className="adm-ov-note">{copy.notYet}</dd>
                )}
              </div>
              <div>
                <dt>{copy.paying}</dt>
                <dd>{data.paying}</dd>
                <dd className="adm-ov-note">{copy.payingHint}</dd>
              </div>
              {traffic.data?.runs && (
              <div>
                <dt>{STATS_COPY[lang].visitors}, {copy.days(28)}</dt>
                {seen === null ? <dd className="adm-ov-note">{STATS_COPY[lang].notConnected}</dd> : <dd>{seen}</dd>}
              </div>
              )}
              {seesMoney && (
              <div>
                <dt>{copy.revenue}</dt>
                {payments.data ? (
                  <>
                    <dd>{money(lang, payments.data.mrr)}</dd>
                    <dd className="adm-ov-note">
                      {payments.data.stale
                        ? ops.stale(new Date(payments.data.readAt).toLocaleString(lang))
                        : `${ops.cancellations} ${ops.last30}: ${payments.data.cancellations}`}
                    </dd>
                  </>
                ) : (
                  <dd className="adm-ov-note">
                    {payments.error === "not-configured" ? ops.notConfigured : payments.error ? ops.noAnswer : copy.loading}
                  </dd>
                )}
              </div>
              )}
            </dl>
          </section>
          <section className="adm-ov-card adm-ov-wide">
            <h2>{copy.journey}</h2>
            <p className="adm-ov-muted">{copy.journeyHint}</p>
            {journey.map((value, index) => (
              <div className="adm-ov-step" key={copy.steps[index]}>
                <span>{copy.steps[index]}</span>
                <span className="adm-ov-track">
                  <span className="adm-ov-fill" style={{ width: `${data.new ? (value / data.new) * 100 : 0}%` }} />
                </span>
                <span className="adm-ov-value">
                  <strong>{value}</strong>
                  {index > 0 && data.new > 0 && <span className="adm-ov-muted"> {Math.round((value / data.new) * 100)}%</span>}
                </span>
              </div>
            ))}
            {data.new > data.newWithBoard && (
              <div className="adm-ov-row">
                <p>{copy.idle(data.new - data.newWithBoard)}</p>
                <button type="button" className="adm-ov-btn" onClick={onIdle}>
                  {copy.showIdle}
                </button>
              </div>
            )}
          </section>
          <section className="adm-ov-card adm-ov-narrow">
            <h2>{copy.newAccounts}</h2>
            <div className="adm-ov-bars">
              {data.weeks.map((item, index) => (
                <button
                  key={item.from}
                  type="button"
                  aria-label={copy.week(formatDate(lang, item.from, ""), formatDate(lang, item.to, ""), item.count)}
                  aria-pressed={week === index}
                  onClick={() => setWeek(index)}
                  onMouseEnter={() => setWeek(index)}
                  onFocus={() => setWeek(index)}
                >
                  <span style={{ height: `${(item.count / top) * 100}%` }} />
                </button>
              ))}
            </div>
            {picked && (
              <p className="adm-ov-muted">
                {copy.week(formatDate(lang, picked.from, ""), formatDate(lang, picked.to, ""), picked.count)}
              </p>
            )}
          </section>
          <section className="adm-ov-card adm-ov-full">
            <h2>{copy.changes}</h2>
            {data.log.length === 0 && <p className="adm-ov-muted">{copy.noChanges}</p>}
            {data.log.map((entry) => (
              <div className="adm-ov-row" key={entry.at + entry.action + entry.target}>
                <div>
                  <p>
                    {copy.actions[entry.action] ?? entry.action}
                    {entry.action.startsWith("drill_") && entry.target ? `: ${entry.target}` : ""}
                  </p>
                  <p className="adm-ov-muted">
                    {entry.actor}, {new Date(entry.at).toLocaleString(lang)}
                  </p>
                </div>
              </div>
            ))}
          </section>
        </div>
      )}
    </>
  );
}

function PersonCard({ lang, session, id, canChange, onClose }: { lang: Lang; session: CloudSession; id: string; canChange: boolean; onClose: () => void }) {
  const copy = OVERVIEW_COPY[lang];
  const { data, failed, retry } = useRead<Person>(session, "admin_user", { p_id: id });
  const person = data?.id === id ? data : null;
  return (
    <aside className="adm-ov-card adm-ov-person" aria-label={copy.card}>
      <button type="button" className="adm-ov-btn" autoFocus onClick={onClose}>
        {copy.close}
      </button>
      {failed && <Failure copy={copy} retry={retry} />}
      {!person && !failed && <p role="status">{copy.loading}</p>}
      {person && (
        <>
          <h2>{person.name || person.email}</h2>
          <p className="adm-ov-muted">{person.email}</p>
          <dl className="adm-ov-facts">
            <div><dt>{copy.plan}</dt><dd>{copy.plans[person.plan] ?? person.plan}</dd></div>
            <div><dt>{copy.boards}</dt><dd>{person.boards}</dd></div>
            <div><dt>{copy.joined}</dt><dd>{formatDate(lang, person.joinedAt, copy.never)}</dd></div>
            <div><dt>{copy.seen}</dt><dd>{formatDate(lang, person.lastSeenAt, copy.never)}</dd></div>
            <div><dt>{copy.lastSignIn}</dt><dd>{formatDate(lang, person.lastSignInAt, copy.never)}</dd></div>
            <div><dt>{copy.signIn}</dt><dd>{person.providers.map((p) => copy.providers[p] ?? p).join(", ")}</dd></div>
            <div>
              <dt>{copy.club}</dt>
              <dd>
                {person.clubs.map((club) => (club.role === "owner" ? `${club.name} (${copy.clubOwner})` : club.name)).join(", ") || copy.noClub}
              </dd>
            </div>
          </dl>
          <h3>{copy.journey}</h3>
          <ul className="adm-ov-journey">
            {[true, person.boards > 0, person.animated, person.plan !== "free"].map((done, index) => (
              <li key={copy.steps[index]} className={done ? "is-done" : undefined}>
                {done ? "✓" : "○"} {copy.steps[index]}
              </li>
            ))}
          </ul>
          <GrantSection lang={lang} session={session} personId={person.id} canChange={canChange} />
          <p className="adm-ov-muted">{copy.private}</p>
        </>
      )}
    </aside>
  );
}

/** The id at the end of the address of a shared animation. */
export const sharedLinkId = (address: string): string | null => /(?:^|\/[as]\/)([0-9a-f]{32})\/?(?:[?#].*)?$/.exec(address.trim())?.[1] ?? null;

/** Switches off a reported link; the server checks the role and writes the change log. */
function SharedLinkOff({ lang, session }: { lang: Lang; session: CloudSession }) {
  const copy = OVERVIEW_COPY[lang];
  const [address, setAddress] = useState("");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const id = sharedLinkId(address);
    if (!id) return setNote(copy.link.wrong);
    if (!window.confirm(copy.link.confirm)) return;
    setBusy(true);
    setNote("");
    try {
      const off = await session.read("admin_revoke_shared_animation", { p_id: id, p_reason: reason.trim() });
      setNote(off ? copy.link.done : copy.link.missing);
      if (off) {
        setAddress("");
        setReason("");
      }
    } catch {
      setNote(copy.failed);
    }
    setBusy(false);
  };
  return (
    <form className="adm-ov-card adm-ov-grant" onSubmit={(event) => void submit(event)}>
      <h2>{copy.link.title}</h2>
      <p className="adm-ov-muted">{copy.link.hint}</p>
      <label className="adm-ov-field">
        <span className="adm-ov-muted">{copy.link.address}</span>
        <input required maxLength={300} value={address} onChange={(event) => setAddress(event.target.value)} />
      </label>
      <label className="adm-ov-field">
        <span className="adm-ov-muted">{copy.link.reason}</span>
        <input required maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} />
      </label>
      <div>
        <button type="submit" className="adm-ov-btn" disabled={busy || !reason.trim()}>{copy.link.off}</button>
      </div>
      {note && <p role="status">{note}</p>}
    </form>
  );
}

function UsersPage({ lang, session, initialFilter, canChange }: { lang: Lang; session: CloudSession; initialFilter: Filter; canChange: boolean }) {
  const copy = OVERVIEW_COPY[lang];
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>(initialFilter);
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const { data, failed, retry } = useRead<{ total: number; rows: Row[] }>(
    session,
    "admin_users",
    { p_search: search, p_filter: filter, p_page: page },
    search ? 300 : 0,
  );
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / 10));

  return (
    <>
      <div className="adm-ov-head">
        <h1>{copy.sections.users}</h1>
      </div>
      <div className="adm-ov-tools">
        <label>
          <span className="adm-ov-muted">{copy.search}</span>
          <input
            type="search"
            maxLength={100}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(0);
            }}
          />
        </label>
        <div className="adm-ov-seg" role="group" aria-label={copy.show}>
          {(Object.keys(copy.filters) as Filter[]).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => {
                setFilter(id);
                setPage(0);
              }}
            >
              {copy.filters[id]}
            </button>
          ))}
        </div>
      </div>
      {failed && <Failure copy={copy} retry={retry} />}
      {!data && !failed && <p role="status">{copy.loading}</p>}
      {data && (
        <div className={open ? "adm-ov-split is-open" : "adm-ov-split"}>
          <section className="adm-ov-card">
            <p className="adm-ov-muted" role="status">{copy.found(data.total)}</p>
            <table className="adm-ov-table">
              <thead>
                <tr>
                  <th scope="col">{copy.person}</th>
                  <th scope="col">{copy.plan}</th>
                  <th scope="col" className="adm-ov-extra">{copy.joined}</th>
                  <th scope="col" className="adm-ov-extra">{copy.seen}</th>
                  <th scope="col" className="adm-ov-extra">{copy.boards}</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row) => (
                  <tr key={row.id}>
                    <th scope="row">
                      <button type="button" className="adm-ov-link" onClick={() => setOpen(row.id)}>
                        {row.name || row.email}
                      </button>
                      {row.name && <span className="adm-ov-muted">{row.email}</span>}
                    </th>
                    <td>{copy.plans[row.plan] ?? row.plan}</td>
                    <td className="adm-ov-extra">{formatDate(lang, row.joinedAt, copy.never)}</td>
                    <td className="adm-ov-extra">{formatDate(lang, row.lastSeenAt, copy.never)}</td>
                    <td className="adm-ov-extra">{row.boards}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="adm-ov-row">
              <button type="button" className="adm-ov-btn" disabled={page === 0} onClick={() => setPage(page - 1)}>
                {copy.previous}
              </button>
              <span className="adm-ov-muted">{copy.page(page + 1, pages)}</span>
              <button type="button" className="adm-ov-btn" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>
                {copy.next}
              </button>
            </div>
          </section>
          {open && <PersonCard key={open} lang={lang} session={session} id={open} canChange={canChange} onClose={() => setOpen(null)} />}
        </div>
      )}
      {canChange && <SharedLinkOff lang={lang} session={session} />}
    </>
  );
}

export function Overview({
  lang,
  session,
  section,
  devices,
  onSecurity,
  onOpen,
  role,
  roles,
  onPreview,
}: {
  /** The role whose view is shown (the main admin can preview others). */
  role: CloudSession["role"];
  onPreview: (role: TeamRole) => void;
  roles: readonly TeamRole[];
  lang: Lang;
  session: CloudSession;
  section: Exclude<Section, "drills">;
  /** Verified code devices of the signed-in person; null while unknown. */
  devices: number | null;
  onSecurity: () => void;
  onOpen: (section: Section) => void;
}) {
  const [usersFilter, setUsersFilter] = useState<Filter>("all");
  const canChange = role === "owner" || roles.includes("support");
  return (
    <main className="adm-ov">
      {section === "dashboard" ? (
        <DashboardPage
          lang={lang}
          session={session}
          devices={devices}
          onSecurity={onSecurity}
          onOpen={onOpen}
          role={role}
          onIdle={() => {
            setUsersFilter("idle");
            onOpen("users");
          }}
        />
      ) : section === "payments" ? (
        <>
          <PaymentsPage lang={lang} session={session} />
          <Billing lang={lang} session={session} />
        </>
      ) : section === "offers" ? (
        <Offers lang={lang} session={session} />
      ) : section === "stats" ? (
        <StatsPage lang={lang} session={session} />
      ) : section === "clubs" ? (
        <ClubsPage lang={lang} session={session} canChange={canChange} />
      ) : section === "social" ? (
        <SocialPage lang={lang} session={session} owner={role === "owner"} />
      ) : section === "newsletter" ? (
        <NewsletterPage lang={lang} session={session} canSend={role === "owner" || roles.includes("newsletter")} />
      ) : section === "team" ? (
        <TeamPage lang={lang} session={session} onPreview={onPreview} />
      ) : section === "services" ? (
        <ServicesPage lang={lang} session={session} />
      ) : (
        <UsersPage lang={lang} session={session} initialFilter={usersFilter} canChange={canChange} />
      )}
    </main>
  );
}
