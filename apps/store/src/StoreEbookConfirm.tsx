import { useState, useEffect } from 'react';
import type { SitePageProps } from '@tmc/site-kit';
import { StoreFrame } from './StoreFrame';
import { editionCopy } from './StoreEbook';
import { STUDIO_URL } from './site';

export function StoreEbookConfirm({ site, language }: SitePageProps) {
  const [list, setList] = useState('ebook_rondo_50');
  useEffect(() => {
    setList(new URLSearchParams(location.search).get('list') ?? 'ebook_rondo_50');
  }, []);
  const copy = editionCopy(language, list === 'ebook_defence' ? 2 : list === 'ebook_throwin' ? 1 : 0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);

  async function confirm() {
    setBusy(true);
    setMessage('');
    const token = new URLSearchParams(window.location.search).get('token') ?? '';
    try {
      const response = await fetch(STUDIO_URL + '/.netlify/functions/confirm-subscription', {
        method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer',
        body: new URLSearchParams({ token, lang: language, list }),
      });
      if (response.status === 200 || response.status === 400) {
        setMessage(await response.text());
        setDone(true);
        history.replaceState(history.state, '', location.pathname);
      } else {
        setMessage(response.status === 503 ? await response.text() : copy.failed);
      }
    } catch {
      setMessage(copy.failed);
    } finally {
      setBusy(false);
    }
  }

  return <StoreFrame site={site} language={language} route={{ name: 'ebookConfirm' }}>
    <section className="site-container store-section text-center">
      <h1 className="kit-display">{copy.title}</h1>
      {!done && <>
        <p className="store-section-intro">{copy.consent}</p>
        <button type="button" className="kit-button kit-button-brand mt-4" disabled={busy} onClick={confirm}>
          {busy ? '…' : copy.confirm}
        </button>
      </>}
      <p className="mt-4" role="status">{message}</p>
    </section>
  </StoreFrame>;
}
