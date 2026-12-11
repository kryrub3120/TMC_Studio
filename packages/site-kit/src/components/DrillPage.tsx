import { useEffect, useState } from 'react';
import { useSiteAuth } from '../auth';
import { accountCopy } from '../account-copy';
import { useLibraryIndex } from '../library';
import { SaveDrillButton, SaveDrillsError } from '../saved-drills';
import type { SitePageProps } from '../types';
import { SiteChrome } from './SiteChrome';

export function DrillPage({ site, language, slug }: SitePageProps & { slug: string }) {
  const state = useLibraryIndex(language, 0);
  const copy = accountCopy[language];
  const drill = state.status === 'ready' ? state.index.drills.find((entry) => entry.slug === slug) : undefined;
  const { client, ready, session } = useSiteAuth();
  const [detail, setDetail] = useState<{ description: string } | null>(null);
  const id = drill?.id;
  const userId = session?.user.id;

  useEffect(() => {
    if (!ready || !client || !id) return;
    const abort = new AbortController();
    setDetail(null);
    void client.from('drill_contents').select('description').eq('drill_id', id).eq('locale', language)
      .abortSignal(abort.signal).maybeSingle().then(({ data }) => {
        if (!abort.signal.aborted) setDetail(data);
      });
    return () => abort.abort();
  }, [ready, client, id, language, userId]);

  return <SiteChrome site={site} language={language} route={{ name: site.library === 'rondo' ? 'rondo' : 'throwIn', slug }}>
    <article className="site-container py-10">
      {drill ? <>
        <p className="text-sm font-bold text-accent-text">{drill.code}</p>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <h1 className="max-w-3xl text-3xl font-extrabold tracking-tight">{drill.title}</h1>
          <div className="relative"><SaveDrillButton id={drill.id} language={language} /></div>
        </div>
        <SaveDrillsError language={language} />
        <p className="mt-3 max-w-3xl text-muted">{drill.summary}</p>
        {drill.thumbnail && <img className="mt-6 w-full max-w-xl rounded-xl" src={drill.thumbnail} alt="" />}
        {detail && <p className="mt-6 max-w-3xl whitespace-pre-line">{detail.description}</p>}
      </> : state.status === 'loading' ? <p role="status">{copy.loading}</p>
        : <p role="alert">{state.status === 'error' ? copy.error : site.copy[language].notFound.title}</p>}
    </article>
  </SiteChrome>;
}
