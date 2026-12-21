import type { SupabaseClient } from '@supabase/supabase-js';
import type { DrillBody } from './drill-detail';
import type { LibraryCode } from './libraries';
import type { LibraryDrill } from './library';
import type { SiteLanguage } from './types';

export interface PrintDrillData extends DrillBody {
  equipment: string | null;
  duration_note: string | null;
  diagrams: { color: string; economy: string } | null;
}

export async function readPrintDrill(
  client: SupabaseClient, drill: LibraryDrill, language: SiteLanguage, library: LibraryCode, signal: AbortSignal,
): Promise<PrintDrillData | null> {
  const [translation, content, asset] = await Promise.all([
    client.from('drill_translations').select('equipment,duration_note')
      .eq('drill_id', drill.id).eq('locale', language).abortSignal(signal).maybeSingle(),
    client.from('drill_contents')
      .select('description,setup,steps,roles,signal,coaching_points,mistakes,easier,harder,variants,safety,practice')
      .eq('drill_id', drill.id).eq('locale', language).abortSignal(signal).maybeSingle(),
    client.from('drill_assets').select('board_document').eq('drill_id', drill.id).abortSignal(signal).maybeSingle(),
  ]);
  if (translation.error || content.error || asset.error) throw translation.error ?? content.error ?? asset.error;
  // An absent row never exposes a Premium document or a printable version of its teaser.
  if (!translation.data || !content.data) return null;
  let diagrams = null;
  if (asset.data?.board_document) {
    const [{ renderBoardSvg }, { validateBoardDocument }] = await Promise.all([import('@tmc/board-svg'), import('@tmc/core')]);
    const document = asset.data.board_document;
    if (validateBoardDocument(document).ok) {
      const url = (economy: boolean) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(renderBoardSvg(document, { library, economy }))}`;
      diagrams = { color: url(false), economy: url(true) };
    }
  }
  return { ...translation.data, ...content.data, diagrams };
}

export async function printQr(url: string) {
  const { toDataURL } = await import('qrcode');
  return toDataURL(url, { width: 256, errorCorrectionLevel: 'M' });
}
