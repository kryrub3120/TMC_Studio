/** Team screen (main admin only). The server checks every change again. */
import { useCallback, useState, type FormEvent } from "react";
import type { CloudSession } from "./cloud";
import { useLoad } from "./Ops";
import { OVERVIEW_COPY } from "./overviewCopy";
import { TEAM_ROLES, type TeamRole } from "./roles";
import { TEAM_COPY } from "./teamCopy";
import type { Lang } from "./types";

interface TeamData {
  members: { id: string; email: string; name: string; role: TeamRole; roles?: TeamRole[]; since: string }[];
  invitations: { id: string; email: string; role: string; expiresAt: string }[];
}

const toggle = (list: readonly TeamRole[], id: TeamRole): TeamRole[] =>
  list.includes(id) ? list.filter((item) => item !== id) : [...list, id];

export function TeamPage({ lang, session, onPreview }: { lang: Lang; session: CloudSession; onPreview: (role: TeamRole) => void }) {
  const copy = TEAM_COPY[lang];
  const shared = OVERVIEW_COPY[lang];
  const load = useCallback(() => session.read("admin_team", {}) as Promise<TeamData>, [session]);
  const { data, error, retry } = useLoad<TeamData>(load);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [roles, setRoles] = useState<TeamRole[]>(["viewer"]);
  const [editing, setEditing] = useState<{ id: string; roles: TeamRole[] } | null>(null);
  const names = (list: readonly string[]) => list.map((id) => copy.roles[id as TeamRole]?.name ?? id).join(", ");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [result, setResult] = useState<{ email: string; link: string; sent: boolean } | null>(null);
  const [copied, setCopied] = useState(false);
  const date = (value: string) => new Date(value).toLocaleDateString(lang);

  const invite = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setProblem(null);
    setResult(null);
    setCopied(false);
    try {
      const answer = await session.invite(email.trim(), roles, lang);
      setResult({ email: email.trim(), ...answer });
      setEmail("");
      setOpen(false);
      retry();
    } catch (failure) {
      setProblem((failure as { code?: string }).code === "invalid-input" ? copy.badEmail : copy.inviteFailed);
    } finally {
      setBusy(false);
    }
  };

  const change = async (name: string, args: Record<string, unknown>) => {
    setProblem(null);
    try {
      await session.read(name, args);
    } catch {
      setProblem(copy.failed);
    }
    retry();
  };

  return (
    <>
      <div className="adm-ov-head">
        <h1>{copy.team}</h1>
        <button type="button" className="adm-ov-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
          {copy.invite}
        </button>
      </div>
      {problem && <p className="adm-ov-alert" role="alert">{problem}</p>}
      {error && (
        <p className="adm-ov-alert" role="alert">
          {shared.failed}{" "}
          <button type="button" className="adm-ov-btn" onClick={retry}>{shared.retry}</button>
        </p>
      )}
      <div className="adm-ov-grid">
        {result && (
          <section className="adm-ov-card adm-ov-full" role="status">
            <p>{result.sent ? copy.sent(result.email) : copy.notSent}</p>
            <label className="adm-ov-field">
              <span className="adm-ov-muted">{copy.linkLabel}</span>
              <input readOnly value={result.link} onFocus={(event) => event.target.select()} />
            </label>
            <div>
              <button
                type="button"
                className="adm-ov-btn"
                onClick={() => void navigator.clipboard?.writeText(result.link).then(() => setCopied(true))}
              >
                {copied ? copy.copied : copy.copyLink}
              </button>
            </div>
          </section>
        )}
        {open && (
          <form className="adm-ov-card adm-ov-full" onSubmit={(event) => void invite(event)}>
            <label className="adm-ov-field">
              <span className="adm-ov-muted">{copy.email}</span>
              <input type="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} />
            </label>
            <fieldset className="adm-ov-roles">
              <legend>{copy.what}</legend>
              {TEAM_ROLES.map((id) => (
                <button key={id} type="button" aria-pressed={roles.includes(id)} onClick={() => setRoles(toggle(roles, id))}>
                  <strong>{copy.roles[id].name}</strong>
                  <span className="adm-ov-muted">{copy.roles[id].does}</span>
                </button>
              ))}
            </fieldset>
            <div className="adm-ov-row">
              <button type="submit" className="adm-ov-btn" disabled={busy || !email.includes("@") || roles.length === 0}>
                {busy ? copy.sending : copy.send}
              </button>
              <button type="button" className="adm-ov-btn" onClick={() => setOpen(false)}>{copy.cancel}</button>
            </div>
          </form>
        )}
        <section className="adm-ov-card adm-ov-wide">
          <h2>{copy.members}</h2>
          {!data && !error && <p role="status">{shared.loading}</p>}
          {data?.members.length === 0 && <p className="adm-ov-muted">{copy.noMembers}</p>}
          {data?.members.map((member) => {
            const own = member.roles ?? [member.role];
            const open = editing?.id === member.id ? editing : null;
            return (
              <div key={member.id}>
                <div className="adm-ov-row">
                  <div>
                    <strong>{member.name || member.email}</strong>
                    <p className="adm-ov-muted">
                      {names(own)}, {copy.since(date(member.since))}
                      {member.name ? `, ${member.email}` : ""}
                    </p>
                  </div>
                  <button type="button" className="adm-ov-btn" aria-expanded={open !== null} onClick={() => setEditing(open ? null : { id: member.id, roles: own })}>
                    {copy.edit}
                  </button>
                  <button
                    type="button"
                    className="adm-ov-btn"
                    onClick={() => {
                      if (window.confirm(copy.confirmRemove(member.name || member.email)))
                        void change("admin_revoke_access", { p_user_id: member.id });
                    }}
                  >
                    {copy.remove}
                  </button>
                </div>
                {open && (
                  <div className="adm-ov-roles">
                    {TEAM_ROLES.map((id) => (
                      <button key={id} type="button" aria-pressed={open.roles.includes(id)} onClick={() => setEditing({ id: member.id, roles: toggle(open.roles, id) })}>
                        <strong>{copy.roles[id].name}</strong>
                      </button>
                    ))}
                    <button
                      type="button"
                      className="adm-ov-btn"
                      disabled={open.roles.length === 0}
                      onClick={() => {
                        setEditing(null);
                        void change("admin_set_roles", { p_user_id: member.id, p_roles: open.roles });
                      }}
                    >
                      {copy.saveRoles}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
          {!!data?.invitations.length && <h3>{copy.pending}</h3>}
          {data?.invitations.map((invitation) => (
            <div className="adm-ov-row" key={invitation.id}>
              <div>
                <strong>{invitation.email}</strong>
                <p className="adm-ov-muted">{names(invitation.role.split(","))}, {copy.until(date(invitation.expiresAt))}</p>
              </div>
              <button type="button" className="adm-ov-btn" onClick={() => void change("admin_revoke_invitation", { p_id: invitation.id })}>
                {copy.cancelInvite}
              </button>
            </div>
          ))}
        </section>
        <section className="adm-ov-card adm-ov-narrow">
          <h2>{copy.sees}</h2>
          {TEAM_ROLES.map((id) => (
            <div className="adm-ov-row" key={id}>
              <div>
                <strong>{copy.roles[id].name}</strong>
                <p className="adm-ov-muted">{copy.roles[id].does}</p>
              </div>
              <button type="button" className="adm-ov-btn" onClick={() => onPreview(id)}>{copy.preview}</button>
            </div>
          ))}
          <p className="adm-ov-muted">{copy.onlyYou}</p>
        </section>
      </div>
    </>
  );
}
