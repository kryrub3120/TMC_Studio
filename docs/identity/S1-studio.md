# S1 — Zryw na publicznych stronach TMC Studio

Gałąź `agent/codex/S1-studio` (PR #137), baza `7d43407`. Kod: Codex przez `scripts/agents/dispatch.sh`; commit, zrzuty, pomiary i poprawka CLS: Claude (2026-12-19).

## Zakres

Landing, cennik, GrowthPage, privacy, terms, cookies, refunds, legal, accessibility, changelog i report-bug w PL/EN/ES. Cennik i GrowthPage mają osobne korzenie. Wszystkie cztery korzenie mają klasę `tmc-public`. Import CSS tylko w LandingPage i PublicPageShell. Anton 400 z Fontsource 5.3.1 obowiązuje na ekranie dla `tmc-display`. Treść, Inter i adresy CTA pozostały bez zmian, w tym parametry szablonów GrowthPage.

A2 jest na origin/main (historia brand/zryw obejmuje c0c9fa6). Nagłówek i stopka używają ciemnego wariantu znaku A2 i napisu A3 z nazwą dostępną na linku. Jasne warianty dołączono obok ciemnych. Faviconę i kod edytora pozostawiono bez zmian.

## Porównanie z A1

| Trasa | PL przed 1440 | PL przed 390 | Po |
| --- | --- | --- | --- |
| /pl/ | [PNG](baseline/studio-start-pl-1440.png) | [PNG](baseline/studio-start-pl-390.png) | brak |
| /pl/pricing | [PNG](baseline/studio-pricing-pl-1440.png) | [PNG](baseline/studio-pricing-pl-390.png) | brak |
| /board | [PNG](baseline/studio-board-pl-1440.png) | [PNG](baseline/studio-board-pl-390.png) | brak |

| Trasa | LCP A1 (ms) | CLS A1 | Fonty A1 (B) | JS A1 (B) | S1 |
| --- | ---: | ---: | ---: | ---: | --- |
| / | 340 | 0,003204 | 133 131 | 294 437 | brak pomiaru |
| /board | 384 | 0,000094 | 48 296 | 523 047 | brak pomiaru |

Chrome i Chromium zakończyły pracę przy starcie w sandboxie. Do powtórzenia [procedura A1](A1-baseline.md) na Vite preview, pięć zimnych wejść EN 1440 × 900 na trasę, mediana, PNG PL do `docs/identity/s1/`. Do potwierdzenia CLS / ≤ 0,05, identyczny obraz /board i transfer fontów 48 296 B. Brak oceny 360 px PL/ES i pełnej matrycy urządzeń, zgody, klawiatury, edycji, zapisu i eksportu z §5.

## Zrzuty i pomiary po S1 (Claude, 2026-12-19)

Build `pnpm turbo run build --filter=@tmc/web...`, `vite preview`, Chromium z Playwright, PL, bez zgody na cookies (baner widoczny).
PNG w `docs/identity/s1/`: `studio-{start,pricing,privacy,board}-pl-{1440,390}.png`.

| Trasa | CLS main | CLS S1 (Codex) | CLS S1 po poprawce | Pliki Antona |
| --- | ---: | ---: | ---: | ---: |
| /pl/ 1440 | 0 | 0,0104 | 0,0027 | 2 (latin, latin-ext) |
| /pl/ 390 | 0 | 0,0926 | 0,0018 | 2 |
| /pl/pricing 1440 / 390 | 0 / 0 | 0,0003 / 0 | ≤ 0,0003 | 2 |
| /board 1440 / 390 | 0,1007 / 0,2063 | bez zmian | bez zmian | 0 |

Przyczyna CLS 0,09 na telefonie: nagłówek w foncie zastępczym (Impact nie istnieje na Linux/Android) zawijał się w 3 wiersze, po załadowaniu Antona w 2. Poprawka: `@font-face 'Anton Fallback'` = lokalny Arial/Helvetica/Roboto z `size-adjust: 71%` (zmierzony stosunek szerokości Anton/Arial dla nagłówków PL/EN/ES 0,69–0,73), więc zawijanie jest takie samo przed i po foncie. `/board` nie pobiera Antona; CLS `/board` jest taki sam jak na main (nie zależy od S1).

Poza zakresem S1 (błąd z main): w tabeli cennika komórka „Darmowy / Projekty” pokazuje klucz `pricingPage.matrix.threePerType` — klucz istnieje w innej sekcji locales.

## Testy i kontrola A0 §6

| Polecenie | Wynik |
| --- | --- |
| `pnpm test` | 15/15 zadań |
| `pnpm test:functions` | 271/271 |
| `pnpm typecheck` | 19/19 zadań |
| `pnpm lint` | 15/15 zadań, 0 błędów, 116 ostrzeżeń |
| `pnpm build` | 11/11 zadań, bez danych Supabase |
| `pnpm check:bundle-secrets` | 0 sekretów |
| `pnpm e2e --list` | 108 testów, w tym 5 nowych i 5 niezmienionych A1 |
| `pnpm e2e` | blokada Vite przed testami, listen EPERM 127.0.0.1:3000 |
| `pnpm exec playwright test -c e2e/site-kit.config.ts`, `pnpm e2e:site-checkout`, `pnpm e2e:sites`, `pnpm check:lighthouse --threshold=95` | blokada nasłuchiwania lokalnego |
| `pnpm exec playwright test -c e2e/content-mobile`, `pnpm e2e:site-a11y` | blokada startu Chromium |

Kontrola statyczna 66/66 plików index.html w apps/web/dist wykazała klasy publiczne, dwa napisy SVG i link do /board w nagłówku. W dist nie znaleziono `?brand`, `scripts/design`, `design-latin`, portów 4650–4653 ani slugów testowych dziadek-4v2 i classic-4v2. Brak zmian w sklepie, porównanie jego PNG pozostaje otwarte.

`git diff --name-only origin/main...HEAD` zwróciło pusty wynik (HEAD równy bazie). Po commicie powtórzyć. Kontrola `git status --short -uall` nie wykazała plików P0. Zakres roboczy obejmuje poniższe ścieżki.

```text
apps/web/package.json
apps/web/public/brand/mark-on-dark.svg
apps/web/public/brand/mark-on-light.svg
apps/web/public/brand/tmc-studio-on-dark.svg
apps/web/public/brand/tmc-studio-on-light.svg
apps/web/src/pages/GrowthPage.tsx
apps/web/src/pages/LandingPage.tsx
apps/web/src/pages/PricingPage.tsx
apps/web/src/pages/PublicPageShell.tsx
apps/web/src/pages/public-identity.css
docs/identity/S1-studio.md
e2e/public-identity.spec.ts
pnpm-lock.yaml
```

## Opis PR

**feat(web): S1 — tożsamość Zryw na publicznych stronach TMC Studio**

Publiczne strony Studio w PL, EN i ES korzystają ze znaku Zryw, nazwy SVG i lokalnego Antona. Style są ograniczone do publicznych korzeni i ekranu. CTA zachowują dotychczasowe adresy. Edytor, favicona, teksty i integracje pozostają bez zmian.

Testy jednostkowe, funkcje, typecheck, lint, build i skan sekretów przeszły. Dodano testy izolacji Antona oraz nagłówków PL/ES przy 360 px. Lokalny sandbox zablokował E2E i pomiary. [Raport S1](docs/identity/S1-studio.md) zawiera wyniki i punkty otwarte. Przed scaleniem wymagane są zielone testy przeglądarkowe, porównania PNG, metryki, SHA zmian, link Preview i ID ostatniego dobrego deployu Studio w Netlify. Cofnięcie przez przywrócenie tego deployu i revert commitu S1 przez PR.
