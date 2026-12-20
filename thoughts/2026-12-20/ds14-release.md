# DS-14 — kontrola spójności wydania C8-4

**Data:** 2026-12-20  
**Zakres:** tylko analiza (bez zmian w kodzie, migracjach, płatnościach i auth).  
**Punkt odniesienia:** `main` / `agent/deepseek/issue-211` = `c9e4902` (po PR #206).

## 1. Bieżące wersje

| Plik | Pakiet | Wersja |
| --- | --- | --- |
| `apps/rondo/package.json` | `@tmc/rondo` | `1.0.0` |
| `apps/auty/package.json` | `@tmc/auty` | `1.0.0` |
| `apps/store/package.json` | `@tmc/store` | `1.0.0` |
| `apps/web/package.json` | `@tmc/web` | `0.13.1` |
| `package.json` | `tmc-studio` | `0.13.1` |
| `packages/core/package.json`, `packages/ui/package.json`, `packages/board/package.json`, `packages/presets/package.json` | pakiety Studio | `0.13.1` |
| `packages/board-svg/package.json`, `packages/site-kit/package.json`, `packages/content/package.json` | pakiety prywatne | `0.1.0` |

Wersje witryn zgadzają się z tabelą w `docs/VERSIONING.md` §5.1 oraz z wpisem `CHANGELOG.md` `## [1.0.0] - 2026-12-16` („Strony treści 1.0”).

- W `CHANGELOG.md` istnieje sekcja `[Unreleased]` z PR-ami po `v1.0.0`, ale wersje trzech witryn nadal wynoszą `1.0.0` (brak podbicia po wydaniu).
- W `[Unreleased]` brakuje PR-ów scalonych po DS-8: **#197, #201, #202, #203, #206** (są w `git log v1.0.0..HEAD`).
- Tagi w repo: `v0.7.0`, `v0.13.1`, `v1.0.0`. Brak tagów `rondo-v1.0.0`, `auty-v1.0.0`, `store-v1.0.0` opisanych w `docs/VERSIONING.md` §5.3.
- Brak plików `apps/*/CHANGELOG.md`; historia wydań trzech witryn jest w jednym głównym `CHANGELOG.md`.

## 2. Zasady wersjonowania stron

W `docs/VERSIONING.md`:

- **§5.1:** strony treści mają niezależny SemVer `X.Y.Z` od TMC Studio; pakiety wspólne `@tmc/site-kit` i `@tmc/content` (`0.1.0`, private) nie są podbijane — zmiana w nich idzie przez wersję i `CHANGELOG` witryny, która ją wydaje.
- **§5.3:** dla każdej witryny podbija się `package.json` (`pnpm version [major|minor|patch]`), aktualizuje „site's CHANGELOG.md” i tworzy tag `[site]-vX.Y.Z` (np. `rondo-v1.0.1`, `auty-v1.1.0`, `store-v2.0.0`).
- **§7:** tagi `v*` są głównym mechanizmem wydania TMC Studio; w repo tylko `.github/workflows/desktop-release.yml` ma trigger `tags: ['v*']` — nie ma automatyzacji na tagi `[site]-v*`.

**Wnioski dla C8-4:** przed wydaniem trzeba ustalić jedną z dwóch ścieżek: (a) dodać `apps/rondo|auty|store/CHANGELOG.md` i tagi `[site]-vX.Y.Z`, zgodnie z `VERSIONING.md`, albo (b) poprawić `VERSIONING.md`, żeby opisywał faktyczny stan (jeden `CHANGELOG.md` i tag `v1.0.0`). Dodatkowo podbić wersje `apps/*/package.json` (np. `1.0.1` albo `1.1.0` zależnie od zakresu) albo świadomie zostać na `1.0.0` z `[Unreleased]`.

## 3. Braki w `docs/INDEX.md`

Sprawdzone: wszystkie linki Markdown i ścieżki w backtickach obecne w `docs/INDEX.md` istnieją (brak martwych odnośników). Brakuje natomiast wpisów dla istniejących plików:

- `docs/content-sites/C8-2-QA.md`
- `docs/content-sites/README-auth.md`
- `docs/content-sites/emails/SEQUENCES.md`
- `docs/content-sites/schema-draft.sql`
- `docs/agents/queue/CX-1.md`, `docs/agents/queue/CX-2.md`, `docs/agents/queue/CX-3.md`
- `docs/contracts/player-vision-orientation.md`
- `docs/releases/0.2.2-vision-orientation-arrows.md`
- `docs/IDENTITY_A0.md`, `docs/IDENTITY_ROLLOUT.md`
- `docs/identity/A1-baseline.md`, `docs/identity/S1-studio.md` oraz katalogi zrzutów `docs/identity/{baseline,r1,s1,s2,t1}/`
- `docs/HELP_SYSTEM_OVERHAUL_PLAN.md`
- `docs/TEAM_SCENARIO.md`
- `docs/AUDYT_PRZED_TESTAMI_2026-08-06.md`

Nieaktualne opisy w `docs/INDEX.md`:

- opis `CONTENT_SITES.md`: „Dwie witryny treści” — są trzy (Rondopedia, Throwinpedia, sklep).
- opis `content-sites/TASKS.md`: „Kolejność zadań C0–C8” — obecnie C0–C10.

**Wnioski dla C8-4:** dopisać do `INDEX.md` aktywne dokumenty (C8-2-QA, README-auth, SEQUENCES, contracts, agents/queue, identity, TEAM_SCENARIO), a historyczne audyty/plany (np. `AUDYT_PRZED_TESTAMI_2026-08-06.md`, `HELP_SYSTEM_OVERHAUL_PLAN.md`, `releases/0.2.2-...`) przenieść do `docs/archive/` albo opisać jako archiwum; poprawić dwa nieaktualne opisy. Checklista launchu dla stron jest w `docs/content-sites/WORKFLOWS.md` §„Uruchomienie sprzedaży LIVE (checklista)” i należy ją odhaczyć w C8-4.

## 4. Weryfikacja

- `pnpm --filter @tmc/rondo --filter @tmc/auty --filter @tmc/store typecheck` → zielone (wszystkie 3).
- `pnpm --filter @tmc/rondo --filter @tmc/auty --filter @tmc/store lint` → zielone (wszystkie 3).
- `pnpm --filter @tmc/rondo test` → 3 pliki / 23 testy zielone.
- `pnpm --filter @tmc/auty test` → 2 pliki / 19 testów zielonych.
- Testy `@tmc/store` (`ebook-build.test.ts`, `legal-build.test.ts`, `studio-links-build.test.ts`) wymagają zbudowanego `apps/store/dist`; bez buildu kończą się `ENOENT` na `dist/...` (brak zmian w kodzie).
- Po zbudowaniu zależności `@tmc/site-kit` (`pnpm --filter @tmc/site-kit... build`) typy i lint przechodzą; w drzewie roboczym nie było zmian poza tym raportem.
