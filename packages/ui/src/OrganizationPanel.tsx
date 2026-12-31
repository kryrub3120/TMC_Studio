/**
 * Organization (Club) Panel
 * TMC Studio - Settings tab for managing a club's members and invitations.
 *
 * Pure presentational component: all data fetching / mutation happens via
 * the callbacks passed in (see apps/web/src/hooks/useOrganization.ts).
 *
 * The 'owner' answers for the club, a 'coordinator' arranges squads and staffs,
 * a 'member' works in their squads. In a Team everyone sees everything.
 */

import { useState } from 'react';
import { Section, Field, inputClass, SettingRow } from './primitives.js';
import { Button } from './Button.js';
import { Question } from './Dialog.js';
import { SquadBulkAdd, SquadRows } from './SquadList.js';
import { useTranslation } from './i18n.js';

export type OrgRole = 'owner' | 'coordinator' | 'member';
/** Only the owner invites a coordinator. */
export type InvitationRole = 'coordinator' | 'member';

export interface ClubView {
  staffOnly: boolean;
  active: boolean;
  squadLimit: number;
  staffLimit: number;
  squads: { id: string; name: string; staff: string[] }[];
}

export interface OrganizationMemberView {
  id: string;
  userId: string;
  role: OrgRole;
  email?: string;
  fullName?: string | null;
  isSelf?: boolean;
}

export interface InvitationView {
  id: string;
  email: string;
  role: InvitationRole;
  token: string;
  status: 'pending' | 'accepted' | 'revoked' | 'expired' | 'declined';
}

export interface OrganizationPanelProps {
  /** Whether the current plan allows inviting members (team plan). */
  isEnabled: boolean;
  organization: { id: string; name: string } | null;
  role: OrgRole | null;
  members: OrganizationMemberView[];
  invitations: InvitationView[];
  maxSeats: number;
  seatUsage: number;
  isLoading?: boolean;
  error?: string | null;
  /** The club's squads and limits; absent without a club. */
  club?: ClubView | null;
  /** The coach's own squad, offered to a new Team. */
  ownSquadName?: string | null;
  onSetRole?: (memberId: string, role: 'coordinator' | 'member') => Promise<void>;
  onSetStaff?: (squadId: string, userId: string, on: boolean) => Promise<void>;
  onAddSquad?: (name: string) => Promise<void>;
  /** Several squads at once: all of them or none. */
  onAddSquads?: (names: string[]) => Promise<void>;
  onCreateOrganization: (name: string, moveOwnSquad?: boolean) => Promise<void>;
  onInvite: (email: string, role?: InvitationRole, squadIds?: string[]) => Promise<InvitationView>;
  onRevokeInvitation: (invitationId: string) => Promise<void>;
  onRemoveMember: (memberId: string) => Promise<void>;
  /** Owner-only: hand the 'owner' role to another existing member. */
  onTransferOwnership: (newOwnerUserId: string) => Promise<void>;
  /** Owner-only, sole-member case: permanently delete the club. */
  onDeleteOrganization: () => Promise<void>;
  /** Build a shareable accept-invitation link from a token. */
  getInviteLink: (token: string) => string;
  onUpgrade?: () => void;
}

export function OrganizationPanel({
  isEnabled,
  organization,
  role,
  members,
  invitations,
  maxSeats,
  seatUsage,
  isLoading = false,
  error = null,
  onCreateOrganization,
  onInvite,
  onRevokeInvitation,
  onRemoveMember,
  onTransferOwnership,
  onDeleteOrganization,
  getInviteLink,
  onUpgrade,
  club,
  ownSquadName,
  onSetRole,
  onSetStaff,
  onAddSquad,
  onAddSquads,
}: OrganizationPanelProps) {
  const { t } = useTranslation();

  const [clubName, setClubName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const [moveSquad, setMoveSquad] = useState(true);
  const [inviteRole, setInviteRole] = useState<InvitationRole>('member');
  const [inviteSquads, setInviteSquads] = useState<string[]>([]);
  const [squadName, setSquadName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [isInviting, setIsInviting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [inviteSentEmail, setInviteSentEmail] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  // Owner-leaves-club flow: either transfer ownership to another member,
  // or (if the owner is the only member) delete the club entirely.
  const [transferTargetId, setTransferTargetId] = useState('');
  const [isTransferring, setIsTransferring] = useState(false);
  const [showTransferPicker, setShowTransferPicker] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  /** Whose place in the club ends after a yes: mine or another coach's. */
  const [removing, setRemoving] = useState<OrganizationMemberView | null>(null);
  const [removeFailed, setRemoveFailed] = useState(false);

  const isOwner = role === 'owner';
  const manages = isOwner || role === 'coordinator';
  const pendingInvitations = invitations.filter((inv) => inv.status === 'pending');
  const atSeatLimit = maxSeats !== Infinity && seatUsage >= maxSeats;
  const otherMembers = members.filter((m) => !m.isSelf);
  const selfMember = members.find((m) => m.isSelf);

  const askToRemove = (member: OrganizationMemberView) => {
    setRemoveFailed(false);
    setRemoving(member);
  };
  const own = removing?.isSelf ? 'leave' : 'remove';
  const removeQuestion = removing && organization && (
    <Question danger
      title={t(`organizationPanel.members.${own}Title`, { club: organization.name, name: removing.fullName || removing.email || '' })}
      description={t(`organizationPanel.members.${own}Text`)}
      error={removeFailed ? t(`organizationPanel.errors.${own === 'leave' ? 'leaveFailed' : 'changeFailed'}`) : undefined}
      cancelLabel={t('organizationPanel.members.cancel')}
      confirmLabel={t(`organizationPanel.members.${own}`)}
      onCancel={() => setRemoving(null)}
      onConfirm={async () => {
        setRemoveFailed(false);
        try {
          await onRemoveMember(removing.id);
          setRemoving(null);
        } catch {
          setRemoveFailed(true);
        }
      }} />
  );

  // ─── Locked: not on the Team plan ───────────────────────────────────
  if (!isEnabled && !organization) {
    return (
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-text">{t('organizationPanel.title')}</h3>
        <div className="rounded-lg border border-border bg-surface2 p-4 space-y-3">
          <p className="text-sm text-text">{t('organizationPanel.upsell.description')}</p>
          {onUpgrade && (
            <Button onClick={onUpgrade} variant="primary" size="sm">
              {t('organizationPanel.upsell.cta')}
            </Button>
          )}
        </div>
      </div>
    );
  }

  // ─── No organization yet: create one ────────────────────────────────
  if (!organization) {
    const handleCreate = async () => {
      if (!clubName.trim()) return;
      setLocalError(null);
      setIsCreating(true);
      try {
        await onCreateOrganization(clubName.trim(), Boolean(ownSquadName) && moveSquad);
        setClubName('');
      } catch (err) {
        setLocalError(err instanceof Error ? err.message : t('organizationPanel.errors.createFailed'));
      } finally {
        setIsCreating(false);
      }
    };

    return (
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-text">{t('organizationPanel.title')}</h3>
        <p className="text-sm text-muted">{t('organizationPanel.create.description')}</p>

        <div className="rounded-lg border border-border bg-surface2 p-3 space-y-1.5">
          <p className="text-xs font-semibold text-text uppercase tracking-wide">{t('organizationPanel.intro.title')}</p>
          <p className="text-sm text-muted">{t('organizationPanel.intro.step1')}</p>
          <p className="text-sm text-muted">{t('organizationPanel.intro.step2')}</p>
          <p className="text-sm text-muted">{t('organizationPanel.intro.step3')}</p>
        </div>

        {(localError || error) && (
          <div className="p-3 bg-red-500/20 border border-red-500/50 rounded-lg text-red-400 text-sm">
            {localError ?? error}
          </div>
        )}
        {ownSquadName && (
          <fieldset className="space-y-1.5 text-sm text-text">
            <legend className="mb-1 text-muted">{t('organizationPanel.create.haveSquad', { name: ownSquadName })}</legend>
            {[true, false].map((move) => (
              <label key={String(move)} className="flex items-start gap-2">
                <input type="radio" name="team-squad" className="mt-1" checked={moveSquad === move} onChange={() => setMoveSquad(move)} />
                {t(move ? 'organizationPanel.create.moveSquad' : 'organizationPanel.create.keepSquad')}
              </label>
            ))}
          </fieldset>
        )}
        <Field label={t('organizationPanel.create.nameLabel')}>
          <div className="flex gap-2">
            <input
              type="text"
              className={inputClass}
              placeholder={t('organizationPanel.create.namePlaceholder')}
              value={clubName}
              onChange={(e) => setClubName(e.target.value)}
              maxLength={100}
            />
            <Button onClick={handleCreate} disabled={isCreating || !clubName.trim()} variant="primary" size="sm">
              {isCreating ? t('organizationPanel.create.creating') : t('organizationPanel.create.cta')}
            </Button>
          </div>
        </Field>
      </div>
    );
  }

  // ─── Existing organization, but the current user is just a member ───
  // Owners get the full management UI below; plain members just need a
  // clear confirmation that they belong to the club and have access.
  if (!manages) {
    return (
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-text">{organization.name}</h3>

        {(localError || error) && (
          <div className="p-3 bg-red-500/20 border border-red-500/50 rounded-lg text-red-400 text-sm">
            {localError ?? error}
          </div>
        )}

        <div className="rounded-lg border border-border bg-surface2 p-4 space-y-2">
          <p className="text-sm font-medium text-text">
            {t('organizationPanel.memberAccess.title', { club: organization.name })}
          </p>
          <p className="text-sm text-muted">{t('organizationPanel.memberAccess.description')}</p>
          {club && !club.active && <p className="text-sm text-text" role="status">{t('organizationPanel.expired')}</p>}
        </div>

        {selfMember && (
          <button
            onClick={() => askToRemove(selfMember)}
            className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded-md hover:bg-red-500/10 transition-colors"
          >
            {t('organizationPanel.members.leave')}
          </button>
        )}

        {isLoading && <p className="text-xs text-muted">{t('common.loading')}</p>}
        {removeQuestion}
      </div>
    );
  }

  // ─── Existing organization, owner view ───────────────────────────────
  const handleInvite = async () => {
    const email = inviteEmail.trim().toLowerCase();
    if (!email) return;
    setLocalError(null);
    setInviteSentEmail(null);
    setIsInviting(true);
    try {
      await onInvite(email, inviteRole, inviteSquads);
      setInviteSentEmail(email);
      setInviteEmail('');
      setInviteRole('member');
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      setLocalError(
        message.startsWith('organizationPanel.errors.')
          ? t(message)
          : message || t('organizationPanel.errors.inviteFailed')
      );
    } finally {
      setIsInviting(false);
    }
  };

  const handleTransferOwnership = async () => {
    if (!transferTargetId) return;
    setLocalError(null);
    setIsTransferring(true);
    try {
      await onTransferOwnership(transferTargetId);
      setShowTransferPicker(false);
      setTransferTargetId('');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : t('organizationPanel.errors.transferFailed'));
    } finally {
      setIsTransferring(false);
    }
  };

  const handleDeleteClub = async () => {
    setLocalError(null);
    setIsDeleting(true);
    try {
      await onDeleteOrganization();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : t('organizationPanel.errors.deleteFailed'));
      setIsDeleting(false);
    }
  };

  const errorText = (err: unknown) => {
    const code = (err as { message?: string }).message ?? '';
    return t(
      code === 'squad_limit' ? 'organizationPanel.errors.squadLimit'
        : code === 'staff_limit' ? 'organizationPanel.errors.staffLimit'
          : 'organizationPanel.errors.changeFailed'
    );
  };
  const act = async (action: () => Promise<void> | undefined) => {
    setLocalError(null);
    try {
      await action();
    } catch (err) {
      setLocalError(errorText(err));
    }
  };

  const handleCopyLink = async (token: string) => {
    const link = getInviteLink(token);
    try {
      await navigator.clipboard.writeText(link);
      setCopiedToken(token);
      setTimeout(() => setCopiedToken((cur) => (cur === token ? null : cur)), 2000);
    } catch {
      // Clipboard not available — ignore, link is shown inline instead.
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-text">{organization.name}</h3>
        <p className="text-xs text-muted mt-0.5">
          {t('organizationPanel.seats', { used: seatUsage, max: maxSeats === Infinity ? '∞' : maxSeats })}
        </p>
      </div>

      {(localError || error) && (
        <div className="p-3 bg-red-500/20 border border-red-500/50 rounded-lg text-red-400 text-sm">
          {localError ?? error}
        </div>
      )}

      {club && !club.active && (
        <p className="rounded-lg border border-border bg-surface2 p-3 text-sm text-text" role="status">{t('organizationPanel.expired')}</p>
      )}

      {/* Squads and who works with each */}
      {club && (
        <Section title={t('organizationPanel.squads.title')} defaultOpen>
          <div className="space-y-3">
            {club.staffOnly ? (
              <SquadRows
                squads={club.squads}
                people={members.map((m) => ({ userId: m.userId, name: m.fullName || m.email || '' }))}
                staffLimit={club.staffLimit}
                active={club.active}
                onSetStaff={(squadId, userId, on) => void act(() => onSetStaff?.(squadId, userId, on))}
              />
            ) : club.squads.map((squad) => (
              <div key={squad.id} className="rounded-lg border border-border bg-surface2 p-3">
                <p className="text-sm font-medium text-text">{squad.name}</p>
                <p className="mt-1 text-xs text-muted">{t('organizationPanel.squads.everyone')}</p>
              </div>
            ))}
            {club.squads.length < club.squadLimit && club.active ? (
              <div className="flex gap-2">
                <input
                  className={inputClass}
                  value={squadName}
                  maxLength={40}
                  placeholder={t('organizationPanel.squads.placeholder')}
                  aria-label={t('organizationPanel.squads.add')}
                  onChange={(e) => setSquadName(e.target.value)}
                />
                <Button
                  variant="primary"
                  size="sm"
                  disabled={!squadName.trim()}
                  onClick={() => act(async () => { await onAddSquad?.(squadName.trim()); setSquadName(''); })}
                >
                  {t('organizationPanel.squads.add')}
                </Button>
              </div>
            ) : (
              <p className="text-xs text-muted">
                <a className="text-accent hover:underline" href="/pricing#club" target="_blank" rel="noreferrer">{t('organizationPanel.squads.more')}</a>
              </p>
            )}
            {club.staffOnly && club.active && onAddSquads && (
              <SquadBulkAdd squads={club.squads} squadLimit={club.squadLimit} onAddMany={onAddSquads} errorText={errorText} />
            )}
          </div>
        </Section>
      )}

      {/* How it works (collapsed reminder) */}
      <Section title={t('organizationPanel.intro.title')}>
        <div className="space-y-1.5">
          <p className="text-sm text-muted">{t('organizationPanel.intro.step1')}</p>
          <p className="text-sm text-muted">{t('organizationPanel.intro.step2')}</p>
          <p className="text-sm text-muted">{t('organizationPanel.intro.step3')}</p>
        </div>
      </Section>

      {/* Members */}
      <Section title={t('organizationPanel.members.title')} defaultOpen>
        <div className="space-y-1">
          {members.map((member) => (
            <SettingRow
              key={member.id}
              label={member.fullName || member.email || member.userId}
              description={member.email && member.fullName ? member.email : undefined}
              control={
                <div className="flex items-center gap-2">
                  {isOwner && club?.staffOnly && member.role !== 'owner' ? (
                    <select
                      className={`${inputClass} w-auto py-1 text-xs`}
                      value={member.role}
                      aria-label={member.fullName || member.email}
                      onChange={(e) => act(() => onSetRole?.(member.id, e.target.value as 'coordinator' | 'member'))}
                    >
                      <option value="member">{t('organizationPanel.roles.member')}</option>
                      <option value="coordinator">{t('organizationPanel.roles.coordinator')}</option>
                    </select>
                  ) : (
                    <span className="text-xs text-muted px-2 py-1 rounded-md bg-surface2">
                      {t(`organizationPanel.roles.${member.role}`)}
                    </span>
                  )}
                  {member.role !== 'owner' && (isOwner || member.role === 'member' || member.isSelf) ? (
                    <button
                      onClick={() => askToRemove(member)}
                      className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded-md hover:bg-red-500/10 transition-colors"
                      title={member.isSelf ? t('organizationPanel.members.leave') : t('organizationPanel.members.remove')}
                    >
                      {member.isSelf ? t('organizationPanel.members.leave') : t('organizationPanel.members.remove')}
                    </button>
                  ) : null}
                </div>
              }
            />
          ))}
        </div>

        {/* Owner "leave" flow: transfer ownership first, or delete the club
            if it has no other members. The owner role itself can never be
            removed directly (enforced by a DB trigger). */}
        <div className="mt-3 pt-3 border-t border-border space-y-2">
          {!isOwner ? null : otherMembers.length > 0 ? (
            showTransferPicker ? (
              <div className="space-y-2">
                <p className="text-xs text-muted">{t('organizationPanel.members.transferNote')}</p>
                <div className="flex items-center gap-2">
                  <select
                    className={`${inputClass} flex-1 py-1.5`}
                    value={transferTargetId}
                    onChange={(e) => setTransferTargetId(e.target.value)}
                  >
                    <option value="">{t('organizationPanel.members.transferSelect')}</option>
                    {otherMembers.map((m) => (
                      <option key={m.id} value={m.userId}>{m.fullName || m.email || m.userId}</option>
                    ))}
                  </select>
                  <Button
                    onClick={handleTransferOwnership}
                    disabled={isTransferring || !transferTargetId}
                    variant="primary"
                    size="sm"
                  >
                    {isTransferring ? t('organizationPanel.members.transferring') : t('organizationPanel.members.transferConfirm')}
                  </Button>
                  <button
                    onClick={() => { setShowTransferPicker(false); setTransferTargetId(''); }}
                    className="text-xs text-muted hover:text-text px-2 py-1"
                  >
                    {t('organizationPanel.members.cancel')}
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setShowTransferPicker(true)}
                className="text-xs text-accent hover:underline px-2 py-1"
              >
                {t('organizationPanel.members.transferOwnership')}
              </button>
            )
          ) : showDeleteConfirm ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted">{t('organizationPanel.members.deleteClubConfirm')}</span>
              <button
                onClick={handleDeleteClub}
                disabled={isDeleting}
                className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded-md hover:bg-red-500/10 transition-colors font-medium"
              >
                {isDeleting ? t('organizationPanel.members.deleting') : t('organizationPanel.members.deleteClubConfirmCta')}
              </button>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="text-xs text-muted hover:text-text px-2 py-1"
              >
                {t('organizationPanel.members.cancel')}
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded-md hover:bg-red-500/10 transition-colors"
            >
              {t('organizationPanel.members.deleteClub')}
            </button>
          )}
        </div>
      </Section>

      {/* Invite */}
      <Section title={t('organizationPanel.invite.title')} defaultOpen>
        <div className="space-y-3">
          {atSeatLimit ? (
            <div className="rounded-lg border border-border bg-surface2 p-3 text-sm text-muted">
              {t('organizationPanel.invite.seatLimitReached')}{' '}
              <a className="text-accent hover:underline" href="/pricing#club" target="_blank" rel="noreferrer">{t('organizationPanel.squads.more')}</a>
            </div>
          ) : (
            <div>
              <div className="flex gap-2">
                <input
                  type="email"
                  className={inputClass}
                  placeholder={t('organizationPanel.invite.emailPlaceholder')}
                  value={inviteEmail}
                  onChange={(e) => {
                    setInviteEmail(e.target.value);
                    setInviteSentEmail(null);
                  }}
                />
                <Button onClick={handleInvite} disabled={isInviting || !inviteEmail.trim()} variant="primary" size="sm">
                  {isInviting ? t('organizationPanel.invite.sending') : t('organizationPanel.invite.cta')}
                </Button>
              </div>
              {club?.staffOnly && (
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                  {isOwner && (
                    <label className="flex items-center gap-1.5">
                      {t('organizationPanel.invite.role')}
                      <select className={`${inputClass} w-auto py-1`} value={inviteRole} onChange={(e) => setInviteRole(e.target.value as InvitationRole)}>
                        <option value="member">{t('organizationPanel.roles.member')}</option>
                        <option value="coordinator">{t('organizationPanel.roles.coordinator')}</option>
                      </select>
                    </label>
                  )}
                  {club.squads.map((squad) => (
                    <label key={squad.id} className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={inviteSquads.includes(squad.id)}
                        onChange={(e) => setInviteSquads(e.target.checked ? [...inviteSquads, squad.id] : inviteSquads.filter((id) => id !== squad.id))}
                      />
                      {squad.name}
                    </label>
                  ))}
                </div>
              )}
              <p className="mt-2 text-xs text-muted">{t('organizationPanel.invite.shareHint')}</p>
              {inviteSentEmail && (
                <p className="mt-2 text-xs text-accent" role="status">
                  {t('organizationPanel.invite.sent', { email: inviteSentEmail })}
                </p>
              )}
            </div>
          )}

          {/* Pending invitations */}
          {pendingInvitations.length > 0 && (
            <div className="space-y-1 pt-1">
              <p className="text-xs font-medium text-muted uppercase tracking-wide">
                {t('organizationPanel.invite.pending')}
              </p>
              {pendingInvitations.map((inv) => (
                <SettingRow
                  key={inv.id}
                  label={inv.email}
                  description={t(`organizationPanel.roles.${inv.role}`)}
                  control={
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleCopyLink(inv.token)}
                        className="text-xs text-accent hover:underline px-2 py-1"
                      >
                        {copiedToken === inv.token
                          ? t('organizationPanel.invite.linkCopied')
                          : t('organizationPanel.invite.copyLink')}
                      </button>
                      <button
                        onClick={() => onRevokeInvitation(inv.id)}
                        className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded-md hover:bg-red-500/10 transition-colors"
                      >
                        {t('organizationPanel.invite.revoke')}
                      </button>
                    </div>
                  }
                />
              ))}
            </div>
          )}
        </div>
      </Section>

      {isLoading && <p className="text-xs text-muted">{t('common.loading')}</p>}
      {removeQuestion}
    </div>
  );
}
