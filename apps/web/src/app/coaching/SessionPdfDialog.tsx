/**
 * The print window of a session plan: four layouts, what to show, and the pages
 * as they will be in the file (sessionLayout.ts draws both).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CloseButton, readClubLogo, useDialog, useTranslation } from '@tmc/ui';
import interRegular from '../../assets/pdf-fonts/Inter-Regular.ttf?url';
import interBold from '../../assets/pdf-fonts/Inter-Bold.ttf?url';
import anton from '../../assets/pdf-fonts/Anton-Regular.ttf?url';
import { useAuthStore } from '../../store/useAuthStore';
import { useUIStore } from '../../store/useUIStore';
import { buildSessionCard, type SessionCardInput } from '../../utils/sessionCard';
import {
  PAGE_HEIGHT, PAGE_WIDTH, PRINT_LAYOUTS, PRINT_PARTS, type Op, type PrintLayout, type PrintLabels, type PrintPart,
} from '../../utils/sessionLayout';
import { layoutWith, loadPrintAssets, savePrint, type PrintAssets } from '../../utils/sessionPrint';

export type SessionPrintRequest = Pick<SessionCardInput, 'name' | 'details' | 'projects'> & { filename: string };

const KEY = 'tmc-pdf-choice';

interface Choice {
  layout: PrintLayout;
  /** What the coach switched off. */
  off: (PrintPart | 'logo')[];
  forPrint: boolean;
  /** For paper without any colour: only together with forPrint. */
  bw?: boolean;
}

function savedChoice(): Choice {
  const first: Choice = { layout: 'sheet', off: [], forPrint: false };
  try {
    const saved = { ...first, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } as Choice;
    return PRINT_LAYOUTS.includes(saved.layout) && Array.isArray(saved.off) ? saved : first;
  } catch {
    return first;
  }
}

/** The fonts of the file, so that the preview breaks and looks like it. */
const FACES = [['tmcPrintInter', interRegular, '400'], ['tmcPrintInter', interBold, '700'], ['tmcPrintAnton', anton, '400']] as const;
let facesAdded = false;
function addFaces() {
  if (facesAdded || typeof FontFace === 'undefined') return;
  facesAdded = true;
  for (const [family, url, weight] of FACES) {
    const face = new FontFace(family, `url(${url})`, { weight });
    void face.load().then(() => document.fonts.add(face)).catch(() => { facesAdded = false; });
  }
}

function Page({ ops, assets, number, pages }: { ops: Op[]; assets: PrintAssets; number: number; pages: number }) {
  const markW = assets.mark ? (15 * assets.mark.width) / assets.mark.height : 0;
  return (
    <svg viewBox={`0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}`} className="block w-full bg-white shadow-xl" data-testid="pdf-page"
      style={{ fontKerning: 'none' }} role="img" aria-label={`${number} / ${pages}`}>
      {ops.map((op, index) => {
        if (op.kind === 'text') {
          return <text key={index} x={op.x} y={op.y} fontSize={op.size} fill={op.color} textLength={op.width || undefined}
            lengthAdjust="spacingAndGlyphs" fontFamily={op.font === 'display' ? 'tmcPrintAnton' : 'tmcPrintInter'}
            fontWeight={op.font === 'bold' ? 700 : 400} xmlSpace="preserve">{op.text}</text>;
        }
        if (op.kind === 'rect') {
          return <rect key={index} x={op.x} y={op.y} width={op.width} height={op.height} fill={op.fill ?? 'none'} stroke={op.stroke} strokeWidth={0.75} />;
        }
        if (op.kind === 'line') return <line key={index} x1={op.x} y1={op.y} x2={op.x + op.width} y2={op.y} stroke={op.color} strokeWidth={0.75} />;
        if (op.kind === 'dot') return <circle key={index} cx={op.x} cy={op.y} r={op.radius} fill={op.color} />;
        const image = op.image === 'logo' ? assets.logo : assets.pictures[op.image];
        return image && <image key={index} href={image.data} x={op.x} y={op.y} width={op.width} height={op.height} preserveAspectRatio="none" />;
      })}
      {assets.mark && <image href={assets.mark.data} x={32} y={PAGE_HEIGHT - 29} width={markW} height={15} />}
      {pages > 1 && <text x={PAGE_WIDTH - 32} y={PAGE_HEIGHT - 18} textAnchor="end" fontSize={8} fill="#55647d" fontFamily="tmcPrintInter">{number} / {pages}</text>}
    </svg>
  );
}

const chip = (on: boolean) => `min-h-11 shrink-0 rounded-full px-3.5 text-sm font-semibold ${on ? 'bg-accent/25 text-text ring-1 ring-inset ring-accent' : 'bg-surface2 text-muted'}`;
const quiet = 'min-h-[52px] rounded-xl border border-border bg-surface2 px-4 text-base font-bold disabled:opacity-40 max-sm:px-3 max-sm:text-[15px]';

export function SessionPdfDialog({ request, onClose }: { request: SessionPrintRequest; onClose: () => void }) {
  const { t, language } = useTranslation();
  const dialogRef = useDialog(true, onClose);
  const profile = useUIStore((s) => s.coachingProfile);
  const boardForPrint = useUIStore((s) => s.isPrintMode);
  const isPro = useAuthStore((s) => s.isPro);
  const [choice, setChoice] = useState<Choice>(() => {
    const saved = savedChoice();
    return { ...saved, forPrint: saved.forPrint || boardForPrint };
  });
  const [zoom, setZoom] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState<{ key: string; assets: PrintAssets }>();
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(addFaces, []);

  const card = useMemo(
    () => buildSessionCard({ ...request, profile: isPro ? profile : { ...profile, logoDataUrl: undefined }, language, t }),
    [request, profile, isPro, language, t],
  );
  const bw = choice.forPrint && !!choice.bw;
  const colors = bw ? 'bw' : choice.forPrint ? 'forPrint' : 'color';
  const key = `${colors}|${card.logo ?? ''}`;
  const cardRef = useRef(card);
  cardRef.current = card;
  useEffect(() => {
    let current = true;
    loadPrintAssets(cardRef.current, choice.forPrint, bw)
      .then((assets) => { if (current) setLoaded({ key, assets }); })
      .catch(() => { if (current) setMessage(t('coaching.session.pdfError')); });
    return () => { current = false; };
  }, [key, choice.forPrint, bw, t]);

  const change = (patch: Partial<Choice>) => {
    setMessage('');
    const next = { ...choice, ...patch };
    setChoice(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch { /* A full or closed storage only forgets the choice. */ }
  };
  const on = (part: PrintPart | 'logo') => !choice.off.includes(part);
  const toggle = (part: PrintPart | 'logo') => change({ off: on(part) ? [...choice.off, part] : choice.off.filter((item) => item !== part) });

  const results = useMemo(() => {
    if (!loaded) return;
    const field = (name: string) => t(`coaching.print.field.${name}`);
    const labels = Object.fromEntries(
      ['goal', 'load', 'staff', 'beforeTraining', 'note', 'content', 'organization', 'progression', 'equipment'].map((name) => [name, field(name)]),
    ) as unknown as PrintLabels;
    const parts = Object.fromEntries(PRINT_PARTS.map((part) => [part, !choice.off.includes(part)])) as Record<PrintPart, boolean>;
    return Object.fromEntries(PRINT_LAYOUTS.map((layout) => [layout, layoutWith(
      { card, layout, parts, labels, forPrint: choice.forPrint }, loaded.assets, !choice.off.includes('logo'),
    )])) as Record<PrintLayout, ReturnType<typeof layoutWith>>;
  }, [loaded, card, choice, t]);
  const result = results?.[choice.layout];
  const ready = loaded?.key === key && result;

  const info = () => {
    if (message) return message;
    if (!ready) return t('coaching.print.working');
    const names = (list: string[], group: string) => list.map((item) => t(`coaching.print.${group}${item}`).toLowerCase()).join(', ');
    if (on('squad') && !card.squad.length && !result.omitted.length) return t('coaching.print.emptySquad');
    if (choice.layout === 'sheet') {
      if (result.omitted.length) return t('coaching.print.omitted', { list: names(result.omitted, 'left.') });
      return t(result.shrunk ? 'coaching.print.shrunk' : 'coaching.print.fits');
    }
    if (choice.layout === 'minimal') return t('coaching.print.minimalInfo');
    if (choice.layout === 'medium') return t('coaching.print.mediumInfo');
    const off = PRINT_PARTS.filter((part) => !on(part));
    return off.length ? t('coaching.print.switchedOff', { list: names(off, '') }) : t('coaching.print.everything');
  };

  const upload = async (file?: File) => {
    if (!file) return;
    const read = await readClubLogo(file);
    if ('problem' in read) {
      setMessage(t(`settings.logoProblem.${read.problem}`));
      return;
    }
    const ui = useUIStore.getState();
    ui.setCoachingProfile({ ...ui.coachingProfile, logoDataUrl: read.data });
    change({ off: choice.off.filter((item) => item !== 'logo') });
  };

  const save = async (print: boolean) => {
    if (!ready || busy) return;
    setBusy(true);
    setMessage('');
    try {
      await savePrint(result.pages, loaded.assets, request.filename, print);
    } catch {
      setMessage(t('coaching.session.pdfError'));
    } finally {
      setBusy(false);
    }
  };

  const pagesText = (count: number) => {
    const form = new Intl.PluralRules(language).select(count);
    return t(`coaching.print.pages.${form === 'one' || form === 'few' || form === 'many' ? form : 'other'}`, { count });
  };

  return createPortal(
    <div className="fixed inset-0 z-[400] flex items-center justify-center bg-black/60 min-[1336px]:p-4" onKeyDown={(event) => event.stopPropagation()}>
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t('coaching.print.title')} data-testid="session-pdf"
        className="flex h-dvh w-full max-w-[1200px] flex-col overflow-hidden bg-surface text-text outline-none min-[1336px]:h-[92dvh] min-[1336px]:rounded-[20px] min-[1336px]:border min-[1336px]:border-border">
        <div className="flex shrink-0 items-center border-b border-border pb-3 pl-4 pr-16 pt-[calc(13px+env(safe-area-inset-top))] sm:pl-7 min-[1336px]:py-4">
          <h2 className="min-w-0 flex-1 truncate text-2xl font-bold leading-[30px]">{t('coaching.print.title')}</h2>
          <CloseButton corner aria-label={t('boardRail.close')} onClick={onClose} />
        </div>
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <div className="flex shrink-0 flex-col gap-3 py-3 md:w-[320px] md:overflow-y-auto md:px-3">
            <div role="radiogroup" aria-label={t('coaching.print.layout')} className="flex gap-2 overflow-x-auto px-3 md:flex-col md:px-0">
              {PRINT_LAYOUTS.map((layout) => (
                <button key={layout} type="button" role="radio" aria-checked={choice.layout === layout} data-testid={`pdf-layout-${layout}`}
                  onClick={() => change({ layout })}
                  className={`w-[180px] shrink-0 rounded-2xl border-2 px-3 py-2 text-left leading-snug md:w-auto ${choice.layout === layout ? 'border-accent bg-accent/15' : 'border-transparent bg-surface2'}`}>
                  <b className="block text-base">{t(`coaching.print.layouts.${layout}.name`)}</b>
                  <span className="block text-sm text-muted max-md:hidden">{t(`coaching.print.layouts.${layout}.hint`)}</span>
                  <span className="block text-xs font-bold text-accent">{results ? pagesText(results[layout].pages.length) : '…'}</span>
                </button>
              ))}
            </div>
            <fieldset className="px-3 md:px-0">
              <legend className="mb-1.5 text-sm font-semibold text-muted max-md:sr-only">{t('coaching.print.show')}</legend>
              <div className="flex gap-2 overflow-x-auto md:flex-wrap">
                {!isPro && <button type="button" data-testid="pdf-logo-pro" className={chip(false)} onClick={() => setMessage(t('settings.logoPro'))}>{t('coaching.print.logoInPro')}</button>}
                {isPro && profile.logoDataUrl && <button type="button" aria-pressed={on('logo')} className={chip(on('logo'))} onClick={() => toggle('logo')}>{t('coaching.print.logo')}</button>}
                {isPro && <button type="button" data-testid="pdf-logo-upload" className={chip(false)} onClick={() => fileRef.current?.click()}>
                  {t(profile.logoDataUrl ? 'coaching.print.changeLogo' : 'coaching.print.addLogo')}
                </button>}
                {PRINT_PARTS.map((part) => (
                  <button key={part} type="button" aria-pressed={on(part)} className={chip(on(part))} onClick={() => toggle(part)}>{t(`coaching.print.${part}`)}</button>
                ))}
              </div>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" tabIndex={-1} data-testid="pdf-logo-input"
                onChange={(event) => { void upload(event.target.files?.[0]); event.target.value = ''; }} />
            </fieldset>
            <div role="group" aria-label={t('coaching.print.colors')} className="mx-3 flex self-start rounded-full bg-bg p-1 md:mx-0">
              {(['color', 'forPrint', 'bw'] as const).map((name) => (
                <button key={name} type="button" aria-pressed={colors === name} onClick={() => change({ forPrint: name !== 'color', bw: name === 'bw' })}
                  className={`min-h-11 rounded-full px-3 text-sm font-semibold ${colors === name ? 'bg-accent text-bg' : ''}`}>{t(`coaching.print.${name}`)}</button>
              ))}
            </div>
          </div>
          <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-bg">
            <p role="status" data-testid="pdf-info" className="shrink-0 bg-surface2 px-4 py-2 text-sm leading-snug">{info()}</p>
            <div className="min-h-0 flex-1 overflow-auto p-3 md:p-5" tabIndex={0} aria-label={t('coaching.print.preview')}>
              <div className={`mx-auto flex flex-col gap-4 ${zoom ? 'w-[160%] min-w-[700px]' : 'w-full max-w-[680px]'}`}>
                {loaded && result?.pages.map((ops, index) => (
                  <Page key={index} ops={ops} assets={loaded.assets} number={index + 1} pages={result.pages.length} />
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="flex shrink-0 gap-2 border-t border-border px-3 py-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          <button type="button" className={quiet} onClick={() => setZoom(!zoom)}>{t(zoom ? 'coaching.print.wholePage' : 'coaching.print.zoom')}</button>
          <button type="button" data-testid="pdf-print" className={`${quiet} ml-auto`} disabled={!ready || busy} onClick={() => void save(true)}>{t('coaching.print.printIt')}</button>
          <button type="button" data-testid="pdf-save" className="min-h-[52px] rounded-xl bg-accent px-5 text-base font-bold text-[#062016] disabled:opacity-50" disabled={!ready || busy} onClick={() => void save(false)}>
            {busy ? '…' : t('coaching.print.save')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
