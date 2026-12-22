/** The 2.5D show at the top of the page: a match, a rondo and a throw-in. */
import { useState } from 'react';
import { useTranslation } from '@tmc/ui';
import { Film } from './Film';

const FILMS = [
  { id: 'match', tab: 'landing.hero.filmMatch', alt: 'landing.hero.altMatch' },
  { id: 'rondo', tab: 'landing.hero.filmRondo', alt: 'landing.hero.altRondo' },
  { id: 'throwin', tab: 'landing.hero.filmThrowin', alt: 'landing.hero.altThrowin' },
] as const;

export function HeroFilms() {
  const { t, language } = useTranslation();
  const [chosen, setChosen] = useState<(typeof FILMS)[number]>(FILMS[0]);
  return (
    <div className="mt-8 md:mt-10" data-testid="hero-films" data-film={chosen.id}>
      {/* A new film starts from its own picture, also after a pause. */}
      <Film key={chosen.id} name={`show-${chosen.id}-${language}`} width={1280} height={720} label={t(chosen.alt)} eager
        className="rounded-xl bg-[#1f6b2d] sm:rounded-2xl" />
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div role="group" aria-label={t('landing.hero.filmsLabel')} className="flex flex-wrap gap-2">
          {FILMS.map((film) => (
            <button
              key={film.id}
              type="button"
              aria-pressed={film.id === chosen.id}
              onClick={() => setChosen(film)}
              className={`min-h-11 whitespace-nowrap rounded-lg px-3 text-base font-semibold sm:px-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${film.id === chosen.id ? 'bg-text text-bg' : 'bg-surface text-text hover:bg-surface2'}`}
            >
              {t(film.tab)}
            </button>
          ))}
        </div>
        <p className="text-sm text-muted">{t('landing.hero.madeIn')}</p>
      </div>
    </div>
  );
}
