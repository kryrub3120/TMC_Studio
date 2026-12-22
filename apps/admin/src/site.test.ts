import { describe, expect, it } from 'vitest';
import {
  COPY,
  LANGS,
  LANG_NAMES,
  createEmptyDraft,
  draftFingerprint,
  duplicateDraft,
  filterDrafts,
  isLang,
  newDraft,
} from './site';
import type { Draft, Lang } from './types';

function flattenKeys(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix];
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    flattenKeys(child, prefix ? `${prefix}.${key}` : key),
  );
}

function flattenStrings(value: unknown, prefix = ''): Array<[string, string]> {
  if (typeof value === 'string') return [[prefix, value]];
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    flattenStrings(child, prefix ? `${prefix}.${key}` : key),
  );
}

function sampleDraft(overrides: Partial<Draft> = {}): Draft {
  return {
    ...createEmptyDraft('a'),
    revision: 3,
    title: 'Rondo 4v2',
    description: 'Quick passing under pressure',
    players: '6',
    zone: 'middle third',
    steps: ['Pass around'],
    coaching: ['Scan shoulders'],
    projectId: 'proj-1',
    ...overrides,
  };
}

describe('admin shell copy', () => {
  it('covers PL, EN and ES with the same shape', () => {
    const baseKeys = flattenKeys(COPY.pl).sort();
    for (const lang of LANGS) {
      expect(flattenKeys(COPY[lang]).sort()).toEqual(baseKeys);
    }
  });

  it('has no empty or leftover placeholder texts', () => {
    for (const lang of LANGS) {
      for (const [path, text] of flattenStrings(COPY[lang])) {
        expect(text.trim(), `${lang}.${path}`).not.toBe('');
        expect(text, `${lang}.${path}`).not.toContain('PLACEHOLDER');
      }
    }
  });

  it('labels the defence kind as Defensopedia in every language', () => {
    for (const lang of LANGS) {
      expect(COPY[lang].list.kinds.defence).toBe('Defensopedia');
    }
  });

  it('names every language and validates language codes', () => {
    for (const lang of LANGS) expect(LANG_NAMES[lang].trim()).not.toBe('');
    expect(isLang('pl')).toBe(true);
    expect(isLang('es')).toBe(true);
    expect(isLang('de')).toBe(false);
    expect(isLang(null)).toBe(false);
  });
});

describe('draft helpers', () => {
  it('creates an empty draft at revision 0', () => {
    const draft = createEmptyDraft('new-id');
    expect(draft).toEqual({
      id: 'new-id',
      kind: 'rondo',
      revision: 0,
      title: '',
      description: '',
      players: '',
      zone: '',
      steps: [],
      coaching: [],
      mistakes: [],
      easier: [],
      harder: [],
      variants: [],
      access: 'free',
      projectId: null,
      board: null,
    });
  });

  it('creates a new draft for the defence kind', () => {
    const draft = newDraft('defence');
    expect(draft.kind).toBe('defence');
    expect(draft.id.trim()).not.toBe('');
    expect(draft.revision).toBe(0);
    expect(createEmptyDraft('defence-id', 'defence').kind).toBe('defence');
  });

  it('duplicates a draft as a new revision-0 copy without touching the source', () => {
    const source = sampleDraft();
    const copy = duplicateDraft(source, 'copy-id', ' (kopia)', 'Bez tytułu');
    expect(copy.id).toBe('copy-id');
    expect(copy.revision).toBe(0);
    expect(copy.title).toBe('Rondo 4v2 (kopia)');
    expect(copy.projectId).toBeNull();
    expect(copy.steps).toEqual(source.steps);
    expect(copy.steps).not.toBe(source.steps);
    expect(source.revision).toBe(3);
    expect(source.projectId).toBe('proj-1');
    expect(duplicateDraft(sampleDraft({ title: '  ' }), 'x', ' (copy)', 'Untitled').title).toBe('Untitled (copy)');
  });

  it('filters drafts by title, description, players and zone', () => {
    const drafts = [
      sampleDraft(),
      sampleDraft({ id: 'b', title: 'Throw-in near box', description: '', players: '', zone: '' }),
    ];
    expect(filterDrafts(drafts, '')).toHaveLength(2);
    expect(filterDrafts(drafts, '  ')).toHaveLength(2);
    expect(filterDrafts(drafts, 'RONDO').map((d) => d.id)).toEqual(['a']);
    expect(filterDrafts(drafts, 'pressure').map((d) => d.id)).toEqual(['a']);
    expect(filterDrafts(drafts, 'middle').map((d) => d.id)).toEqual(['a']);
    expect(filterDrafts(drafts, 'throw').map((d) => d.id)).toEqual(['b']);
    expect(filterDrafts(drafts, 'nothing')).toHaveLength(0);
  });

  it('builds a content fingerprint that ignores revision only', () => {
    const base = sampleDraft();
    const bumped: Draft = { ...base, revision: 99 };
    expect(draftFingerprint(bumped)).toBe(draftFingerprint(base));
    expect(draftFingerprint({ ...base, title: 'Other' })).not.toBe(draftFingerprint(base));
  });
});

// Type-level guard: every language entry is a complete shell copy.
const _copyCheck: Record<Lang, (typeof COPY)['pl']> = COPY;
void _copyCheck;
