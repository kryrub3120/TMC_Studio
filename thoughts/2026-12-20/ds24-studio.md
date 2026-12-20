# DS-24: audyt brakujących tłumaczeń Studio

**Data:** 2026-12-20
**Gałąź:** `agent/deepseek/issue-229`
**Zakres:** publiczne strony `apps/web/src/pages` oraz tłumaczenia `packages/ui/src/locales/{en,pl,es}.ts`.
**Zasada:** bez zmian w aplikacji. Poniżej wyłącznie potwierdzone przypadki widocznego polskiego lub angielskiego tekstu przy innym języku (bez marek i kodów).

## Metoda

- Przejrzałem wszystkie strony w `apps/web/src/pages/*.tsx` i porównałem z `packages/ui/src/locales/{en,pl,es}.ts`.
- Sprawdziłem kompletność kluczy: `en`, `pl` i `es` mają po 2062 klucze, bez braków i nadmiarowych kluczy.
- Sprawdziłem, czy publiczne teksty w `pl.ts` / `es.ts` nie zostały po angielsku (porównanie z `en.ts` i wyszukiwanie słów funkcyjnych) — w publicznych kluczach nie ma takich przypadków.
- Sprawdziłem też nielokalizowane literały, atrybuty i daty w komponentach stron.
- Pominięto marki i kody (np. `TMC Studio`, `Supabase`, `Stripe`, `macOS`, `Windows`, `KRS`, `NIP`, `REGON`, nazwy planów `Free` / `Pro` / `Team`).

## Potwierdzone przypadki

### 1. `apps/web/src/pages/LandingPage.tsx:281` — polski placeholder w mockupie palety poleceń

W `PaletteMock` (renderowany na stronie głównej w linii 582, sekcja „Keyboard-first”) tekst `Szukaj polecenia…` jest zaszyty w JSX. Przy wybranym EN lub ES użytkownik nadal widzi polski tekst.

**Proponowane brzmienie:**
- **PL:** `Szukaj polecenia…`
- **EN:** `Search commands…`
- **ES:** `Buscar comando…`

### 2. `apps/web/src/pages/LandingPage.tsx:331` — polska plakietka `Gość` w mockupie przeglądarki

W `BrowserMock` (renderowany w linii 610, sekcja „browser-first”) plakietka `Gość` jest zaszyta w JSX. Przy EN i ES widoczny jest polski tekst. Te same wartości są już w lokalach pod kluczem `pricingPage.plans.guestName` (`Gość` / `Guest` / `Invitado`).

**Proponowane brzmienie:**
- **PL:** `Gość`
- **EN:** `Guest`
- **ES:** `Invitado`

### 3. `apps/web/src/pages/LandingPage.tsx:215` — angielski tytuł w nagłówku makiety hero

W `HeroDemo` nagłówek okna ma zaszyty tekst `TMC Studio — Build-up 4-3-3`. Przy PL i ES widać angielskie `Build-up` (marka `TMC Studio` zostaje bez zmian; tłumaczenia wymaga opis fazy). Terminologia jest już spójna z lokalem: PL `Rozegranie 4-3-3`, ES `Salida 4-3-3`.

**Proponowane brzmienie:**
- **PL:** `TMC Studio — Rozegranie 4-3-3`
- **EN:** `TMC Studio — Build-up 4-3-3`
- **ES:** `TMC Studio — Salida 4-3-3`

### 4. `apps/web/src/pages/PublicPageShell.tsx:9` — angielska data w nagłówku stron prawnych

`LEGAL_UPDATED_AT = 'June 16, 2026'` jest wstawiana w `PublicPageShell.tsx:126` przez `t('legal.updated', { date: updatedAt })`. Przy PL widnieje `Ostatnia aktualizacja: June 16, 2026`, a przy ES `Última actualización: June 16, 2026`. Dotyczy stron `/accessibility`, `/cookies`, `/privacy`, `/refunds`, `/terms`.

**Proponowane brzmienie:**
- **PL:** `16 czerwca 2026`
- **EN:** `June 16, 2026`
- **ES:** `16 de junio de 2026`

Docelowo najlepiej trzymać w kodzie datę ISO (`2026-06-16`) i formatować ją przez `Intl.DateTimeFormat(language, { dateStyle: 'long' })`, ale samo brzmienie per język powinno być jak wyżej.

### 5. `apps/web/src/pages/LegalNoticePage.tsx:26` + `packages/ui/src/legal-details.ts:14` — polska data rejestracji na stronie prawnej

`COMPANY_DETAILS.registeredAt` ma wartość `'10 stycznia 2022 r.'` i jest wstawiana w `LegalNoticePage.tsx:26` przez `t('legal.legalNotice.registeredAt', { date })`. Przy EN widnieje `Registration date: 10 stycznia 2022 r.`, a przy ES `Fecha de registro: 10 stycznia 2022 r.`.

**Proponowane brzmienie:**
- **PL:** `10 stycznia 2022 r.`
- **EN:** `January 10, 2022`
- **ES:** `10 de enero de 2022`

Podobnie jak w przypadku 4: można użyć daty ISO (`2022-01-10`) i formatować przez `Intl.DateTimeFormat(language, { dateStyle: 'long' })` zamiast trzymać jeden język w stałej.

## Co zostało

- Zgodnie z zadaniem nie wprowadzono żadnych zmian w aplikacji ani w lokalach — raport zawiera tylko propozycje.
- Do decyzji koordynatora: czy nowe teksty z przypadków 1–3 dodać jako osobne klucze w `packages/ui/src/locales/{en,pl,es}.ts`, czy część z nich oprzeć na istniejących kluczach (np. `pricingPage.plans.guestName` dla „Gość”).
- Do wdrożenia w osobnym zadaniu: lokalizacja dat (przypadki 4–5), najlepiej przez `Intl.DateTimeFormat` z klucza ISO.
