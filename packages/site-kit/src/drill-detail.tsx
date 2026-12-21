import { useEffect, useState } from 'react';
import { renderBoardSvg } from '@tmc/board-svg';
import type { BoardDocument } from '@tmc/core';
import { useSiteAuth } from './auth';
import type { LibraryCode } from './libraries';
import type { LibraryDrill, LibraryIndex } from './library';
import type { SiteLanguage } from './types';

export interface DrillBody {
  description: string;
  setup: string | null;
  steps: { n: number; body: string; badge?: string }[];
  roles: { no: string; task: string }[];
  signal: string | null;
  coaching_points: string[];
  mistakes: string[];
  easier: string[];
  harder: string[];
  variants: string[];
  safety: string | null;
  practice: string | null;
}

export interface FullDrill {
  body: DrillBody;
  board: BoardDocument | null;
  video: string | null;
}

export interface DrillPageData {
  library: LibraryCode;
  id: string;
  code: string;
  access: 'free' | 'premium';
  ages: string[];
  level: string | null;
  innovation?: string | null;
  goal: string;
  extraGoals: string[];
  details: Record<string, string | number | null>;
  text: { slug: string; title: string; summary: string; area: string | null; duration_note: string | null; equipment: string | null; tags: string[] };
  thumbnail: string | null;
  related: LibraryDrill[];
  labels: LibraryIndex['labels'];
  slugs: Partial<Record<SiteLanguage, string>>;
  full: FullDrill | null;
}

type PreviewState = { status: 'locked' | 'loading' | 'error'; full?: undefined }
  | { status: 'unlocked'; full: FullDrill };

export function useDrillContent(drill: DrillPageData, language: SiteLanguage, retry: number, checkoutActive = false): PreviewState {
  const { client, session } = useSiteAuth();
  const token = session?.access_token;
  const [result, setResult] = useState<{ token: string; id: string; language: SiteLanguage; state: PreviewState }>();

  useEffect(() => {
    if (drill.access !== 'premium' || !client || !token) return;
    const abort = new AbortController();
    const update = (state: PreviewState) => {
      if (!abort.signal.aborted) setResult({ token, id: drill.id, language, state });
    };
    void (async () => {
      try {
        const { data: body, error } = await client.from('drill_contents').select(
          'description,setup,steps,roles,signal,coaching_points,mistakes,easier,harder,variants,safety,practice',
        ).eq('drill_id', drill.id).eq('locale', language).abortSignal(abort.signal).maybeSingle();
        if (error) return update({ status: 'error' });
        if (!body) return update({ status: 'locked' });
        const { data: asset, error: assetError } = await client.from('drill_assets')
          .select('board_document,video_url').eq('drill_id', drill.id).abortSignal(abort.signal).maybeSingle();
        if (assetError) return update({ status: 'error' });
        update({ status: 'unlocked', full: { body, board: asset?.board_document ?? null, video: asset?.video_url ?? null } });
      } catch {
        update({ status: 'error' });
      }
    })();
    return () => abort.abort();
  }, [client, token, drill.id, drill.access, language, retry, checkoutActive]);

  if (drill.access === 'free' && drill.full) return { status: 'unlocked', full: drill.full };
  if (!token || !client) return { status: 'locked' };
  return result?.token === token && result.id === drill.id && result.language === language
    ? result.state : { status: 'loading' };
}

export function DrillDiagram({ board, thumbnail, title, library, stepIndex = 0, setupOnly = false, activeAction }: {
  board?: BoardDocument | null;
  thumbnail: string | null;
  title: string;
  library: DrillPageData['library'];
  stepIndex?: number;
  setupOnly?: boolean;
  activeAction?: number;
}) {
  if (board) {
    return <div className="kit-drill-diagram" dangerouslySetInnerHTML={{ __html: renderBoardSvg(board, { library, title, stepIndex, setupOnly, activeAction }) }} />;
  }
  return thumbnail ? <img className="block h-auto w-full" src={thumbnail} alt={title} width={600} height={420} /> : null;
}

export function DrillVideo({ url, label }: { url: string; label: string }) {
  if (!/^https:\/\//i.test(url)) return null;
  return <a className="kit-button kit-button-outline" href={url}>{label}</a>;
}

/** Opens a saved training plan as a TMC Studio session (same account, decision D6). */
export function planStudioUrl(id: string, language: SiteLanguage, source: string): string {
  const url = new URL(`/import/plan/${encodeURIComponent(id)}`, 'https://tmcstudio.app');
  url.search = new URLSearchParams({ lang: language, utm_source: source }).toString();
  return url.href;
}

/**
 * "Edit in TMC Studio" for one drill. `from` is the drill page path, so the "← Rondopedia /
 * Throwinpedia" link in TMC Studio leads back to that page (sites send only their origin as referrer).
 */
export function drillStudioUrl(code: string, language: SiteLanguage, source: string, from?: string): string {
  const url = new URL(`/import/drill/${encodeURIComponent(code.toLowerCase())}`, 'https://tmcstudio.app');
  const params = new URLSearchParams({ lang: language, utm_source: source });
  if (from) params.set('from', from);
  url.search = params.toString();
  return url.href;
}
