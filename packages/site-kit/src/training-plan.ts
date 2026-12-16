import type { SupabaseClient } from '@supabase/supabase-js';
import { track } from './analytics';

export interface PlanItem {
  id: string;
  drill_id: string | null;
  minutes: number | null;
  custom_title: string | null;
  notes: string | null;
  zone?: string | null;
  signal?: string | null;
}

export interface TrainingPlan {
  id: string | null;
  updated_at: string | null;
  name: string;
  plan_date: string | null;
  age_group: string | null;
  goal: string | null;
  notes?: string | null;
  opponent?: string | null;
  items: PlanItem[];
}

export async function readTrainingPlan(client: SupabaseClient, id: string, signal: AbortSignal, library: 'rondo' | 'throwin' = 'rondo'): Promise<TrainingPlan> {
  const { data: plan, error } = await client.from('training_plans')
    .select('id,updated_at,name,plan_date,age_group,goal,notes,opponent').eq('id', id).eq('library', library).abortSignal(signal).single();
  if (error) throw error;
  const items: PlanItem[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error: itemError } = await client.from('training_plan_items')
      .select('id,drill_id,minutes,custom_title,notes,zone,signal')
      .eq('plan_id', id).order('position').range(offset, offset + 499).abortSignal(signal);
    if (itemError) throw itemError;
    items.push(...data);
    if (data.length < 500) break;
  }
  return { ...plan, items };
}

export async function saveTrainingPlan(client: SupabaseClient, plan: TrainingPlan) {
  const { data, error } = await client.rpc('save_training_plan', {
    p_id: plan.id, p_expected_updated_at: plan.updated_at, p_name: plan.name,
    p_date: plan.plan_date, p_group: plan.age_group, p_goal: plan.goal, p_items: plan.items,
  });
  if (error) throw error;
  if (!plan.id) track('plan_created');
  return { id: data.id as string, updated_at: data.updated_at as string };
}

export function movePlanItem(items: PlanItem[], from: number, to: number) {
  if (from === to || from < 0 || from >= items.length || to < 0 || to >= items.length) return items;
  const reordered = [...items];
  const [item] = reordered.splice(from, 1);
  reordered.splice(to, 0, item);
  return reordered;
}
