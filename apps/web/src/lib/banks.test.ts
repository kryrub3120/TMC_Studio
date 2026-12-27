import { describe, expect, it } from 'vitest';
import { banksOf, inBank, shareSteps } from './banks';
import type { Club } from './club';

const club: Club = { id: 'o', name: 'K', role: 'member', staffOnly: true, active: true, seats: 30, squadLimit: 10, staffLimit: 5 };
const team: Club = { ...club, staffOnly: false, seats: 5, squadLimit: 1 };
const mine = { organization_id: null, squad_id: null };
const staff = { organization_id: 'o', squad_id: 'u15' };
const bank = { organization_id: 'o', squad_id: null };

describe('libraries', () => {
  it('a Team has two, a Club three, a coach none to choose', () => {
    expect(banksOf(null)).toEqual([]);
    expect(banksOf(team)).toEqual(['mine', 'club']);
    expect(banksOf(club)).toEqual(['mine', 'staff', 'club']);
  });

  it('puts each project in one library', () => {
    expect([mine, staff, bank].map((p) => inBank(p, 'mine', club, 'u15'))).toEqual([true, false, false]);
    expect([mine, staff, bank].map((p) => inBank(p, 'staff', club, 'u15'))).toEqual([false, true, false]);
    expect([mine, staff, bank].map((p) => inBank(p, 'staff', club, 'u17'))).toEqual([false, false, false]);
    expect([mine, staff, bank].map((p) => inBank(p, 'club', club, 'u15'))).toEqual([false, false, true]);
    expect([mine, staff, bank].map((p) => inBank(p, 'club', team, 'u15'))).toEqual([false, true, true]);
  });

  it('offers only steps the database allows', () => {
    expect(shareSteps(mine, team, null, false)).toEqual(['toTeam']);
    expect(shareSteps(mine, club, 'u15', false)).toEqual(['toStaff']);
    expect(shareSteps(mine, club, null, false)).toEqual([]);
    expect(shareSteps(staff, club, 'u15', false)).toEqual(['propose', 'copyMine']);
    expect(shareSteps(staff, { ...club, role: 'coordinator' }, 'u15', true)).toEqual(['accept', 'reject', 'copyMine']);
    expect(shareSteps(bank, club, 'u15', false)).toEqual(['copyMine']);
    // The plan has run out: only taking a copy of one's own.
    expect(shareSteps(mine, { ...club, active: false }, 'u15', false)).toEqual([]);
    expect(shareSteps(staff, { ...club, active: false }, 'u15', false)).toEqual(['copyMine']);
  });
});
