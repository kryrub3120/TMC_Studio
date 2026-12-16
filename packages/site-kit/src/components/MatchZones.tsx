import { useEffect, useState } from 'react';
import { useSiteAuth } from '../auth';
import type { LibraryIndex } from '../library';
import { matchCopy } from '../plan-copy';
import { printCopy } from '../print-copy';
import { assignZone, newItem, signalConflict, zones, type PlanItem } from '../training-plan';
import type { SiteLanguage } from '../types';
import { pathForRoute } from '../routes';

export function MatchZones({ language, items, index, premium, onChange }: {
  language: SiteLanguage; items: PlanItem[]; index: LibraryIndex; premium: boolean; onChange: (items: PlanItem[]) => void;
}) {
  const { client } = useSiteAuth();
  const copy = matchCopy[language];
  const zoneName = (zone: string) => zone === 'several' ? copy.several : index.labels.zone?.[zone] ?? zone;
  const ids = items.map(i => i.drill_id).filter(Boolean).join(',');
  const [details, setDetails] = useState<Record<string, { practice: string | null; signal: string | null }>>({});
  useEffect(() => {
    setDetails({});
    if (!client || !ids) return;
    const abort = new AbortController();
    void client.from('drill_contents').select('drill_id,practice,signal').eq('locale', language)
      .in('drill_id', ids.split(',')).abortSignal(abort.signal).then(({ data }) => {
        if (data && !abort.signal.aborted) setDetails(Object.fromEntries(data.map(row => [row.drill_id, row])));
      });
    return () => abort.abort();
  }, [client, ids, language]);
  const card = 'min-w-0 rounded-2xl border border-border bg-surface p-4';
  const field = 'mt-1 min-h-11 w-full rounded-lg border border-border bg-surface px-2 font-normal';
  const drills = new Map(index.drills.map(d => [d.id, d]));
  return <section className="my-5 space-y-4">
    <h2 className="text-xl font-extrabold">{copy.zones}</h2>
    <div aria-hidden="true" className="rounded-2xl bg-[#258544] p-3 text-white">
      <div className="relative grid h-20 grid-cols-4 items-center border-2 text-center text-[10px] font-bold uppercase md:h-40 md:text-sm">
        <span className="absolute left-1/2 h-full border-l-2" />
        <span className="absolute left-1/2 aspect-square h-1/3 -translate-x-1/2 rounded-full border-2" />
        {zones.slice(0,4).map(zone => <span key={zone} className="z-10 flex h-full items-center justify-center border-dashed border-white/60 last:border-0 border-r-2">{zoneName(zone)}</span>)}
      </div>
    </div>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {zones.map(zone => {
        const item = items.find(i => i.zone === zone);
        const choices = index.drills.filter(d => (d.zone === zone || d.zone === 'several') && (premium || d.access === 'free'));
        const edit = (patch: Partial<PlanItem>) => onChange(items.map(i => i === item ? { ...i, ...patch } : i));
        const suggestion = details[item?.drill_id ?? '']?.signal;
        return <div key={zone} className={card + ' space-y-3 text-sm'}>
          <label className="block font-bold"><span className="text-accent-text">■ </span>{zoneName(zone)}
            <select className={field} value={item?.drill_id ?? ''} onChange={e => {
              const drill = drills.get(e.target.value);
              onChange(assignZone(items, zone, drill && newItem(drill)));
            }}>
              <option value="">{copy.choose}</option>
              {item && !choices.some(d => d.id === item.drill_id) && <option value={item.drill_id ?? ''}>{item.custom_title ?? item.zone}</option>}
              {choices.map(d => <option value={d.id} key={d.id}>{d.code} · {d.title}</option>)}
            </select>
          </label>
          {item && <>
            <label className="block font-bold">{printCopy[language].signal}
              <input className={field} maxLength={120} value={item.signal ?? ''} onChange={e => edit({ signal: e.target.value })} />
            </label>
            {suggestion && !item.signal && suggestion.length <= 120 && <button type="button" className="text-accent-text underline" onClick={() => edit({ signal: suggestion })}>+ {suggestion}</button>}
            {signalConflict(items,item) && <p role="alert" className="font-bold text-red-700">{copy.conflict}</p>}
            <label className="block font-bold">{copy.hint}
              <textarea className={field} maxLength={1000} value={item.notes ?? ''} onChange={e => edit({ notes: e.target.value })} />
            </label>
          </>}
        </div>;
      })}
    </div>
    <div className="grid gap-4 md:grid-cols-2">
      <section className={card}><h3 className="font-extrabold">{copy.sheet}</h3>
        <table className="w-full table-fixed break-words text-sm"><tbody>{items.map(i => <tr key={i.id} className="border-b border-border">
          <th className="py-3 text-left">{i.signal || '—'}</th><td>{zoneName(i.zone!)}</td><td>{drills.get(i.drill_id ?? '')?.title ?? i.custom_title}</td>
        </tr>)}</tbody></table>
      </section>
      <section className={card}><h3 className="font-extrabold">{copy.practice}</h3>
        {!items.length && <p>{copy.empty}</p>}
        {items.map(i => {
          const drill = drills.get(i.drill_id ?? '');
          return drill && <div key={i.id} className="mt-3 text-sm">
            <a className="font-bold text-accent-text underline" href={pathForRoute(language, { name: 'throwIn', slug: drill.slug })}>{drill.code} · {drill.title}</a>
            <p>{details[drill.id]?.practice}</p>
          </div>;
        })}
      </section>
    </div>
  </section>;
}
