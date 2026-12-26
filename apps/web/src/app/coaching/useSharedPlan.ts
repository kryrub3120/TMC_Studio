import { useEffect, useMemo, useState } from 'react';
import { newSessionDate, DEFAULT_SESSION_PLAN_DETAILS, type CoachingProfile, type SessionPlanDetails } from '@tmc/core';
import { useTranslation } from '@tmc/ui';
import { useEntitlements } from '../../hooks/useEntitlements';
import { isSupabaseEnabled } from '../../lib/supabase';
import { useBoardStore } from '../../store';
import { useAuthStore } from '../../store/useAuthStore';
import { useUIStore } from '../../store/useUIStore';
import {
  changePlan, claimSharedPlan, findPlan, flushAllPlans, openPlanDate, planDetails, useSharedPlanStore,
} from '../../store/sharedPlan';

/** Local calendar day as the `yyyy-mm-dd` value a plan stores. */
export function toDateValue(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-');
}

/** What a plan of that day starts with, before anything is written into it. */
export function freshPlan(date: string, defaults: CoachingProfile['sessionDefaults'], t: (key: string) => string) {
  const [year, month, day] = date.split('-');
  const template = defaults?.nameTemplate.trim() || t('projects.defaultSessionNameWithDate');
  return {
    name: template.replaceAll('{date}', `${day}.${month}.${year}`),
    details: {
      ...DEFAULT_SESSION_PLAN_DETAILS,
      date,
      venue: defaults?.venue ?? '',
      startTime: defaults?.startTime ?? '',
      microcycleDay: defaults?.microcycleDay ?? '',
    } satisfies SessionPlanDetails,
  };
}

/** The first day from tomorrow that has no plan yet. */
export function nextFreeDate(taken: Set<string>, now: Date): string {
  for (let ahead = 1; ; ahead++) {
    const date = toDateValue(new Date(now.getFullYear(), now.getMonth(), now.getDate() + ahead));
    if (!taken.has(date)) return date;
  }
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
  const { picked, drafts } = useSharedPlanStore();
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

  const fresh = useMemo(() => freshPlan(date, profile.sessionDefaults, t), [date, profile.sessionDefaults, t]);

  const name = draft?.name ?? existing?.name ?? fresh.name;
  const details = draft?.details ?? (existing ? planDetails(existing) : fresh.details);

  const change = (patch: Partial<SessionPlanDetails>) => {
    const id = draft?.id ?? existing?.id ?? null;
    if (!id && !draft) {
      const count = cloudProjects.filter(p => p.document.projectType === 'session').length
        + Object.values(drafts).filter(other => !other.id).length;
      // The same limit as for a plan made in the library.
      if (can('createProject', { projectCount: count }) === 'hard-block') { onLimit(); return false; }
    }
    changePlan(date, { id, name, details: { ...details, ...patch } });
    return true;
  };

  const planned = new Set([
    ...cloudProjects.filter(p => p.document.projectType === 'session' && p.document.sessionPlanDetails?.exercises?.length)
      .map(p => p.document.sessionPlanDetails!.date),
    ...Object.entries(drafts).filter(([, other]) => other.details.exercises.length).map(([day]) => day),
  ]);

  return {
    shared, ready, date, name, details, change, planned, unsaved: Boolean(draft),
    pickDate: (next: string) => useSharedPlanStore.setState({ picked: { date: next, on: toDateValue(now) } }),
  };
}
