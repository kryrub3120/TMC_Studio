/** Club and academy on the pricing page: no price, a form and WhatsApp. */
import { useState, type FormEvent } from 'react';
import { useTranslation } from '@tmc/ui';
import { LocalizedLink as Link } from '../components/LocalizedLink';
import { CLUB_CONTACT, whatsappUrl } from '../config/clubContact';

const TEAM_RANGES = ['2-10', '11-20', '21-40', '40+'];
const field = 'mt-2 w-full rounded-md border border-border bg-surface2 px-3 py-2 text-base text-text';

export function ClubOffer() {
  const { t, language } = useTranslation();
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [club, setClub] = useState('');
  const [teams, setTeams] = useState('');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget).entries());
    setStatus('sending');
    try {
      const response = await fetch('/api/club-inquiry', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, language }),
      });
      if (!response.ok) throw new Error('delivery failed');
      setStatus('sent');
    } catch {
      setStatus('error');
    }
  };

  const message = t('pricingPage.club.whatsappMessage', { club: club || '…', teams: teams || '…' });

  return (
    <section id="club" className="mt-6 grid gap-8 rounded-xl border border-border bg-surface p-6 md:grid-cols-2 md:p-8" data-testid="club-offer">
      <div>
        <h2 className="tmc-display text-xl font-semibold">{t('pricingPage.club.name')}</h2>
        <p className="mt-1 text-sm text-muted">{t('pricingPage.club.tagline')}</p>
        <p className="mt-4 text-2xl font-bold">{t('pricingPage.club.price')}</p>
        <ul className="mt-4 space-y-2 text-base text-muted">
          {['squads', 'banks', 'coordinator', 'lineups', 'modules'].map((key) => (
            <li key={key} className="flex gap-2"><span className="text-accent" aria-hidden="true">✓</span>{t(`pricingPage.club.features.${key}`)}</li>
          ))}
        </ul>
        <p className="mt-4 text-sm font-medium">{t('pricingPage.club.languages')}</p>
        <a
          href={whatsappUrl(message)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex rounded-md border border-border px-4 py-2.5 text-base font-medium text-text transition-colors hover:bg-surface2"
        >
          {t('pricingPage.club.whatsapp')} {CLUB_CONTACT.whatsappShown}
        </a>
        <p className="mt-3 text-sm text-muted">
          <a className="underline" href={`mailto:${CLUB_CONTACT.email}`}>{CLUB_CONTACT.email}</a>
        </p>
      </div>

      {status === 'sent' ? (
        <div role="status" className="self-center rounded-md border border-accent bg-surface2 p-6 text-center">
          <h3 className="text-lg font-semibold">{t('pricingPage.club.sentTitle')}</h3>
          <p className="mt-2 text-muted">{t('pricingPage.club.sentBody')}</p>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" aria-label={t('pricingPage.club.cta')}>
          <input name="website" className="hidden" tabIndex={-1} autoComplete="off" />
          <label className="block text-sm font-medium">{t('pricingPage.club.form.name')}<input name="name" required maxLength={100} autoComplete="name" className={field} /></label>
          <label className="block text-sm font-medium">{t('pricingPage.club.form.email')}<input name="email" type="email" required maxLength={254} autoComplete="email" className={field} /></label>
          <label className="block text-sm font-medium">{t('pricingPage.club.form.club')}<input name="club" required maxLength={120} value={club} onChange={(event) => setClub(event.target.value)} className={field} /></label>
          <label className="block text-sm font-medium">{t('pricingPage.club.form.teams')}
            <select name="teams" required value={teams} onChange={(event) => setTeams(event.target.value)} className={field}>
              <option value="" disabled>{t('pricingPage.club.form.choose')}</option>
              {TEAM_RANGES.map((range) => <option key={range} value={range}>{range === '40+' ? t('pricingPage.club.form.over40') : range}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium">{t('pricingPage.club.form.phone')}<input name="phone" type="tel" maxLength={40} autoComplete="tel" className={field} /></label>
          <label className="block text-sm font-medium">{t('pricingPage.club.form.needs')}<textarea name="needs" rows={3} maxLength={3000} className={field} /></label>
          {status === 'error' && <p role="alert" className="text-sm text-red-400">{t('pricingPage.club.error')}</p>}
          <button disabled={status === 'sending'} className="rounded-md bg-accent px-5 py-3 text-base font-medium text-bg disabled:opacity-50">
            {status === 'sending' ? t('pricingPage.club.sending') : t('pricingPage.club.cta')}
          </button>
          <p className="text-xs text-muted">
            {t('pricingPage.club.privacy')} <Link to="/privacy" className="underline">{t('pricingPage.club.privacyLink')}</Link>
          </p>
        </form>
      )}
    </section>
  );
}
