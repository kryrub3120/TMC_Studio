/**
 * Two devices changed one project: put the changes together where that loses
 * nothing. The plan of a session merges field by field and item by item; the
 * drawing does not merge, so when both changed it the answer is null.
 */
import type { BoardDocument, SessionPlanDetails } from '@tmc/core';
import { same } from './squadData';

interface ListChange { put: Array<{ id: string }>; del: string[]; order?: string[] }

export interface PlanChanges {
  set: Record<string, unknown>;
  lists: Record<string, ListChange>;
}

const isList = (value: unknown): value is Array<{ id: string }> =>
  Array.isArray(value) && value.every((item) => typeof (item as { id?: unknown } | null)?.id === 'string');

/** What turns `base` into `next`, in the shape `patch_session` takes. */
export function planChanges(base: SessionPlanDetails, next: SessionPlanDetails): PlanChanges {
  const changes: PlanChanges = { set: {}, lists: {} };
  const was = base as unknown as Record<string, unknown>;
  for (const [key, value] of Object.entries(next)) {
    const before = was[key];
    if (same(value, before)) continue;
    if (!isList(value) || !isList(before ?? [])) {
      changes.set[key] = value;
      continue;
    }
    const old = new Map((before as Array<{ id: string }> | undefined ?? []).map((item) => [item.id, item]));
    const ids = value.map((item) => item.id);
    const change: ListChange = {
      put: value.filter((item) => !same(item, old.get(item.id))),
      del: [...old.keys()].filter((id) => !ids.includes(id)),
    };
    const stayed = [...old.keys()].filter((id) => ids.includes(id));
    // Without an order, new items land at the end.
    if (!same([...stayed, ...ids.filter((id) => !old.has(id))], ids)) change.order = ids;
    changes.lists[key] = change;
  }
  return changes;
}

export const hasPlanChanges = (changes: PlanChanges) =>
  Object.keys(changes.set).length + Object.keys(changes.lists).length > 0;

/** The same as `patch_session` does in the database. */
export function applyPlanChanges(plan: SessionPlanDetails, changes: PlanChanges): SessionPlanDetails {
  const next = { ...(plan as unknown as Record<string, unknown>), ...changes.set };
  for (const [key, change] of Object.entries(changes.lists)) {
    let items = ((next[key] as Array<{ id: string }> | undefined) ?? [])
      .filter((item) => !change.del.includes(item.id))
      .map((item) => change.put.find((put) => put.id === item.id) ?? item);
    items = [...items, ...change.put.filter((put) => !items.some((item) => item.id === put.id))];
    if (change.order) {
      const at = (id: string) => (change.order!.includes(id) ? change.order!.indexOf(id) : 9999);
      items = [...items].sort((a, b) => at(a.id) - at(b.id));
    }
    next[key] = items;
  }
  return next as unknown as SessionPlanDetails;
}

/** Everything but the plan and the times. */
function drawing({ sessionPlanDetails: _plan, updatedAt: _updated, lastOpenedAt: _opened, ...rest }: BoardDocument) {
  return rest;
}

/** `base` is what both started from. The result is `local` with the other side's changes, or null. */
export function mergeDocuments(base: BoardDocument, local: BoardDocument, server: BoardDocument): BoardDocument | null {
  const mine = drawing(local);
  const theirs = drawing(server);
  const from = drawing(base);
  const board = same(mine, from) ? theirs : same(theirs, from) || same(mine, theirs) ? mine : null;
  if (!board) return null;
  const merged: BoardDocument = { ...(board as BoardDocument), updatedAt: local.updatedAt };
  if (local.lastOpenedAt) merged.lastOpenedAt = local.lastOpenedAt;
  const plan = server.sessionPlanDetails ?? local.sessionPlanDetails;
  if (plan) {
    merged.sessionPlanDetails = base.sessionPlanDetails && local.sessionPlanDetails
      ? applyPlanChanges(plan, planChanges(base.sessionPlanDetails, local.sessionPlanDetails))
      : plan;
  }
  return merged;
}
