# VS Code (DeepSeek) — dopasowanie cenników i 404 do zrzutów z PR 45

**Data:** 2026-12-11
**Zadanie:** dopasować C4-6, C4-12 i C4-7 do artboardów dodanych w PR 45
(`docs/content-sites/design/`: Cennik, Cennik-m, T-Cennik, R-404, T-404).
Poprzednia wersja (PR 44) była zbudowana bez tych zrzutów.

## Co było inne w projekcie

Porównałem zrzuty z tym, co wdrożyłem w PR 44. Różnice:

| Element | PR 44 | Artboard |
| --- | --- | --- |
| Hero | lewa strona, eyebrow „Plany" | wyśrodkowany, eyebrow „Premium jest dodatkiem, nie warunkiem", tytuł „Za darmo znaczy za darmo. Premium, gdy chcesz więcej." |
| Przełącznik | wyśrodkowany, domyślnie miesięcznie | domyślnie **rocznie**, plakietka „2 miesiące gratis" w środku przycisku |
| Karty | 4 karty, bez logo | logo biblioteki w tytule karty, cena + „czyli X miesięcznie", przycisk pod ceną |
| Rząd pod kartami | jedna linia z notą VAT | 4 pozycje z ✓: metody płatności, faktura VAT, przypomnienie, anulowanie |
| Porównanie planów | brak | tabela 6 wierszy × 3 kolumny |
| Baner klubowy | brak | „Klub albo akademia?" + „Napisz do nas" |
| FAQ | jedna kolumna, 5 pytań | dwie kolumny (tytuł + opis z e-mailem po lewej, pytania po prawej), 6 pytań |
| 404 | lista 3 kart propozycji | ilustracja boiska po prawej, chipy pod wyszukiwarką, eyebrow „Błąd 404" |
| Stopka | e-mail + języki | linia firmy (SPORTPREDICTOR, NIP) + copyright |
| Nawigacja | Ronda, Premium | Ronda, Kolekcje, ★ Premium |

## Decyzje

- **Ceny bez zmian:** nadal z `packages/site-kit/src/pricing.ts`, zgodne z
  `_contentStripeConfig.ts`. Nowe pola tekstowe (`monthlyEquivalent`, `periodMonthly`,
  `periodYearly`) tylko formatują, nie zmieniają kwot.
- **Domyślnie rocznie:** artboard pokazuje cykl roczny jako wybrany. Zmieniłem
  `defaultChecked` na `yearly`. Przełącznik nadal działa bez JS (radio + CSS `:has()`).
- **Logo siostrzanej biblioteki:** skopiowałem `logo-mark.svg` z `apps/auty/public` do
  `apps/rondo/public/logo-mark-throwinpedia.svg` i odwrotnie. Nowe pole
  `SiteConfig.siblingLogoMark` (opcjonalne) wskazuje plik. Bez nowej zależności i bez
  importu z drugiej aplikacji.
- **Ilustracja 404:** inline SVG w `NotFoundPage.tsx`, dwa warianty (rondo / aut),
  `role="img"` + `aria-label` z `notFound.illustrationLabel`. Dekoracyjna geometria, więc
  nie wymaga `board-svg` ani danych z bazy.
- **Chipy 404:** prowadzą do biblioteki, kolekcji/strefy, Premium i strony głównej.
  Wyszukiwarka nadal wysyła `?q=`, ten sam klucz co biblioteka (C4-2).
- **Stopka z firmą:** dane z `apps/web/src/pages/PublicPageShell.tsx`
  (`COMPANY_DETAILS`): SPORTPREDICTOR SP. Z O.O., NIP 8982272393. W `SiteNavCopy` jako
  `company` i `copyright`, więc każda strona ma je bez duplikowania w komponencie.
- **Nawigacja:** `SiteLink.star` rysuje ★ przed Premium, jak na artboardach. Pozycje
  „Kolekcje"/„Strefy" prowadzą do tras z `route-map.ts` (C4-4/C4-9 zrobi Codex).
- **Usunięte pola:** `suggestionsTitle`, `suggestionHome`, `suggestionPremium` — w
  projekcie zastąpiły je chipy, więc nie zostawiam martwego tekstu w trzech językach.

## Napotkane problemy

1. **Poziome przewijanie 511 px na 390 px.** Winne były `sr-only` w komórkach tabeli:
   `position: absolute` bez `relative` na wrapperze pozycjonował je względem strony, a nie
   kontenera z `overflow-x-auto`. Dodanie `relative` do wrappera naprawiło.
2. **Ceny zlepione („19 zł190 zł").** Obie wartości były w tym samym `<span>` bez
   `data-cycle` na cenie miesięcznej. Rozdzieliłem: miesięczna ma `data-cycle="monthly"`,
   roczna `data-cycle="yearly"`.
3. **`@tmc/board-svg` nie budował się** po przełączeniu na main — brak `node_modules` dla
   nowego pakietu Codexa. `pnpm install --frozen-lockfile` naprawił; to nie regresja z
   tego PR.
4. **Aplikacje biorą typy z `dist/`**, nie z `src/`. Po każdej zmianie w `site-kit`
   trzeba przebudować pakiet przed `typecheck` aplikacji.

## Evidence

- `pnpm --filter @tmc/site-kit test` → 5 plików, **56 testów** zielone.
- `pnpm test` → 13 zadań, wszystkie zielone.
- `pnpm build` → 10 zadań, wszystkie zielone; prerender:
  `rondopedia.com: 6 pages, 404 × 3`, `throwinpedia.com: 6 pages, 404 × 3`.
- `pnpm typecheck` i `pnpm lint` dla `@tmc/site-kit`, `@tmc/rondo`, `@tmc/auty` → czysto.
- Playwright 1440 i 390 px: `scrollWidth === clientWidth` na `/pl/premium/`,
  `/pl/404.html`, `/es/premium/`, `/es/404.html`, `/premium/`.
- Zrzuty porównawcze: cennik PL/ES/EN i 404 PL/ES zgodne z artboardami (hero, karty z
  logo, tabela, baner klubowy, FAQ dwukolumnowe, ilustracja boiska, stopka z firmą).
- Ceny w HTML: `190 zł` / `490 zł` (rocznie, domyślnie), `19 zł` / `49 zł` (miesięcznie),
  `49 €` / `119 €`, `$49` / `$119`.

## Status DoD

- [x] Układ zgodny z [Cennik], [Cennik-m], [T-Cennik], [R-404], [T-404]
- [x] Brak poziomego przewijania od 390 px
- [x] Teksty w `apps/*/src/site.ts` w PL, EN, ES
- [x] `title`, `description`, `canonical`, `hreflang`, OG; 404 z `noindex`
- [x] Dostępność: kontrast AA, focus widoczny, etykiety, klawiatura, `aria-label` ilustracji
- [x] `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build` zielone
- [x] Bez zmian w `netlify/functions` i `supabase`

## Dla następnej iteracji

- **C5-1 (logowanie):** CTA cennika nadal prowadzi do `/login`. Po wdrożeniu logowania
  podmienić na checkout z `next` powrotem na `/premium/`.
- **C4-4 / C4-9:** linki „Kolekcje" i „Strefy" w nagłówku prowadzą do tras, które Codex
  dopiero wypełni treścią. Do tego czasu zwracają 404 z poprawną stroną.
- **360 px:** sprawdzone 390 px (artboard). Warto dorzucić 360 px do testów responsywnych.
- **T-Aut / T-Aut-m:** zrzuty dodane w PR 45, ale karta autu to C4-10 (Codex) — nie ruszam.
