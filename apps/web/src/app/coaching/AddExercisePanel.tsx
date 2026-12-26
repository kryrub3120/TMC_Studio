/** "Add exercise": search, folder, categories and the cards. The panel stays open after a pick. */
import { useEffect, useRef, useState } from 'react';
import { ProjectPreview, useTranslation, type ProjectItem } from '@tmc/ui';
import { byRecentUse, matchesExercise, OTHER } from './exerciseSearch';
import { gridKeys } from './planKeys';

const control = 'h-11 min-w-0 rounded-2xl border border-border bg-surface2 px-3 text-sm';
const chip = (on: boolean) => `min-h-11 rounded-2xl px-3 text-sm font-semibold ${on ? 'bg-accent text-bg' : 'bg-surface2 hover:text-accent'}`;

export function AddExercisePanel({ sources, folders, openId, counts, onAdd, onDrawNew, onThisBoard }: {
  /** On a phone: draw a new board for the plan, or put in the open one. */
  onDrawNew?: () => void;
  onThisBoard?: () => void;
  sources: ProjectItem[];
  folders: { id: string; name: string }[];
  /** The board that is open. */
  openId: string;
  /** How many times each project is in the plan already. */
  counts: Map<string, number>;
  onAdd: (source: ProjectItem) => void;
}) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [folderId, setFolderId] = useState('');
  const [category, setCategory] = useState('');
  const search = useRef<HTMLInputElement>(null);
  // On a touch screen focusing the field would open the keyboard over the panel.
  useEffect(() => {
    if (window.matchMedia?.('(pointer: fine)').matches) search.current?.focus();
  }, []);

  const builtIn = t('boardRail.categories').split('|');
  const used = sources.map((item) => item.exerciseDetails?.category ?? '');
  const own = [...new Set(used.filter((name) => name && !builtIn.includes(name)))];
  const other = used.some((name) => !builtIn.includes(name));
  const folderName = (id?: string | null) => folders.find((folder) => folder.id === id)?.name ?? '';
  const shown = byRecentUse(sources, openId).filter((item) =>
    matchesExercise(item, { query, folderId, category }, folderName(item.folderId), builtIn));
  const inCategory = (name: string) => used.filter((value) => value === name).length;

  return (
    <>
      <div className="flex shrink-0 flex-col gap-2 px-3 py-2">
        {(onDrawNew || onThisBoard) && (
          <div className="flex gap-2">
            {onDrawNew && <button type="button" data-testid="plan-draw-new" onClick={onDrawNew} className={`${chip(true)} min-h-12 flex-1`}>{t('phoneBar.drawNew')}</button>}
            {onThisBoard && <button type="button" data-testid="plan-this-board" onClick={onThisBoard} className={`${chip(false)} min-h-12 flex-1`}>{t('boardRail.thisBoard')}</button>}
          </div>
        )}
        <div className="flex gap-2">
          <input ref={search} type="search" value={query} onChange={(event) => setQuery(event.target.value)}
            aria-label={t('coaching.session.searchExercises')} placeholder={t('boardRail.searchHint')} className={`${control} flex-1`}
            onKeyDown={(event) => { if (event.key === 'Enter' && shown[0]) { event.preventDefault(); onAdd(shown[0]); } }} />
          {folders.length > 0 && (
            <select aria-label={t('projects.folder')} value={folderId} onChange={(event) => setFolderId(event.target.value)} className={`${control} w-36`}>
              <option value="">{t('boardRail.anyFolder')}</option>
              {folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.name}</option>)}
            </select>
          )}
        </div>
        <div role="group" aria-label={t('coaching.exercise.category')} className="flex max-h-[104px] flex-wrap gap-1.5 overflow-y-auto">
          <button type="button" aria-pressed={!category} className={chip(!category)} onClick={() => setCategory('')}>{t('boardRail.allCategories')}</button>
          {[...builtIn, ...own].map((name) => (
            <button key={name} type="button" aria-pressed={category === name} onClick={() => setCategory(category === name ? '' : name)}
              className={`${chip(category === name)} ${inCategory(name) || category === name ? '' : 'opacity-45'}`}>{name}</button>
          ))}
          {other && (
            <button type="button" aria-pressed={category === OTHER} className={chip(category === OTHER)}
              onClick={() => setCategory(category === OTHER ? '' : OTHER)}>{t('boardRail.otherCategory')}</button>
          )}
        </div>
      </div>
      <div onKeyDown={(event) => gridKeys(event, 2)} className="grid min-h-0 flex-1 grid-cols-2 content-start gap-2 overflow-y-auto px-3 pb-3">
        {shown.map((source) => {
          const count = counts.get(source.id) ?? 0;
          return (
            <button key={source.id} type="button" data-testid="plan-source" onClick={() => onAdd(source)}
              className={`flex min-w-0 flex-col gap-1 rounded-2xl border-2 bg-surface2 p-1.5 text-left ${count ? 'border-accent' : 'border-transparent'}`}>
              <span className="pointer-events-none relative block h-24 w-full overflow-hidden rounded-lg">
                <ProjectPreview project={source} />
                <span className={`absolute right-1 top-1 flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 text-sm font-extrabold ${count ? 'bg-accent text-bg' : 'bg-bg/90'}`}>
                  {count ? (count > 1 ? `✓ ${count}` : '✓') : '+'}
                </span>
              </span>
              <span className="line-clamp-2 text-sm font-semibold">{source.name}</span>
              <span className="truncate text-xs font-medium text-muted">
                {[source.id === openId ? t('boardRail.thisBoard') : '', `${source.exerciseDetails?.durationMinutes ?? 15} min`, source.exerciseDetails?.category].filter(Boolean).join(' · ')}
              </span>
            </button>
          );
        })}
        {shown.length === 0 && (
          <div className="col-span-2 py-6 text-center text-sm">
            <p className="mb-3">{t('boardRail.noExercise')}</p>
            <button type="button" className={chip(false)} onClick={() => { setQuery(''); setFolderId(''); setCategory(''); }}>
              {t('projects.strip.showAll')}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
