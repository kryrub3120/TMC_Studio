# CI — jak działają testy na GitHubie

Plik: `.github/workflows/ci.yml`. Uruchamia się przy każdym `pull_request` do `main`/`develop` oraz przy każdym
`push` na `main`/`develop`. Wymagane checki w ochronie gałęzi `main`: **Lint & Type Check**, **Build**,
**Run Tests**, **E2E Tests**, **DB Tests**.

## Co robi który job

| Job (nazwa checka) | Co robi | Czas (28.12.2026) |
|---|---|---|
| `Changes` | pobiera listę plików PR-a z API GitHuba; dla pushy zawsze `code=true` | ~5 s |
| `Lint & Type Check` | `pnpm lint`, `pnpm typecheck`, `pnpm audit --prod` | ~1,1 min |
| `Build` | `pnpm build`, skan sekretów w bundlu, artefakt | ~1,2–1,5 min |
| `Run Tests` | `pnpm test`, `pnpm test:functions` | ~1,1–1,4 min |
| `DB Tests` | lokalny Supabase + testy pgTAP | ~1 min |
| `E2E app (1..5/5)` | 5 shardów testów E2E aplikacji, po 2 workery na shard | 2,5–3,9 min |
| `E2E sites` | site-kit, content-mobile, Google sign-in, content checkout | ~2,0–2,6 min |
| `E2E sites a11y` | dostępność treści + lokalne podróże po stronach | ~2,3–3,0 min |
| `E2E Tests` | agregat: przechodzi tylko, gdy wszystkie części E2E przeszły | ~5 s |

Cały przebieg PR-a: **~4–5 min** do zielonych wymaganych checków (28.12.2026; wcześniej 8,7 min)
i **~24–27 minut jobów** (wcześniej 35 min). `build` i `test` nie czekają na lint — idą równolegle.

## PR z samymi dokumentami (ścieżka „docs-only”)

Job `Changes` pobiera listę zmienionych plików PR-a. Jeśli **każdy** plik pasuje do:
`docs/**`, `tasks/**`, `thoughts/**`, `.github/skills/**`, `.github/ISSUE_TEMPLATE/**` albo ma rozszerzenie `.md`,
to ustawia `code=false` i ciężkie joby są pomijane (GitHub raportuje pominięte wymagane checki jako zaliczone).
`E2E Tests` wypisuje wtedy „Docs-only change: E2E skipped” i przechodzi. Cały PR trwa kilkanaście sekund.

Każdy inny plik (kod, workflow `.github/workflows/*.yml`, skrypty, migracje, `package.json`, configi) = pełne CI.
Push na `main`/`develop` zawsze uruchamia pełne CI. Jeśli `Changes` nie może pobrać listy plików, ustawia `code=true`
i leci pełne CI (bezpieczny fallback).

Czego nie robić: **nie dodawaj `paths-ignore` ani `paths` w `on:`**. Gdy workflow nie wystartuje z powodu filtra
ścieżek, wymagane checki zostają „pending” i blokują merge. Od tego jest job `Changes`.

## Cache i instalacja

- **Przeglądarka Playwright** jest cache’owana w `~/.cache/ms-playwright` (klucz: `pnpm-lock.yaml`).
  Instalacja to `npx playwright install chromium` **bez `--with-deps`** — biblioteki systemowe są w obrazie Ubuntu
  na GitHubie. `--with-deps` uruchamiało `apt-get` i raz na jakiś czas jeden shard czekał 2+ minuty
  (usunięte 28.12.2026, PR #449). Z cache instalacja trwa 1–3 s.
- **pnpm** ma cache z `setup-node` (`cache: 'pnpm'`) — `pnpm install` trwa 2–3 s.
- E2E app buduje tylko `@tmc/web` i jego zależności: `pnpm turbo run build --filter=@tmc/web...` (~32 s).
  Pełny `pnpm build` jest w jobie `Build` i w `e2e-sites` (content-mobile czyta `dist` rondo/auty/store z dysku).
- `e2e-app` nie buduje drugi raz w Playwright: `E2E_SKIP_BUILD=1` sprawia, że `webServer` w `e2e/playwright.config.ts`
  tylko uruchamia `vite preview`.

## E2E lokalnie

- `pnpm e2e` — cała aplikacja, 1 worker, buduje pakiety samodzielnie (`pnpm build && preview`).
- `pnpm e2e --shard=2/5` — jeden shard tak jak w CI (w CI każdy shard ma 2 workery: `workers: process.env.CI ? 2 : 1`).
  W pliku testy nadal idą po kolei (`fullyParallel: false`).
- `E2E_SKIP_BUILD=1 pnpm e2e` — gdy pakiety są już zbudowane: tylko `vite preview` na porcie 3000, bez drugiego builda.
- `retries: 2` działa tylko na CI. Znane flaky: `e2e/touch-ink.spec.ts` („rotation”), czasem `touch-handles`.
  Gdy check padnie, obejrzyj log joba i raport Playwright (artefakt `playwright-report-<N>` / `playwright-report-sites*`).

## Gdy repozytorium przejdzie na prywatne (koszty)

- Publiczne repo = standardowe runnery GitHub-hosted są darmowe (rabat w rozliczeniu). Prywatne = minuty płatne
  z wliczonego pakietu: GitHub Free ma 12 $/mies. (~2 000 min Linux 2-core po 0,006 $/min), GitHub Pro
  (ok. 4 $/mies.) ma 18 $/mies. i daje ochronę gałęzi (wymagane checki) na prywatnym repo.
- Przy tempie z 28.12.2026 jeden przebieg PR-a to ~24–26 min jobów (~0,15 $). Po zmianie na prywatne repo:
  1. GitHub → Billing → Budgets and alerts: alert np. przy 10 $/mies. (bez metody płatności GitHub blokuje użycie
     po wyczerpaniu wliczonych minut),
  2. zmniejsz macierz `e2e-app` z 5 shardów do 3–4 (mniej narzutu na joby) i/lub wyłącz `push` w CI
     (zostaw tylko `pull_request`),
  3. PR-y docs-only już teraz nie zużywają minut.
- Uptime i alerty rób poza GitHub Actions (np. Sentry/UptimeRobot) — cron co 15 min w Actions zjada ~1 400 min/mies.

## Historia zmian

- **28.12.2026, PR #448:** `build` i `test` równolegle z lintem, job `Changes` (docs-only), 2 workery na shard,
  koniec podwójnego builda w E2E, cache przeglądarki.
- **28.12.2026, PR #449:** 5 shardów zamiast 4, build tylko `@tmc/web...`, instalacja przeglądarki bez `--with-deps`,
  `e2e-sites` rozdzielone na `e2e-sites` i `e2e-sites-a11y`.
- Efekt: czas do zielonych checków 8,7 → **4–5 min**, minuty jobów 35 → **24–27**, ~515 testów E2E bez retry.
