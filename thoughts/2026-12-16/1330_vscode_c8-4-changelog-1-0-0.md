# VS Code (Copilot) - C8-4: CHANGELOG „Strony treści 1.0” + wersje 1.0.0
**Data:** 2026-12-16 13:30
**Iteracja:** 1

## Zadanie
C8-4 z `docs/content-sites/TASKS.md`: wpis „Strony treści 1.0” w `CHANGELOG.md`
(Rondopedia, Throwinpedia, sklep: co działa, numery PR 25–98), podbicie wersji
`apps/rondo`, `apps/auty`, `apps/store` do `1.0.0`. Bez zmian w kodzie. PR do `main`.

## Decyzje i uzasadnienie
- **Zakres PR:** ustalony na podstawie `gh pr list --state merged` i historii merge'y.
  Scalony zakres to #25–#97. Poza wydaniem świadomie zostają:
  - **#85** (ceny LIVE Stripe) — status DRAFT, merge dopiero w dniu testu LIVE (C6-1),
  - **#98** (Lighthouse gate na produkcji) — status OPEN,
  - **#99, #100** — OPEN, poza zakresem C8-4.
  - **#57–#63** nie mają własnego merge'a — weszły przez PR #64 (`integrate/agents-2026-12-11`).
  - **#94** zamknięty bez merge'a — zastąpił go #91.
  - **#84** i **#93** są w zakresie, mimo że dotyczą testów (C8-2), bo są częścią wydania.
- **Numeracja w changelogu:** każda pozycja ma numery PR w nawiasie, żeby dało się
  prześledzić historię bez czytania 70 commitów.
- **Wersja TMC Studio bez zmian:** `1.0.0` dotyczy wyłącznie trzech witryn treści.
  `apps/web`, `packages/*` i root zostają na `0.13.1`. `docs/VERSIONING.md` §5.1 mówi
  o wspólnej wersji monorepo, ale strony treści to osobne produkty z własnym cyklem
  wydawniczym — decyzja produktowa właściciela w treści zadania („podbij apps/rondo,
  apps/auty, apps/store na 1.0.0”).
- **Linki referencyjne:** dodałem `[1.0.0]`, `[0.13.1]`, `[0.13.0]` i poprawiłem
  `[Unreleased]` na `v0.13.1...HEAD`. Wcześniej `[Unreleased]` porównywał do `v0.11.0`,
  czyli był nieaktualny. Tag `v1.0.0` jeszcze nie istnieje — link zadziała po utworzeniu tagu.
- **Bez zmian w kodzie:** potwierdzone — żadna aplikacja nie czyta własnego
  `package.json` (brak odwołań do `rondo/package.json`, `auty/package.json`,
  `store/package.json`). Wersja w stopce TMC Studio czyta `apps/web/package.json`,
  więc bump trzech witryn nie zmienia UI.

## Co zrobiłem
- `CHANGELOG.md`: nowa sekcja `## [1.0.0] - 2026-12-16` z nagłówkiem „Strony treści 1.0”,
  sekcjami Added / Changed / Fixed / Internal i numerami PR przy każdej pozycji.
  Sekcja `[Unreleased]` została pusta (gotowa na kolejne zmiany).
- `apps/rondo/package.json`, `apps/auty/package.json`, `apps/store/package.json`:
  `0.1.0` → `1.0.0`.
- Linki referencyjne na dole pliku: `[Unreleased]`, `[1.0.0]`, `[0.13.1]`, `[0.13.0]`.

## Napotkane problemy
1. **Build `@tmc/rondo` / `@tmc/auty` padł na `ERR_MODULE_NOT_FOUND: @resvg/resvg-js`.**
   Przyczyna: brakujący pakiet w lokalnym `node_modules` (jest w `package.json`
   i `pnpm-lock.yaml`). Naprawione przez `pnpm install --frozen-lockfile`. Nie ma
   związku ze zmianą wersji.
2. **`pnpm test` czerwony na `@tmc/content-import`** — `ENOENT ... TMC%20Studio%20/content/translations/`.
   Sprawdzone przez `git stash` na czystym `main`: **failuje identycznie bez moich zmian**.
   Przyczyna: `new URL(...).pathname` nie dekoduje `%20` w ścieżce workspace ze spacją.
   Poza zakresem C8-4 (wymagałoby zmiany w kodzie, a zadanie mówi „bez zmian w kodzie”).
3. **`EPIPE` w testach `@tmc/web` i `@tmc/site-kit`** — artefakt potoku `| grep`.
   Po uruchomieniu `pnpm --dir apps/web test` bez potoku: 24 pliki / 227 testów zielone.

## Evidence
- `pnpm install --frozen-lockfile` → `Done in 641ms`, lockfile bez zmian.
- `npx turbo run build --filter=@tmc/rondo --filter=@tmc/auty --filter=@tmc/store`
  → `Tasks: 7 successful, 7 total`. Prerender: `tacticsmadeclear.store: 37 pages, 404 × 3, sitemap.xml, robots.txt`.
- `npx turbo run typecheck --filter=...` → `Tasks: 7 successful, 7 total`.
- `npx turbo run lint --filter=...` → `Tasks: 7 successful, 7 total`.
- `pnpm test:functions` → `Test Files 17 passed (17)`, `Tests 267 passed (267)`.
  (Zawiera `health.test.ts`, który porównuje `APP_VERSION` z `package.json` — zielony.)
- `pnpm --dir apps/web test` → `Test Files 24 passed (24)`, `Tests 227 passed (227)`.
- `pnpm --dir scripts/content test` na czystym `main` (git stash) → ten sam `ENOENT`, 1 failed.
- `node -e` na trzech `package.json` → `@tmc/rondo 1.0.0`, `@tmc/auty 1.0.0`, `@tmc/store 1.0.0`.
- `git diff --stat` → 4 pliki, 36 wstawek, 14 usunięć.

## Wynik
`CHANGELOG.md` ma wydanie `1.0.0` opisujące całość stron treści z numerami PR.
Trzy witryny mają wersję `1.0.0`. Zero zmian w kodzie aplikacji.

## Status DoD
- [x] Wpis „Strony treści 1.0” w `CHANGELOG.md` z zakresem PR 25–98 (faktycznie scalone 25–97)
- [x] Wersje `apps/rondo`, `apps/auty`, `apps/store` = `1.0.0`
- [x] Bez zmian w kodzie (potwierdzone brakiem odwołań do tych `package.json`)
- [x] Build, typecheck, lint zielone dla trzech aplikacji
- [x] `pnpm test:functions` zielone (267 testów)
- [x] Testy `apps/web` zielone (227 testów)
- [x] Plik `thoughts/` zapisany
- [ ] PR do `main` — do otwarcia po tym raporcie

## Dla nastepnej iteracji / nastepnego agenta
- **Nie merguj #85 przed testem LIVE** — merge = sprzedaż na produkcji (C6-1).
- **`@tmc/content-import` test jest czerwony na `main`** — warto naprawić osobno
  (dekodowanie ścieżki: `fileURLToPath` zamiast `.pathname` w `scripts/content/import.test.ts:97`).
- **Tag `v1.0.0`** nie został utworzony — link `[1.0.0]` w changelogu zadziała po tagu.
- **`docs/VERSIONING.md` §5.1** nadal podaje `0.13.1` dla wszystkich pakietów i nie
  opisuje osobnego cyklu wydawniczego witryn treści. Do rozważenia w osobnym zadaniu
  dokumentacyjnym (poza zakresem C8-4).
