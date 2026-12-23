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

function ClubCard({ lang, club, canChange, change }: {
  lang: Lang;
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
      {canChange && (
        <>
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
  const { failed, change } = useChange(session, retry);
  return (
    <>
      <div className="adm-ov-head"><h1>{copy.clubs}</h1></div>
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
          {data.length === 0 && <p className="adm-ov-full">{copy.none}</p>}
          {data.map((club) => <ClubCard key={club.id} lang={lang} club={club} canChange={canChange} change={change} />)}
        </div>
      )}
    </>
  );
}
