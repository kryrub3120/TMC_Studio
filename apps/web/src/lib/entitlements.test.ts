import { describe, expect, it } from 'vitest';
import { accessFromUser, can, derivePlan } from './entitlements';

describe('accessFromUser', () => {
  it('gives a Free club member Team access through the club', () => {
    const access = accessFromUser({
      subscription_tier: 'free',
      club_organization_id: 'org-1',
    });

    expect(access).toEqual({ isPro: true, isTeam: true, teamId: 'org-1' });
    expect(derivePlan(true, 'free', access.teamId)).toBe('team');
  });

  it('keeps a Free user without a club on Free', () => {
    expect(accessFromUser({ subscription_tier: 'free', club_organization_id: null })).toEqual({
      isPro: false,
      isTeam: false,
      teamId: null,
    });
  });

  it('keeps own plans unchanged', () => {
    expect(accessFromUser({ subscription_tier: 'pro' })).toEqual({ isPro: true, isTeam: false, teamId: null });
    // A buyer of Team whose plan ended is not kept on Team by anything left over.
    expect(accessFromUser({ subscription_tier: 'team' })).toEqual({ isPro: true, isTeam: true, teamId: null });
    expect(accessFromUser({ subscription_tier: 'free', team_id: 'old' } as never).isTeam).toBe(false);
  });

  it('treats a signed-out user as no access', () => {
    expect(accessFromUser(null)).toEqual({ isPro: false, isTeam: false, teamId: null });
  });
});

describe('saving an animation', () => {
  it.each([
    ['guest', 'hard-block', 'hard-block'],
    ['free', true, 'hard-block'],
    ['pro', true, true],
    ['team', true, true],
  ] as const)('%s: 2D %s, 2.5D %s', (plan, flat, tilted) => {
    expect(can(plan, 'exportAnimation')).toBe(flat);
    expect(can(plan, 'export25D')).toBe(tilted);
  });
});
