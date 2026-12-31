import { useTranslation } from '@tmc/ui';
import appPackage from '../../package.json';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { formatLegalDate, PublicPageShell } from './PublicPageShell';

type Section = 'new' | 'improved' | 'fixed';
type Release = {
  version: string;
  translationKey: string;
  date: string;
  sections: Partial<Record<Section, readonly string[]>>;
};

/** Newest first. The first version must match apps/web/package.json. */
export const RELEASES: readonly Release[] = [
  { version: '0.26.0', translationKey: 'v026', date: '2026-12-31', sections: { new: ['sessionLink', 'stepTime', 'home', 'libraries'], improved: ['windows', 'buy', 'steps', 'player', 'surface', 'data'], fixed: ['offline', 'copies', 'logout', 'select'] } },
  { version: '0.25.0', translationKey: 'v025', date: '2026-12-27', sections: { new: ['team', 'squad', 'print', 'trash', 'login', 'turn'], improved: ['devices', 'touch', 'names', 'files', 'free'], fixed: ['google', 'zoom', 'sync', 'area'] } },
  { version: '0.24.0', translationKey: 'v024', date: '2026-12-26', sections: { new: ['link', 'plan', 'save', 'labels', 'look', 'outfit'], improved: ['phone', 'shape', 'back', 'view25', 'pdf'], fixed: ['clicks', 'club', 'keys', 'overlap', 'printBack'] } },
  { version: '0.23.0', translationKey: 'v023', date: '2026-12-23', sections: { new: ['bar', 'wheel', 'squad', 'session', 'library', 'view', 'share', 'account'], improved: ['pro', 'shortcuts', 'zoom', 'dialogs'], fixed: ['export', 'print', 'show', 'phone', 'name'] } },
  { version: '0.22.0', translationKey: 'v022', date: '2026-12-23', sections: { new: ['menu', 'forms', 'focus'], improved: ['show', 'squad', 'panels'], fixed: ['drawing', 'size'] } },
  { version: '0.21.0', translationKey: 'v021', date: '2026-12-22', sections: { improved: ['arrows', 'colors'], fixed: ['tip'] } },
  { version: '0.20.0', translationKey: 'v020', date: '2026-12-22', sections: { new: ['view', 'stepName', 'fileName', 'directing', 'arrows'], improved: ['menu', 'turn'], fixed: ['strip', 'oneRow', 'newStep'] } },
  { version: '0.19.0', translationKey: 'v019', date: '2026-12-22', sections: { new: ['turn', 'quarter', 'stepTime', 'speed', 'follow'], improved: ['equipment', 'caption', 'confirm'], fixed: ['steps', 'print'] } },
  { version: '0.18.0', translationKey: 'v018', date: '2026-12-22', sections: { new: ['area', 'outlines', 'bubbles', 'picture', 'ball'], improved: ['runs', 'visionStep', 'focus'], fixed: ['triangle', 'contrast'] } },
  { version: '0.17.0', translationKey: 'v017', date: '2026-12-22', sections: { new: ['quickAnimation', 'video', 'vision', 'pitchViews'], improved: ['ball', 'numbers'], fixed: ['gif', 'rotation'] } },
  { version: '0.16.0', translationKey: 'v016', date: '2026-12-21', sections: { new: ['touchMenu', 'stylus', 'focus'], improved: ['handles', 'targets'], fixed: ['undoSave', 'pinch'] } },
  { version: '0.15.0', translationKey: 'v015', date: '2026-12-19', sections: { new: ['openDrill', 'planToSession', 'emailLink'], improved: ['language', 'identity'], fixed: ['importLimit', 'tabClose'] } },
  { version: '0.14.0', translationKey: 'v014', date: '2026-09-25', sections: { new: ['duplicateStep', 'reorderSteps'], improved: ['fade', 'deleteStep'], fixed: ['duplicates', 'firstStep', 'accountDeletion'] } },
  { version: '0.13.1', translationKey: 'v0131', date: '2026-09-10', sections: { fixed: ['billing'] } },
  { version: '0.13.0', translationKey: 'v013', date: '2026-08-13', sections: { new: ['lineups', 'feedback'], improved: ['library', 'responsive'], fixed: ['returnFlow', 'presetMenu'] } },
  { version: '0.12.0', translationKey: 'v012', date: '2026-08-12', sections: { new: ['sessions', 'intervals'], improved: ['bulk', 'roster'], fixed: ['pdf', 'navigation'] } },
  { version: '0.11.0', translationKey: 'v011', date: '2026-08-12', sections: { new: ['workflow', 'seo'], improved: ['oauth'], fixed: ['pdf', 'authCallback'] } },
];

const SECTION_STYLES = {
  new: 'border-accent/30 bg-accent/10 text-accent',
  improved: 'border-blue-400/30 bg-blue-400/10 text-blue-300',
  fixed: 'border-amber-400/30 bg-amber-400/10 text-amber-300',
} as const;

export function ChangelogPage() {
  const { t, language } = useTranslation();
  useDocumentMeta({ title: `${t('changelog.title')} | TMC Studio`, description: t('changelog.description'), path: '/changelog' });
  return (
    <PublicPageShell title={t('changelog.title')} description={t('changelog.description')}>
      <div className="space-y-8">
        <div className="rounded-md border border-accent/30 bg-accent/10 p-4 text-sm text-text">
          {t('changelog.current', { version: appPackage.version })}
        </div>
        {RELEASES.map((release, index) => (
          <article key={release.version} className="border-t border-border pt-7 first:border-t-0 first:pt-0">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="flex items-center gap-3 text-sm font-semibold text-accent">
                v{release.version}
                {index === 0 && <span className="rounded border border-accent/30 bg-accent/10 px-2 py-0.5 text-xs">{t('changelog.latest')}</span>}
              </p>
              <time dateTime={release.date} className="text-sm text-muted">{formatLegalDate(release.date, language)}</time>
            </div>
            <h2 className="mt-2 text-2xl font-semibold text-text">{t(`changelog.releases.${release.translationKey}.title`)}</h2>
            <p className="mt-3 max-w-3xl text-base leading-7 text-muted">{t(`changelog.releases.${release.translationKey}.summary`)}</p>
            <div className="mt-6 grid gap-6 md:grid-cols-3">
              {(Object.entries(release.sections) as Array<[Section, readonly string[]]>).map(([section, items]) => (
                <section key={section}>
                  <h3 className={`inline-flex rounded border px-2 py-1 text-xs font-semibold uppercase ${SECTION_STYLES[section]}`}>
                    {t(`changelog.sections.${section}`)}
                  </h3>
                  <ul className="mt-3 space-y-3 text-sm leading-6 text-muted">
                    {items.map((item) => <li key={item} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />{t(`changelog.releases.${release.translationKey}.${item}`)}</li>)}
                  </ul>
                </section>
              ))}
            </div>
          </article>
        ))}
      </div>
    </PublicPageShell>
  );
}
