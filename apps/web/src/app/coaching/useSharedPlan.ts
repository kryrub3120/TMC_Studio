import { useEffect, useMemo, useState } from 'react';
import { newSessionDate, planDisplayName, planNameFromTemplate, DEFAULT_SESSION_PLAN_DETAILS, type SessionPlanDetails } from '@tmc/core';
import { useTranslation } from '@tmc/ui';
import { useEntitlements } from '../../hooks/useEntitlements';
import { isSupabaseEnabled } from '../../lib/supabase';
import { useBoardStore } from '../../store';
import { useAuthStore } from '../../store/useAuthStore';
import { useUIStore } from '../../store/useUIStore';
import {
  changePlan, claimSharedPlan, findPlan, flushAllPlans, flushPlan, inSquad, movePlan, openPlanDate, planDetails, planKey,
  useSharedPlanStore,
} from '../../store/sharedPlan';
import { activeSquad, useClubStore } from '../../store/useClubStore';

/** Local calendar day as the `yyyy-mm-dd` value a plan stores. */
export function toDateValue(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-');
}

/**
 * The plan of the open day. `shared` is false for a guest (there is no second
 * project to put it in) and when the board itself is a plan.
 */
export function useSharedPlan(boardType: string | undefined, onLimit: () => void, sessionId: string | null = null) {
  const { t } = useTranslation();
  const { can } = useEntitlements();
  const userId = useAuthStore(s => s.isAuthenticated ? s.user?.id : undefined);
  // An open session is followed by its id: the board under it may be one of its exercises.
  const shared = Boolean(userId) && isSupabaseEnabled() && (boardType !== 'session' || Boolean(sessionId));
  const cloudProjects = useBoardStore(s => s.cloudProjects);
  const fetchCloudProjects = useBoardStore(s => s.fetchCloudProjects);
  const { picked, drafts, failed } = useSharedPlanStore();
  const [now] = useState(() => new Date());
  const profile = useUIStore(s => s.coachingProfile);
  const auto = toDateValue(newSessionDate(profile.sessionDefaults, now));
  const dayDate = openPlanDate(picked, toDateValue(now), auto);
  const openId = useBoardStore(s => s.cloudProjectId);
  const openPlan = useBoardStore(s => sessionId && s.cloudProjectId === sessionId ? s.document : null);
  // Editing before the list arrives would start a second plan for a day that has one.
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!shared || !userId) return;
    claimSharedPlan(userId);
    void fetchCloudProjects().finally(() => { setReady(true); flushAllPlans(); });
    window.addEventListener('online', flushAllPlans);
    return () => window.removeEventListener('online', flushAllPlans);
  }, [shared, userId, fetchCloudProjects]);

  // In a club the plan is the session of the open squad, shared with its staff.
  const activeSquadId = useClubStore(s => activeSquad(s)?.id ?? null);
  const expired = useClubStore(s => Boolean(s.club && !s.club.active));
  const listed = sessionId ? cloudProjects.find(p => p.id === sessionId) : undefined;
  const boundKey = sessionId ? Object.keys(drafts).find(key => drafts[key].id === sessionId) : undefined;
  const bound = boundKey ? drafts[boundKey] : undefined;
  const squad = sessionId
    ? bound?.squad ?? (listed?.organization_id ? listed.squad_id ?? null : null)
    : activeSquadId;
  // The stored date of a bound session; an undated one shows (and stores) the automatic day.
  const storedDate = bound?.details.date ?? openPlan?.sessionPlanDetails?.date ?? listed?.document.sessionPlanDetails?.date;
  const date = sessionId ? storedDate || auto : dayDate;
  // Two sessions of one day must not share a draft.
  const dayKey = planKey(date, squad);
  const other = sessionId && (drafts[dayKey] ? drafts[dayKey].id !== sessionId
    : (findPlan(cloudProjects, date, squad)?.id ?? sessionId) !== sessionId);
  const key = boundKey ?? (other ? `${dayKey}#${sessionId}` : dayKey);
  const draft = sessionId ? bound : drafts[dayKey];
  const existing = sessionId
    ? listed
    : draft?.id ? cloudProjects.find(p => p.id === draft.id) : findPlan(cloudProjects, date, squad);

  const fresh = useMemo(() => {
    return {
      name: planNameFromTemplate(profile.sessionDefaults?.nameTemplate, t('projects.defaultSessionNameWithDate')),
      details: {
        ...DEFAULT_SESSION_PLAN_DETAILS,
        date,
        venue: profile.sessionDefaults?.venue ?? '',
        startTime: profile.sessionDefaults?.startTime ?? '',
        microcycleDay: profile.sessionDefaults?.microcycleDay ?? '',
      } satisfies SessionPlanDetails,
    };
  }, [date, profile.sessionDefaults, t]);

  // While the plan itself is the board, its document is the newest copy.
  const stored = openPlan?.sessionPlanDetails
    ? { ...DEFAULT_SESSION_PLAN_DETAILS, ...openPlan.sessionPlanDetails }
    : existing && existing.id === openId ? planDetails({ ...existing, document: useBoardStore.getState().document })
      : existing ? planDetails(existing) : undefined;
  const name = planDisplayName(draft?.name ?? openPlan?.name ?? existing?.name ?? fresh.name, date);
  const details = draft?.details ?? (stored ? { ...stored, date: stored.date || (sessionId ? date : stored.date) } : fresh.details);

  /** False, with the offer shown, when this would be one plan too many. */
  const allowed = () => {
    if (squad && expired) {
      useUIStore.getState().showToast(t('club.readOnly'), 6000, 'info');
      return false;
    }
    // The club's sessions are not counted against my own plan's limit.
    if (squad || draft || existing || openPlan) return true;
    const count = cloudProjects.filter(p => p.document.projectType === 'session' && !p.organization_id).length
      + Object.values(drafts).filter(other => !other.id && !other.squad).length;
    // The same limit as for a plan made in the library.
    if (can('createProject', { projectCount: count }) !== 'hard-block') return true;
    onLimit();
    return false;
  };

  const write = (patch: Partial<SessionPlanDetails>, rename?: string) => {
    if (!allowed()) return false;
    const id = sessionId ?? draft?.id ?? existing?.id ?? null;
    changePlan(date, { id, squad, name: rename ?? name, renamed: rename !== undefined || draft?.renamed, details: { ...details, ...patch } }, key);
    return true;
  };

  const planned = new Set([
    ...cloudProjects.filter(p => p.document.projectType === 'session' && p.document.sessionPlanDetails?.exercises?.length
      && inSquad(p, squad)).map(p => p.document.sessionPlanDetails!.date),
    ...Object.values(drafts).filter(other => (other.squad ?? null) === squad && other.details.exercises.length)
      .map(other => other.details.date),
  ]);

  /**
   * The day of the open plan. A day that already has a plan opens that one;
   * a free day takes this plan with it.
   */
  const pickDate = (next: string, rename?: string) => {
    const today = toDateValue(now);
    const taken = drafts[planKey(next, squad)]?.id ?? findPlan(cloudProjects, next, squad)?.id;
    const occupiedDay = Boolean(drafts[planKey(next, squad)] || (taken && taken !== sessionId));
    // A plan nobody has touched is not there yet: there is nothing to take along.
    if (next === date || occupiedDay || (!draft && !existing && !openPlan && rename === undefined)) {
      if (rename !== undefined) write({}, rename);
      useSharedPlanStore.setState({ picked: { date: next, on: today } });
      // The other day's plan is the open session now.
      if (next !== date) useUIStore.getState().setSession({ id: taken ?? null, item: null });
    } else if (allowed()) {
      // An older name that ended with the old date loses it for good.
      const before = draft?.name ?? openPlan?.name ?? existing?.name ?? fresh.name;
      void movePlan(date, next, {
        id: sessionId ?? draft?.id ?? existing?.id ?? null, squad, name: rename ?? name,
        renamed: rename !== undefined || draft?.renamed || before !== name, key: draft?.key, details,
      }, today, key);
    }
  };

  /** This plan is there and `next` already has another: the coach chooses which to keep. */
  const present = Boolean(draft || existing || openPlan);
  const occupied = (next: string) => Boolean(drafts[planKey(next, squad)]
    || (findPlan(cloudProjects, next, squad)?.id ?? sessionId) !== sessionId);
  const clashes = (next: string) => next !== date && present && occupied(next);
  const moves = (next: string) => next !== date && present && !occupied(next);

  return {
    shared, ready, date, name, details, planned, pickDate, clashes, moves,
    id: sessionId ?? draft?.id ?? existing?.id ?? null,
    readOnly: Boolean(squad && expired),
    squad: activeSquadId,
    /** The bound session is gone: deleted, or left by another account. An empty list proves nothing. */
    lost: Boolean(sessionId && ready && cloudProjects.length && !listed && !bound && !openPlan),
    change: (patch: Partial<SessionPlanDetails>) => write(patch),
    rename: (next: string) => write({}, next),
    unsaved: Boolean(draft),
    failed: Boolean(draft && failed?.[key]),
    retry: () => void flushPlan(key),
  };
}
