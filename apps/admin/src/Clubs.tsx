/** Manual Pro (in the person card) and the Clubs screen. The server checks every change. */
import { useCallback, useState, type FormEvent } from "react";
import { CLUBS_COPY, type ClubsCopy } from "./clubsCopy";
import type { CloudSession } from "./cloud";
import { useLoad } from "./Ops";
import { OVERVIEW_COPY } from "./overviewCopy";
import type { Lang } from "./types";

interface Grant {
  id: string;
  until: string;
  reason: string;
}

export interface Club {
  id: string;
  name: string;
  teamPlan: boolean;
  seatLimit: number;
  /** A Club: every squad has its own staff. Otherwise a Team. */
  staffOnly: boolean;
  squadLimit: number;
  staffLimit: number;
  squads: number;
  modules: string[];
  grant: Grant | null;
  pending: number;
  members: { id: string; email: string; name: string; owner: boolean }[];
}

/** Clubs that keep access only thanks to a grant that ends within a week. */
export function expiringClubs(clubs: Club[], now: number = Date.now()): Club[] {
  return clubs.filter((club) =>
    !club.teamPlan && club.grant !== null && Date.parse(club.grant.until) - now <= 7 * 86_400_000);
}

const date = (lang: Lang, value: string) => new Date(value).toLocaleDateString(lang);

function GrantForm({ copy, title, onGrant }: { copy: ClubsCopy; title: string; onGrant: (days: number, reason: string) => Promise<void> }) {
  const [days, setDays] = useState(90);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    await onGrant(days, reason.trim());
    setBusy(false);
    setReason("");
  };
  return (
    <form className="adm-ov-grant" onSubmit={(event) => void submit(event)}>
      <h3>{title}</h3>
      <div className="adm-ov-seg" role="group" aria-label={title}>
        {[30, 90, 365].map((value) => (
          <button key={value} type="button" aria-pressed={days === value} onClick={() => setDays(value)}>
            {value === 365 ? copy.year : copy.days(value)}
          </button>
        ))}
      </div>
      <label className="adm-ov-field">
        <span className="adm-ov-muted">{copy.reason}</span>
        <input required maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} />
      </label>
      <div>
        <button type="submit" className="adm-ov-btn" disabled={busy || !reason.trim()}>{copy.grant}</button>
      </div>
    </form>
  );
}

/** Runs a change, shows a failure and reloads either way. */
function useChange(session: CloudSession, reload: () => void) {
  const [failed, setFailed] = useState(false);
  const change = useCallback(
    async (name: string, args: Record<string, unknown>) => {
      setFailed(false);
      try {
        await session.read(name, args);
      } catch {
        setFailed(true);
      }
      reload();
    },
    [session, reload],
  );
  return { failed, change };
}

export function GrantSection({ lang, session, personId, canChange }: { lang: Lang; session: CloudSession; personId: string; canChange: boolean }) {
  const copy = CLUBS_COPY[lang];
  const load = useCallback(
    () => session.read("admin_user_grant", { p_user_id: personId }) as Promise<{ grant: Grant | null }>,
    [session, personId],
  );
  const { data, retry } = useLoad<{ grant: Grant | null }>(load);
  const { failed, change } = useChange(session, retry);
  if (!data) return null;
  const grant = data.grant;
  return (
    <>
      {failed && <p className="adm-ov-alert" role="alert">{copy.failed}</p>}
      {grant && <p>{copy.grantedPro(date(lang, grant.until), grant.reason)}</p>}
      {grant && canChange && (
        <div>
          <button
            type="button"
            className="adm-ov-btn"
            onClick={() => {
              if (window.confirm(copy.confirmTakeBack)) void change("admin_end_grant", { p_grant_id: grant.id });
            }}
          >
            {copy.takeBack}
          </button>
        </div>
      )}
      {!grant && canChange && (
        <>
          <GrantForm
            copy={copy}
            title={copy.givePro}
            onGrant={(days, reason) => change("admin_grant_pro", { p_user_id: personId, p_days: days, p_reason: reason })}
          />
          <p className="adm-ov-muted">{copy.note}</p>
        </>
      )}
    </>
  );
}

export interface ClubInvitations {
  people: { id: string; clubId: string; email: string }[];
  clubs: { id: string; name: string; email: string }[];
}

type Send = (payload: Record<string, unknown>) => Promise<boolean>;

function Withdraw({ copy, id, change }: { copy: ClubsCopy; id: string; change: (name: string, args: Record<string, unknown>) => Promise<void> }) {
  return (
    <button type="button" className="adm-ov-btn" onClick={() => void change("admin_revoke_club_invitation", { p_id: id })}>
      {copy.withdraw}
    </button>
  );
}

function InviteForm({ copy, clubId, send }: { copy: ClubsCopy; clubId: string; send: Send }) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="adm-ov-row"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        if (await send({ action: "invite", clubId, email: email.trim() })) setEmail("");
        setBusy(false);
      }}
    >
      <label className="adm-ov-field">
        <span className="adm-ov-muted">{copy.addPerson}</span>
        <input type="email" required placeholder={copy.email} value={email} onChange={(event) => setEmail(event.target.value)} />
      </label>
      <button type="submit" className="adm-ov-btn" disabled={busy || !email.trim()}>{copy.invite}</button>
    </form>
  );
}

function NewClubForm({ copy, send }: { copy: ClubsCopy; send: Send }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [seats, setSeats] = useState("5");
  const [days, setDays] = useState<number | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const limit = Number(seats);
  const ready = name.trim() && email.trim() && Number.isInteger(limit) && limit >= 1 && limit <= 500 && (days === null || reason.trim());
  return (
    <form
      className="adm-ov-card adm-ov-full adm-ov-grant"
      aria-label={copy.newClub}
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        const done = await send({ action: "create", name: name.trim(), email: email.trim(), seats: limit, days, reason: reason.trim() || null });
        setBusy(false);
        if (done) {
          setName("");
          setEmail("");
          setReason("");
        }
      }}
    >
      <label className="adm-ov-field">
        <span className="adm-ov-muted">{copy.clubName}</span>
        <input required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <label className="adm-ov-field">
        <span className="adm-ov-muted">{copy.ownerEmail}</span>
        <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
      </label>
      <label className="adm-ov-field">
        <span className="adm-ov-muted">{copy.seatLimit}</span>
        <input type="number" min={1} max={500} value={seats} onChange={(event) => setSeats(event.target.value)} />
      </label>
      <div className="adm-ov-seg" role="group" aria-label={copy.giveAccess}>
        {[null, 30, 90, 365].map((value) => (
          <button key={value ?? 0} type="button" aria-pressed={days === value} onClick={() => setDays(value)}>
            {value === null ? copy.noGrant : value === 365 ? copy.year : copy.days(value)}
          </button>
        ))}
      </div>
      {days !== null && (
        <label className="adm-ov-field">
          <span className="adm-ov-muted">{copy.reason}</span>
          <input required maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} />
        </label>
      )}
      <div>
        <button type="submit" className="adm-ov-btn" disabled={busy || !ready}>{copy.create}</button>
      </div>
    </form>
  );
}

function PlanForm({ copy, club, change }: { copy: ClubsCopy; club: Club; change: (name: string, args: Record<string, unknown>) => Promise<void> }) {
  const [staffOnly, setStaffOnly] = useState(club.staffOnly);
  const [squads, setSquads] = useState(String(club.squadLimit));
  const [staff, setStaff] = useState(String(club.staffLimit));
  // A Team has one squad that everyone sees.
  const squadLimit = staffOnly ? Number(squads) : 1;
  const staffLimit = Number(staff);
  const valid = Number.isInteger(squadLimit) && squadLimit >= 1 && squadLimit <= 500
    && Number.isInteger(staffLimit) && staffLimit >= 1 && staffLimit <= 50;
  const changed = staffOnly !== club.staffOnly || squadLimit !== club.squadLimit || staffLimit !== club.staffLimit;
  return (
    <form
      className="adm-ov-row"
      onSubmit={(event) => {
        event.preventDefault();
        void change("admin_set_club_plan", {
          p_organization_id: club.id, p_staff_only: staffOnly, p_squads: squadLimit, p_staff: staffLimit, p_modules: club.modules,
        });
      }}
    >
      <div className="adm-ov-seg" role="group" aria-label={copy.kind}>
        {[false, true].map((value) => (
          <button key={String(value)} type="button" aria-pressed={staffOnly === value} onClick={() => setStaffOnly(value)}>
            {value ? copy.club : copy.team}
          </button>
        ))}
      </div>
      {staffOnly && (
        <>
          <label className="adm-ov-field">
            <span className="adm-ov-muted">{copy.squadLimit}</span>
            <input type="number" min={1} max={500} value={squads} onChange={(event) => setSquads(event.target.value)} />
          </label>
          <label className="adm-ov-field">
            <span className="adm-ov-muted">{copy.staffLimit}</span>
            <input type="number" min={1} max={50} value={staff} onChange={(event) => setStaff(event.target.value)} />
          </label>
        </>
      )}
      <button type="submit" className="adm-ov-btn" disabled={!valid || !changed}>{copy.save}</button>
    </form>
  );
}

function ClubCard({ lang, club, canChange, change, send, invited }: {
  lang: Lang;
  send: Send;
  invited: ClubInvitations["people"];
  club: Club;
  canChange: boolean;
  change: (name: string, args: Record<string, unknown>) => Promise<void>;
}) {
  const copy = CLUBS_COPY[lang];
  const [seats, setSeats] = useState(String(club.seatLimit));
  const wanted = Number(seats);
  return (
    <section className="adm-ov-card adm-ov-full" aria-label={club.name}>
      <div className="adm-ov-head">
        <h2>{club.name}</h2>
        <span className="adm-ov-tag">
          {club.grant ? copy.granted(date(lang, club.grant.until)) : club.teamPlan ? copy.teamPlan : copy.noAccess}
        </span>
      </div>
      <p className="adm-ov-muted">
        {`${club.staffOnly ? copy.club : copy.team}. `}
        {club.staffOnly ? `${copy.squadCount(club.squads, club.squadLimit)}. ` : ""}
        {copy.seats(club.members.length + club.pending, club.seatLimit)}
        {club.pending > 0 ? `. ${copy.pending(club.pending)}` : ""}
      </p>
      {club.members.map((member) => (
        <div className="adm-ov-row" key={member.id}>
          <div>
            <strong>{member.name || member.email}</strong>
            <p className="adm-ov-muted">
              {member.name ? member.email : ""}
              {member.owner ? ` (${copy.owner})` : ""}
            </p>
          </div>
          {canChange && !member.owner && (
            <button
              type="button"
              className="adm-ov-btn"
              onClick={() => {
                if (window.confirm(copy.confirmRemove(member.name || member.email)))
                  void change("admin_remove_club_member", { p_organization_id: club.id, p_user_id: member.id });
              }}
            >
              {copy.remove}
            </button>
          )}
        </div>
      ))}
      {invited.map((invitation) => (
        <div className="adm-ov-row" key={invitation.id}>
          <p className="adm-ov-muted">{copy.invited(invitation.email)}</p>
          {canChange && <Withdraw copy={copy} id={invitation.id} change={change} />}
        </div>
      ))}
      {canChange && (
        <>
          {(club.teamPlan || club.grant) && <InviteForm copy={copy} clubId={club.id} send={send} />}
          <PlanForm copy={copy} club={club} change={change} />
          <form
            className="adm-ov-row"
            onSubmit={(event) => {
              event.preventDefault();
              void change("admin_set_club_seats", { p_organization_id: club.id, p_seats: wanted });
            }}
          >
            <label className="adm-ov-field">
              <span className="adm-ov-muted">{copy.seatLimit}</span>
              <input type="number" min={1} max={500} value={seats} onChange={(event) => setSeats(event.target.value)} />
            </label>
            <button type="submit" className="adm-ov-btn" disabled={!Number.isInteger(wanted) || wanted < 1 || wanted > 500 || wanted === club.seatLimit}>
              {copy.save}
            </button>
          </form>
          {club.grant ? (
            <div>
              <button
                type="button"
                className="adm-ov-btn"
                onClick={() => {
                  if (window.confirm(copy.confirmTakeBack)) void change("admin_end_grant", { p_grant_id: club.grant!.id });
                }}
              >
                {copy.takeBack}
              </button>
            </div>
          ) : (
            <GrantForm
              copy={copy}
              title={copy.giveAccess}
              onGrant={(days, reason) => change("admin_grant_club", { p_organization_id: club.id, p_days: days, p_reason: reason })}
            />
          )}
        </>
      )}
    </section>
  );
}

export function ClubsPage({ lang, session, canChange }: { lang: Lang; session: CloudSession; canChange: boolean }) {
  const copy = CLUBS_COPY[lang];
  const shared = OVERVIEW_COPY[lang];
  const load = useCallback(() => session.read("admin_clubs", {}) as Promise<Club[]>, [session]);
  const { data, error, retry } = useLoad<Club[]>(load);
  const loadInvitations = useCallback(() => session.read("admin_club_invitations_list", {}) as Promise<ClubInvitations>, [session]);
  const invitations = useLoad<ClubInvitations>(loadInvitations);
  const reload = useCallback(() => {
    retry();
    invitations.retry();
  }, [retry, invitations.retry]);
  const { failed, change } = useChange(session, reload);
  const [adding, setAdding] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [result, setResult] = useState<{ email: string; link: string | null; sent: boolean } | null>(null);
  const send: Send = async (payload) => {
    setProblem(null);
    setResult(null);
    try {
      const answer = await session.clubAction({ ...payload, lang });
      setResult({ email: String(payload.email), ...answer });
      if (payload.action === "create") setAdding(false);
      reload();
      return true;
    } catch (failure) {
      const code = (failure as { code?: string }).code ?? "";
      setProblem((copy.refused as Record<string, string>)[code] ?? copy.failed);
      return false;
    }
  };
  const people = invitations.data?.people ?? [];
  const waiting = invitations.data?.clubs ?? [];
  return (
    <>
      <div className="adm-ov-head">
        <h1>{copy.clubs}</h1>
        {canChange && (
          <button type="button" className="adm-ov-btn" aria-expanded={adding} onClick={() => setAdding(!adding)}>
            {copy.newClub}
          </button>
        )}
      </div>
      {problem && <p className="adm-ov-alert" role="alert">{problem}</p>}
      {failed && <p className="adm-ov-alert" role="alert">{copy.failed}</p>}
      {error && (
        <p className="adm-ov-alert" role="alert">
          {shared.failed}{" "}
          <button type="button" className="adm-ov-btn" onClick={retry}>{shared.retry}</button>
        </p>
      )}
      {!data && !error && <p role="status">{shared.loading}</p>}
      {data && (
        <div className="adm-ov-grid">
          {result && (
            <section className="adm-ov-card adm-ov-full" role="status">
              <p>{result.link === null ? copy.created : result.sent ? copy.sent(result.email) : copy.notSent}</p>
              {result.link && (
                <label className="adm-ov-field">
                  <span className="adm-ov-muted">{copy.linkLabel}</span>
                  <input readOnly value={result.link} onFocus={(event) => event.target.select()} />
                </label>
              )}
            </section>
          )}
          {adding && <NewClubForm copy={copy} send={send} />}
          {waiting.length > 0 && (
            <section className="adm-ov-card adm-ov-full" aria-label={copy.waiting}>
              <h2>{copy.waiting}</h2>
              <p className="adm-ov-muted">{copy.waitingNote}</p>
              {waiting.map((club) => (
                <div className="adm-ov-row" key={club.id}>
                  <div>
                    <strong>{club.name}</strong>
                    <p className="adm-ov-muted">{club.email}</p>
                  </div>
                  {canChange && <Withdraw copy={copy} id={club.id} change={change} />}
                </div>
              ))}
            </section>
          )}
          {data.length === 0 && <p className="adm-ov-full">{copy.none}</p>}
          {data.map((club) => (
            <ClubCard key={club.id} lang={lang} club={club} canChange={canChange} change={change} send={send}
              invited={people.filter((invitation) => invitation.clubId === club.id)} />
          ))}
        </div>
      )}
    </>
  );
}
