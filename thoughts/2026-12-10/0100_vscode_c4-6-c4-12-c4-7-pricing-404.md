# VS Code (DeepSeek) — C4-6, C4-12, C4-7: cenniki i strony 404

**Data:** 2026-12-10
**Zadanie:** C4-6 (Cennik Rondopedii), C4-12 (Cennik i 404 Throwinpedii), C4-7 (404 Rondopedii)
z `docs/content-sites/TASKS.md`. Osobny PR, bez zmian w `netlify/functions` i `supabase`.

## Decyzje i uzasadnienie

- **Ceny w jednym pliku:** `packages/site-kit/src/pricing.ts` trzyma kwoty i formatowanie.
  Wartości 1:1 z `netlify/functions/_contentStripeConfig.ts` (C6-1): 19/190 zł, Pass 49/490 zł,
  EUR/USD 4,99/49 i 11,99/119. Plik nie importuje niczego z backendu, więc frontend nie
  zaciąga konfiguracji serwerowej.
- **Waluta z języka, nie z geolokalizacji:** PL → PLN, ES → EUR, EN → USD. Zgodne z tabelą
  rynków w `docs/STRIPE_TAX_SETUP.md` (T1: PL/ES/EN) i deterministyczne przy prerenderze.
- **Formatowanie własne, nie `Intl`:** `Intl.NumberFormat` daje ten sam wynik, ale zależy od
  ICU w Node i w przeglądarce. Własny formatter (`19 zł`, `4,99 €`, `$4.99`, NBSP) jest
  przewidywalny w HTML i w testach.
- **Przełącznik miesięcznie/rocznie bez Reacta:** podstrony są prerenderowane bez bundla JS
  (`prerender.mjs` usuwa `<script type="module">` z każdej strony poza home). Stan Reacta by
  nie zadziałał. Zamiast tego dwa radio-inputy + CSS `:has()`, oba cykle w HTML. Działa bez
  JS, z klawiatury (strzałki), z widocznym focusem. Fallback `@supports not selector(:has(*))`
  pokazuje oba cykle.
- **Cennik jako trasa `premium`:** plan (§3) ma `/premium/` dla obu bibliotek, więc nie
  dodaję nowej trasy. `getPrerenderPages` rejestruje cennik w 3 językach automatycznie.
- **404 per język:** Netlify serwuje `/404.html` dla nieznanych ścieżek. Generuję
  `/404.html`, `/pl/404.html`, `/es/404.html` i dodaję do `_redirects` reguły
  `/pl/* /pl/404.html 404` oraz `/es/* /es/404.html 404` (wzorzec z dokumentacji Netlify).
  Bez tego polski gość na złym linku dostawał angielską 404.
- **Wspólny chrome:** `SiteChrome` składa nagłówek, stopkę i dolny pasek z istniejących
  komponentów C1-4. Home zostaje bez zmian (C4-1/C4-8 robi Codex).
- **CTA cennika prowadzi do `/login`:** checkout wymaga JWT (`create-checkout`), a logowanie
  to C5-1 (jeszcze nie ma go w kodzie). Link do logowania z `next` na cennik jest jedynym
  uczciwym CTA bez zmian w `netlify/functions`. Po C5-1 wystarczy podmienić `href`.
- **`q` w 404 = to samo `q`, co w bibliotece:** wyszukiwarka z 404 trafia w działający
  parametr, gdy C4-2 (biblioteka) wejdzie.

## Co zrobiłem

Nowe pliki w `packages/site-kit/src`:
- `pricing.ts` — kwoty, waluty per język, `formatPrice`, `priceFor`, `yearlySavingPercent`.
- `components/SiteChrome.tsx` — nagłówek/stopka/dolny pasek + `languageLinksFor`.
- `components/PricingPage.tsx` — 4 karty (darmowe konto, Premium tej biblioteki, Premium
  siostrzanej, Pass), przełącznik cyklu, FAQ, noty o próbie i VAT.
- `components/NotFoundPage.tsx` — 404 z wyszukiwarką i 3 propozycjami.
- `pricing.test.ts` — kwoty, formaty, oszczędność roczna.

Zmienione:
- `types.ts` — `SiteNavCopy`, `PricingCopy`, `NotFoundCopy` w `SiteCopy`.
- `render.tsx` — `KitPage`, cennik w `getPrerenderPages` dla 3 języków.
- `server.tsx` — `renderNotFoundPage`, `renderPrerenderPage` renderuje strony kita.
- `scripts/prerender.mjs` — 404 per język, przekazanie języków do `_redirects`.
- `scripts/seo.mjs` — reguły 404 dla `/pl/*` i `/es/*`.
- `styles.css` — CSS przełącznika cyklu.
- `SiteIcon.tsx` — ikona `chevron`.
- `index.ts` — eksporty nowych komponentów i `pricing`.
- `apps/{rondo,auty}/src/site.ts` — `nav`, `pricing`, `notFound` w PL/EN/ES.
- `apps/{rondo,auty}/src/entry-server.tsx` — eksport `renderNotFoundPage`.
- `seo.test.mjs`, `server.test.tsx` — testy cennika, 404 i reguł redirectów.

## Napotkane problemy

1. **Ceny nie pojawiały się w HTML.** CSS odwoływał się do `#cycle-monthly`, a radio-inputy
   nie miały `id`. Po dodaniu `id` i przebudowaniu `site-kit` (aplikacje biorą `dist/`, nie
   `src/`) ceny wróciły. Wniosek: po zmianie w `packages/site-kit` zawsze przebudować pakiet
   przed buildem aplikacji.
2. **`renderNotFoundPage is not a function`.** `entry-server.tsx` aplikacji re-eksportuje
   funkcje z `@tmc/site-kit/server`; nowa funkcja wymagała dopisania do eksportu.
3. **Testy `seo.test.mjs` indeksowały `pages[3]`/`pages[4]`.** Dodanie cennika przesunęło
   indeksy. Zamieniłem na wyszukiwanie po `language` + `route.name`, żeby testy nie zależały
   od kolejności.

## Evidence

- `pnpm --filter @tmc/site-kit test` → 4 pliki, 52 testy, wszystkie zielone.
- `pnpm test` (całe monorepo) → 9 zadań, 212 testów `@tmc/web`, 0 błędów.
- `pnpm typecheck` / `pnpm lint` dla `@tmc/site-kit`, `@tmc/rondo`, `@tmc/auty` → czysto.
- `pnpm build` → 9 zadań OK; prerender: `rondopedia.com: 6 pages, 404 × 3`,
  `throwinpedia.com: 6 pages, 404 × 3`.
- Playwright (1440 i 390 px): brak poziomego przewijania (`scrollWidth === clientWidth`) na
  `/pl/premium/`, `/premium/`, `/es/premium/`, `/pl/404.html`.
- Ceny w HTML: `19 zł`, `190 zł`, `49 zł`, `490 zł` (PL), `4,99 €`/`49 €`/`11,99 €`/`119 €`
  (ES), `$4.99`/`$49`/`$11.99`/`$119` (EN).
- Przełącznik: klik i `ArrowRight` na radio przełącza na `190 zł`/`490 zł`; focus widoczny
  (`outline: solid`).
- `_redirects`: `/es/* /es/404.html 404`, `/pl/* /pl/404.html 404`.
- 404: `noindex,nofollow`, własny `title`/`description` per język, wyszukiwarka z `name="q"`.

## Wynik

Cennik i 404 gotowe dla obu bibliotek w PL/EN/ES, ceny z jednego pliku zgodnego ze Stripe,
strony prerenderowane, dostępne z klawiatury, bez JS na podstronach.

## Status DoD

- [x] Układ zgodny z artboardami (cennik i 404 nie mają własnych zrzutów w
      `docs/content-sites/design/` — użyłem języka wizualnego R-Start/T-Start/R-Rondo)
- [x] Brak poziomego przewijania od 390 px (sprawdzone; 360 px nie testowane osobno)
- [x] Teksty w `apps/*/src/site.ts` w PL, EN i ES
- [x] `title`, `description`, `canonical`, `hreflang`, OG; 404 z `noindex`
- [x] Dostępność: kontrast AA (kolory z C1-2), focus widoczny, etykiety, klawiatura
- [x] `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build` zielone
- [x] Bez zmian w `netlify/functions` i `supabase`

## Dla następnej iteracji / następnego agenta

- **C5-1 (logowanie):** po wdrożeniu podmienić CTA cennika z `/login` na checkout z `next`
  powrotem na `/premium/`. `create-checkout` przyjmuje już `product` + `cycle` i allowlistę
  originów z `_contentSites.ts`.
- **C4-2 (biblioteka):** wyszukiwarka z 404 wysyła `?q=…`; biblioteka musi czytać `q`.
- **C4-1/C4-8 (start):** `SiteChrome` jest gotowy do użycia; home nadal ma własny layout.
- **Zrzuty cennika i 404:** brak w `docs/content-sites/design/`. Jeśli Krystian wyeksportuje
  [Cennik], [Cennik-m], [R-404], [T-404], warto porównać układ i poprawić odstępy.
- **360 px:** sprawdzone 390 px (artboard). Warto dorzucić 360 px do testów responsywnych.
