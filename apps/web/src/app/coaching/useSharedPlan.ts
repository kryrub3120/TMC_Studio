import { useEffect, useMemo, useState } from 'react';
import { newSessionDate, planDisplayName, planNameFromTemplate, DEFAULT_SESSION_PLAN_DETAILS, type SessionPlanDetails } from '@tmc/core';
import { useTranslation } from '@tmc/ui';
import { useEntitlements } from '../../hooks/useEntitlements';
import { isSupabaseEnabled } from '../../lib/supabase';
import { useBoardStore } from '../../store';
import { useAuthStore } from '../../store/useAuthStore';
import { useUIStore } from '../../store/useUIStore';
import {
  changePlan, claimSharedPlan, findPlan, flushAllPlans, flushPlan, movePlan, openPlanDate, planDetails, useSharedPlanStore,
} from '../../store/sharedPlan';

/** Local calendar day as the `yyyy-mm-dd` value a plan stores. */
export function toDateValue(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-');
}

/**
 * The plan of the open day. `shared` is false for a guest (there is no second
 * project to put it in) and when the board itself is a plan.
 */
export function useSharedPlan(boardType: string | undefined, onLimit: () => void) {
  const { t } = useTranslation();
  const { can } = useEntitlements();
  const userId = useAuthStore(s => s.isAuthenticated ? s.user?.id : undefined);
  const shared = Boolean(userId) && isSupabaseEnabled() && boardType !== 'session';
  const cloudProjects = useBoardStore(s => s.cloudProjects);
  const fetchCloudProjects = useBoardStore(s => s.fetchCloudProjects);
  const { picked, drafts, failed } = useSharedPlanStore();
  const [now] = useState(() => new Date());
  const profile = useUIStore(s => s.coachingProfile);
  const auto = toDateValue(newSessionDate(profile.sessionDefaults, now));
  const date = openPlanDate(picked, toDateValue(now), auto);
  // Editing before the list arrives would start a second plan for a day that has one.
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!shared || !userId) return;
    claimSharedPlan(userId);
    void fetchCloudProjects().finally(() => { setReady(true); flushAllPlans(); });
    window.addEventListener('online', flushAllPlans);
    return () => window.removeEventListener('online', flushAllPlans);
  }, [shared, userId, fetchCloudProjects]);

  const draft = drafts[date];
  const existing = draft?.id ? cloudProjects.find(p => p.id === draft.id) : findPlan(cloudProjects, date);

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

  const name = planDisplayName(draft?.name ?? existing?.name ?? fresh.name, date);
  const details = draft?.details ?? (existing ? planDetails(existing) : fresh.details);

  /** False, with the offer shown, when this would be one plan too many. */
  const allowed = () => {
    if (draft || existing) return true;
    const count = cloudProjects.filter(p => p.document.projectType === 'session').length
      + Object.values(drafts).filter(other => !other.id).length;
    // The same limit as for a plan made in the library.
    if (can('createProject', { projectCount: count }) !== 'hard-block') return true;
    onLimit();
    return false;
  };

  const write = (patch: Partial<SessionPlanDetails>, rename?: string) => {
    if (!allowed()) return false;
    const id = draft?.id ?? existing?.id ?? null;
    changePlan(date, { id, name: rename ?? name, renamed: rename !== undefined || draft?.renamed, details: { ...details, ...patch } });
    return true;
  };

  const planned = new Set([
    ...cloudProjects.filter(p => p.document.projectType === 'session' && p.document.sessionPlanDetails?.exercises?.length)
      .map(p => p.document.sessionPlanDetails!.date),
    ...Object.entries(drafts).filter(([, other]) => other.details.exercises.length).map(([day]) => day),
  ]);

  /**
   * The day of the open plan. A day that already has a plan opens that one;
   * a free day takes this plan with it.
   */
  const pickDate = (next: string, rename?: string) => {
    const today = toDateValue(now);
    const taken = drafts[next] || findPlan(cloudProjects, next);
    // A plan nobody has touched is not there yet: there is nothing to take along.
    if (next === date || taken || (!draft && !existing && rename === undefined)) {
      if (rename !== undefined) write({}, rename);
      useSharedPlanStore.setState({ picked: { date: next, on: today } });
    } else if (allowed()) {
      // An older name that ended with the old date loses it for good.
      const stored = draft?.name ?? existing?.name ?? fresh.name;
      void movePlan(date, next, {
        id: draft?.id ?? existing?.id ?? null, name: rename ?? name,
        renamed: rename !== undefined || draft?.renamed || stored !== name, key: draft?.key, details,
      }, today);
    }
  };

  /** This plan is there and `next` already has another: the coach chooses which to keep. */
  const present = Boolean(draft || existing);
  const occupied = (next: string) => Boolean(drafts[next] || findPlan(cloudProjects, next));
  const clashes = (next: string) => next !== date && present && occupied(next);
  const moves = (next: string) => next !== date && present && !occupied(next);

  return {
    shared, ready, date, name, details, planned, pickDate, clashes, moves,
    change: (patch: Partial<SessionPlanDetails>) => write(patch),
    rename: (next: string) => write({}, next),
    unsaved: Boolean(draft),
    failed: Boolean(draft && failed?.[date]),
    retry: () => void flushPlan(date),
  };
}
