import { useState, type FormEvent } from 'react';
import { pathForRoute, type SiteLanguage, type SitePageProps } from '@tmc/site-kit';
import { StoreFrame } from './StoreFrame';
import { author, ebookRoutes, tools, storeCopy, STUDIO_URL } from './site';

export const book = {
  pl: {
    confirm: 'Potwierdź zapis',
    title: '50 rond na cały sezon', wait: 'Wkrótce · lista oczekujących',
    body: 'Od U9 do seniorów. Dobierz rondo do celu treningu i dnia mikrocyklu. Przy każdym znajdziesz diagram, progresję i pytania do zawodników.',
    features: ['PDF do czytania i druku', '50 kart A4 na boisko', 'Po polsku, angielsku i hiszpańsku'],
    language: 'Język e-booka', consent: 'Chcę, aby SPORTPREDICTOR sp. z o.o. wysłała mi e-mail o premierze wybranej wersji e-booka. Zgodę mogę wycofać w każdej chwili.', privacy: 'Polityka prywatności',
    submit: 'Zapisz mnie', sent: 'Sprawdź pocztę. Jeśli adres nie jest jeszcze na liście, potwierdź zapis w ciągu 48 godzin.',
    failed: 'Nie udało się wysłać potwierdzenia. Spróbuj ponownie później.', limit: 'Za dużo prób. Odczekaj minutę.',
    chapters: 'Spis treści', contents: ['Jak prowadzić rondo', 'Ronda dla U9–U11', 'Ronda dla U12–U15', 'Ronda dla U16 i seniorów', 'Ronda pozycyjne', 'Przejścia i pressing', 'Plany na mikrocykl', 'Karty do druku'],
    preview: 'Zajrzyj do środka', sample: 'Zobacz darmowe ronda', questions: 'Pytania',
    faq: [['Kiedy premiera i ile będzie kosztować e-book?', 'Datę i cenę podamy w wiadomości o premierze. Zapis jest bezpłatny.'], ['Czy muszę mieć konto?', 'Nie. Wybierz język i potwierdź adres e-mail.'], ['Jak się wypisać?', 'Kliknij link wypisu na dole wiadomości.']],
  },
  en: {
    confirm: 'Confirm subscription',
    title: '50 Rondos for the Whole Season', wait: 'Coming soon · waiting list',
    body: 'From U9s to senior teams. Choose a rondo for your training goal and the day of the week. Each includes a diagram, a progression and questions for your players.',
    features: ['PDF for reading and printing', '50 A4 pitch cards', 'In English, Spanish and Polish'],
    language: 'E-book language', consent: 'I want SPORTPREDICTOR sp. z o.o. to email me when the selected edition launches. I can withdraw my consent at any time.', privacy: 'Privacy policy',
    submit: 'Join the list', sent: 'Check your inbox. If you’re new to the list, confirm your email within 48 hours.',
    failed: 'We couldn’t send a confirmation. Please try again later.', limit: 'Too many attempts. Wait a minute.',
    chapters: 'Contents', contents: ['How to coach a rondo', 'U9–U11 rondos', 'U12–U15 rondos', 'U16 and senior rondos', 'Positional rondos', 'Transitions and pressing', 'Weekly plans', 'Printable cards'],
    preview: 'Look inside', sample: 'Explore free rondos', questions: 'Questions',
    faq: [['When will it launch and what will it cost?', 'The launch email will include the date and price. Joining the list is free.'], ['Do I need an account?', 'No. Select a language and confirm your email address.'], ['How do I unsubscribe?', 'Use the unsubscribe link at the bottom of the email.']],
  },
  es: {
    confirm: 'Confirmar suscripción',
    title: '50 rondos para toda la temporada', wait: 'Próximamente · lista de espera',
    body: 'De sub-9 a sénior. Elige un rondo según el objetivo de la sesión y el día del microciclo. Cada uno incluye un diagrama, una progresión y preguntas para tus jugadores.',
    features: ['PDF para leer e imprimir', '50 fichas A4 para el campo', 'En español, inglés y polaco'],
    language: 'Idioma del libro', consent: 'Quiero que SPORTPREDICTOR sp. z o.o. me envíe un correo cuando se publique la edición elegida. Puedo retirar mi consentimiento en cualquier momento.', privacy: 'Política de privacidad',
    submit: 'Apuntarme', sent: 'Revisa tu correo. Si aún no estás en la lista, confirma tu dirección en las próximas 48 horas.',
    failed: 'No se pudo enviar la confirmación. Inténtalo más tarde.', limit: 'Demasiados intentos. Espera un minuto.',
    chapters: 'Índice', contents: ['Cómo dirigir un rondo', 'Rondos de sub-9 a sub-11', 'Rondos de sub-12 a sub-15', 'Rondos para sub-16 y sénior', 'Rondos posicionales', 'Transiciones y presión', 'Planes de microciclo', 'Fichas para imprimir'],
    preview: 'Por dentro', sample: 'Ver rondos gratuitos', questions: 'Preguntas',
    faq: [['¿Cuándo saldrá y cuánto costará?', 'Indicaremos la fecha y el precio en el correo de lanzamiento. Apuntarse es gratis.'], ['¿Necesito una cuenta?', 'No. Elige un idioma y confirma tu correo.'], ['¿Cómo me doy de baja?', 'Usa el enlace al final del correo.']],
  },
};

const editions = [
  { list: 'ebook_rondo_50', chapters: { pl: [], en: [], es: [] } },
  { list: 'ebook_throwin', chapters: {
    pl: ['Ustawienie przy aucie', 'Sygnały i role', 'Warianty w ataku', 'Zabezpieczenie po stracie'],
    en: ['Throw-in setup', 'Signals and roles', 'Attacking variations', 'Cover after losing possession'],
    es: ['Colocación en el saque', 'Señales y roles', 'Variantes de ataque', 'Cobertura tras pérdida'],
  } },
  { list: 'ebook_defence', chapters: {
    pl: ['Rzut od bramki rywala', 'Obrona wysoka', 'Skok ze średniej do wysokiej', 'Obrona średnia', 'Skok z niskiej do średniej', 'Obrona niska', 'Obrona pola karnego', 'Przejście do obrony', 'Obrona indywidualna', 'Rola bramkarza'],
    en: ['Opponent’s goal kick', 'High press', 'Mid block to high press', 'Mid block', 'Low to mid block', 'Low block', 'Defending the box', 'Defensive transition', 'Individual defending', 'Goalkeeping'],
    es: ['Saque de meta rival', 'Presión alta', 'Del bloque medio al alto', 'Bloque medio', 'Del bloque bajo al medio', 'Bloque bajo', 'Defensa del área', 'Transición defensiva', 'Defensa individual', 'El portero'],
  } },
] as const;

export function editionCopy(language: SiteLanguage, index: number) {
  const base = book[language];
  if (!index) return base;
  const [title, body] = storeCopy[language].books[index];
  return { ...base, title: title.replace(/\.$/, ''), body, contents: editions[index].chapters[language],
    features: [base.features[0], base.features[2]],
    sample: { pl: 'Zobacz ćwiczenia', en: 'See the drills', es: 'Ver ejercicios' }[language] };
}

function Waitlist({ language, index }: { language: SiteLanguage; index: number }) {
  const copy = book[language];
  const [status, setStatus] = useState<'idle' | 'busy' | 'sent' | 'failed' | 'limit'>('idle');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === 'busy') return;
    const data = new FormData(event.currentTarget);
    setStatus('busy');
    try {
      const result = await fetch(STUDIO_URL + '/.netlify/functions/subscribe', {
        method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ list: editions[index].list, email: data.get('email'), locale: data.get('locale'), website: data.get('website'), consent: data.has('consent') }),
      });
      setStatus(result.status === 202 ? 'sent' : result.status === 429 ? 'limit' : 'failed');
    } catch { setStatus('failed'); }
  }
  return <form className="store-card mt-5 bg-white p-5 shadow-lg" method="post" onSubmit={submit}>
    {status === 'sent' ? <p role="status">{copy.sent}</p> : <>
      <fieldset disabled={status === 'busy'}>
        <legend className="font-bold">{copy.language}</legend>
        <div className="my-3 flex flex-wrap gap-2">
          {(['pl','en','es'] as const).map(locale => <label key={locale} lang={locale}>
            <input className="peer sr-only" type="radio" name="locale" value={locale} defaultChecked={language === locale} required />
            <span className="block cursor-pointer rounded-full border px-3 py-2 text-sm font-bold peer-checked:bg-[var(--identity-ink)] peer-checked:text-white peer-focus-visible:ring">
              {{ pl: 'Polski', en: 'English', es: 'Español' }[locale]}
            </span>
          </label>)}
        </div>
        <input hidden tabIndex={-1} autoComplete="off" name="website" />
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" name="consent" required />{copy.consent}</label>
        <div className="store-waiting">
          <input type="email" name="email" autoComplete="email" aria-label={storeCopy[language].email} placeholder={storeCopy[language].email} maxLength={254} required />
          <button type="submit" className="kit-button kit-button-brand">{status === 'busy' ? '…' : copy.submit}</button>
        </div>
      </fieldset>
      {(status === 'limit' || status === 'failed') && <p role="alert" className="mt-2 text-red-700">{copy[status]}</p>}
      <a className="mt-3 inline-block text-xs underline" href={pathForRoute(language, { name: 'legal', document: 'privacy' })}>{copy.privacy}</a>
    </>}
  </form>;
}

export function StoreEbook({ site, language, data }: SitePageProps & { data?: unknown }) {
  const index = data === 1 || data === 2 ? data : 0;
  const copy = editionCopy(language, index);
  const tool = tools[index + 1];
  return <StoreFrame site={site} language={language} route={ebookRoutes[index]}>
    <nav className="site-container flex flex-wrap gap-4 py-4" aria-label={storeCopy[language].ebooks}>
      {ebookRoutes.map((route, i) => <a key={route.slug} href={pathForRoute(language, route)}
        aria-current={index === i ? 'page' : undefined} className="underline underline-offset-4 aria-[current=page]:font-bold">
        {tools[i + 1].name}
      </a>)}
    </nav>
    <section className="store-section bg-gradient-to-b from-[var(--store-lime-soft)] to-white">
      <div className="site-container grid items-center gap-8 md:grid-cols-[2fr_3fr]">
        <div className={`ebook-cover ebook-cover-${tool.theme} store-dark mx-auto`}>
          <strong className="flex items-center gap-2"><img src={tool.logo} alt="" width="24" height="24" />{tool.name}</strong>
          <div className="my-5 text-2xl font-extrabold leading-tight md:text-4xl">{copy.title}</div>
          <small>{author}</small>
        </div>
        <div>
          <p className="store-kicker">{copy.wait}</p><h1 className="kit-display">{copy.title}</h1>
          <p className="store-section-intro">{copy.body}</p>
          <ul className="mt-4 flex flex-wrap gap-3 text-sm">{copy.features.map(f => <li key={f}><b className="text-accent-text">✓ </b>{f}</li>)}</ul>
          <Waitlist language={language} index={index} />
        </div>
      </div>
    </section>
    <div className="site-container store-section store-ebook-grid">
      <section><h2 className="kit-display">{copy.chapters}</h2><ol className="store-card mt-5 divide-y">
        {copy.contents.map((name,i) => <li className="flex gap-4 p-3 font-bold" key={name}><span className="text-accent-text">{String(i + 1).padStart(2, '0')}</span>{name}</li>)}
      </ol></section>
      <section><h2 className="kit-display">{copy.preview}</h2>
        <div className="my-5 grid grid-cols-3 gap-3" aria-hidden="true">
          {[1,2,3].map(i => <div key={i} className="ebook-page"><div /><div /></div>)}
        </div>
        <a className="kit-button kit-button-outline" href={new URL(tool.url).origin + pathForRoute(language, { name: 'home' })}>{copy.sample}</a>
      </section>
    </div>
    <section className="store-section store-soft px-4"><div className="mx-auto max-w-3xl">
      <h2 className="kit-display mb-5">{copy.questions}</h2>
      {copy.faq.map(([q,a]) => <details key={q} className="store-card mb-2 bg-white p-4"><summary className="cursor-pointer font-bold">{q}</summary><p className="mt-3">{a}</p></details>)}
    </div></section>
  </StoreFrame>;
}
