import { useState } from 'react';
import { tmcStudioUrl } from '../routes';
import { SITE_LANGUAGES, type SiteConfig, type SiteLanguage } from '../types';
import { DrillCard } from './DrillCard';
import { FilterChip, FilterSheet } from './Filters';
import { Paywall, PlanCounter } from './Membership';
import { DrawnInStudio, MobileBottomBar, SiteFooter, SiteHeader } from './SiteNavigation';

export interface KitPreviewCopy {
  search: string;
  library: string;
  browse: string;
  plan: string;
  saved: string;
  account: string;
  signIn: string;
  signUp: string;
  signedIn: string;
  navigation: string;
  help: string;
  legal: [string, string, string, string, string];
  family: string;
  store: string;
  latest: string;
  filters: string;
  moreFilters: string;
  clear: string;
  apply: string;
  close: string;
  remove: string;
  save: string;
  unsave: string;
  goals: string;
  options: [string, string, string, string];
  drills: [string, string, string, string];
  facts: [string, string];
  zone?: string;
  premiumTitle: string;
  premiumBody: string;
  seePremium: string;
  compare: string;
  availablePlans: string;
  fullPlans: string;
  unlimitedPlans: string;
  planLimit: string;
  studioTitle: string;
  openStudio: string;
  studioBody: string;
}

const store = 'https://tacticsmadeclear.store';
const legalPaths = {
  en: ['legal/terms/', 'legal/privacy/', 'legal/cookies/', 'legal/refunds/', 'legal/company/'],
  pl: ['pl/prawne/regulamin/', 'pl/prawne/prywatnosc/', 'pl/prawne/cookies/', 'pl/prawne/zwroty/', 'pl/prawne/dane-firmy/'],
  es: ['es/legal/terms/', 'es/legal/privacy/', 'es/legal/cookies/', 'es/legal/refunds/', 'es/legal/company/'],
};

export function KitPreview({ site, language, copy }: { site: SiteConfig; language: SiteLanguage; copy: KitPreviewCopy }) {
  const [signedIn, setSignedIn] = useState(false);
  const [active, setActive] = useState<string[]>([]);
  const [draft, setDraft] = useState<string[]>([]);
  const [saved, setSaved] = useState([2]);
  const languages = Object.fromEntries(SITE_LANGUAGES.map((code) => [code, code === 'en' ? '/_kit' : `/${code}/_kit`]));
  const search = { label: copy.search, href: '#search' };
  const nav = [
    { label: copy.library, href: '#library' },
    { label: copy.browse, href: '#search' },
    { label: copy.plan, href: '#plans' },
    { label: 'Premium', href: '#premium' },
  ];
  const account = { label: copy.account, href: '#account' };
  const visibleDrills = copy.drills.map((title, index) => ({ title, index }))
    .filter(({ index }) => active.length === 0 || active.includes(copy.options[index]));

  return (
    <div className="kit-preview kit-with-bottom-bar min-h-screen bg-surface text-text">
      <SiteHeader site={site} language={language} languages={languages} links={nav} search={search}
        navigationLabel={copy.navigation}
        account={signedIn ? { account } : {
          login: { label: copy.signIn, href: '#sign-in' },
          signup: { label: copy.signUp, href: '#sign-up' },
        }} />
      <main>
        <section id="search" className="scroll-mt-4 bg-[linear-gradient(var(--site-accent-soft),var(--color-surface))]">
          <div className="site-container py-10 md:py-14">
            <h1 className="max-w-2xl text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
              {site.copy[language].heroTitle}
            </h1>
            <p className="mt-3 max-w-prose text-muted">{site.copy[language].heroBody}</p>
            <fieldset className="mt-6">
              <legend className="mb-2 text-sm font-bold">{copy.goals}</legend>
              <div className="flex flex-wrap gap-2">
                {copy.options.map((option) => (
                  <FilterChip key={option} label={option} selected={active.includes(option)}
                    onToggle={() => setActive((current) => toggle(current, option))} />
                ))}
              </div>
            </fieldset>
          </div>
        </section>

        <section id="library" className="site-container scroll-mt-4 pb-10">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3 md:items-center">
            <h2 className="text-2xl font-extrabold tracking-tight">{copy.latest}</h2>
            <FilterSheet title={copy.filters} triggerLabel={copy.moreFilters} closeLabel={copy.close}
              clearLabel={copy.clear} applyLabel={copy.apply} onOpen={() => setDraft(active)}
              onClear={() => setDraft([])} onApply={() => setActive(draft)}>
              <fieldset>
                <legend className="mb-3 text-sm font-bold">{copy.goals}</legend>
                <div className="flex flex-wrap gap-2">
                  {copy.options.map((option) => (
                    <FilterChip key={option} label={option} selected={draft.includes(option)}
                      onToggle={() => setDraft((current) => toggle(current, option))} />
                  ))}
                </div>
              </fieldset>
            </FilterSheet>
          </div>
          {active.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {active.map((option) => (
                <FilterChip key={option} label={option} removeLabel={`${copy.remove} ${option}`}
                  onRemove={() => setActive((current) => toggle(current, option))} />
              ))}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {visibleDrills.map(({ title, index }) => (
              <DrillCard key={title} title={title} href={index === 3 ? '#premium' : '#diagram'}
                diagram={<SamplePitch throwIn={Boolean(copy.zone)} variation={index} />}
                zone={copy.zone} premiumLabel={index === 3 ? 'Premium' : undefined}
                tags={[copy.options[index]]} facts={copy.facts}
                save={{
                  label: `${saved.includes(index) ? copy.unsave : copy.save} ${title}`,
                  pressed: saved.includes(index),
                  onToggle: () => setSaved((current) => toggle(current, index)),
                }} />
            ))}
          </div>
        </section>

        <section id="diagram" className="site-container scroll-mt-4 pb-10">
          <div className="max-w-2xl overflow-hidden rounded-xl border border-border">
            <h2 className="p-4 text-xl font-bold">{copy.drills[0]}</h2>
            <div className="aspect-[10/7] overflow-hidden"><SamplePitch throwIn={Boolean(copy.zone)} variation={0} /></div>
          </div>
        </section>

        <section id="premium" className="site-container scroll-mt-4 pb-10">
          <Paywall label={`${site.name} Premium`} title={copy.premiumTitle} body={copy.premiumBody}
            primary={{ label: copy.seePremium, href: '#plans' }}
            secondary={{ label: copy.compare, href: '#plans' }} />
        </section>

        <section id="plans" className="site-container scroll-mt-4 pb-10">
          <h2 className="mb-4 text-xl font-bold">{copy.plan}</h2>
          <div className="grid gap-3 md:grid-cols-3">
            <PlanCounter used={2} allowance={{ limit: 3, label: copy.availablePlans }} />
            <PlanCounter used={3} allowance={{ limit: 3, label: copy.fullPlans, atLimitMessage: copy.planLimit }} />
            <PlanCounter used={4} allowance={{ limit: null, label: copy.unlimitedPlans }} />
          </div>
        </section>

        <section id="saved" className="site-container pb-8" aria-labelledby="kit-saved">
          <h2 id="kit-saved" className="text-xl font-bold">{copy.saved}</h2>
          <ul className="mt-2 space-y-1 text-sm text-muted" aria-live="polite">
            {saved.map((index) => <li key={index}>{copy.drills[index]}</li>)}
          </ul>
        </section>
        <section id="account" className="site-container pb-8">
          <h2 className="mb-4 text-xl font-bold">{copy.account}</h2>
          <div id="sign-in">
            <div id="sign-up">
              <label className="inline-flex min-h-11 items-center gap-2">
                <input type="checkbox" checked={signedIn} onChange={(event) => setSignedIn(event.currentTarget.checked)}
                  className="h-5 w-5 accent-accent-text" />
                {copy.signedIn}
              </label>
            </div>
          </div>
        </section>
      </main>

      <DrawnInStudio site={site} language={language} title={copy.studioTitle} body={copy.studioBody} linkLabel={copy.openStudio} />
      <SiteFooter site={site} language={language} languages={languages} description={site.copy[language].metaDescription}
        groups={[
          { title: site.name, links: nav },
          { title: copy.family, links: [
            { label: 'TMC Studio', href: tmcStudioUrl(site, language) },
            { label: 'Rondopedia', href: 'https://rondopedia.com/' },
            { label: 'Throwinpedia', href: 'https://throwinpedia.com/' },
            { label: copy.store, href: store },
          ] },
        ]}
        help={{
          title: copy.help,
          links: [
            ...copy.legal.map((label, index) => ({ label, href: `${store}/${legalPaths[language][index]}` })),
            account,
          ],
        }} />
      <MobileBottomBar label={copy.navigation} links={[
        { ...search, icon: 'search', current: true },
        { label: copy.browse, href: '#library', icon: 'grid' },
        { label: copy.saved, href: '#saved', icon: 'heart' },
        { ...account, icon: 'user' },
      ]} />
    </div>
  );
}

function toggle<T>(values: T[], value: T): T[] {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

const spots = [
  [[50, 12], [24, 50], [76, 50], [50, 88], [45, 43], [58, 60]],
  [[49, 16], [28, 40], [73, 42], [64, 82], [43, 62], [56, 35]],
  [[55, 17], [23, 42], [71, 54], [44, 85], [59, 61], [47, 42]],
  [[33, 17], [73, 17], [33, 81], [73, 81], [51, 41], [56, 60]],
];

function SamplePitch({ throwIn, variation }: { throwIn: boolean; variation: number }) {
  const players = throwIn ? [[78 - 13 * variation, 86], [84 - 13 * variation, 53], [91 - 13 * variation, 60]]
    : spots[variation];
  return (
    <div className={`kit-pitch ${throwIn ? 'kit-pitch-throw' : 'kit-pitch-rondo'}`} aria-hidden="true">
      <span className="kit-pitch-lines" />
      {players.map(([left, top], index) => (
        <span key={index} className={`kit-pitch-player ${index >= (throwIn ? 2 : 4) ? 'kit-pitch-defender' : ''}`}
          style={{ left: `${left}%`, top: `${top}%` }} />
      ))}
    </div>
  );
}
