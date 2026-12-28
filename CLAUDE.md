# TMC Studio — zasady dla agentów

Czytaj przed każdą zmianą. Szczegóły procesu: `docs/AGENT_ORCHESTRATION.md`.
Wspólne zasady dla wszystkich agentów i integracji z Rondo i Autami: `AGENTS.md`
(wartości produktu §0, flow §4). Decyzje o edytorze: `docs/EDITOR_RULES.md`. Błędy do niepowtarzania:
`docs/agents/LESSONS.md`.

**Przed każdą pracą przeczytaj [`docs/HANDOFF.md`](docs/HANDOFF.md) i otwarte PR-y.** To jedyne miejsce z bieżącym
stanem; Krystian pracuje na zmianę na dwóch kontach Claude i w Codexie. Zasady przekazywania: jego §2.
Co jest na stronie, a co nie: [`docs/projekt/stan-projektu`](docs/projekt/stan-projektu/JAK-AKTUALIZOWAC.md) (jedna kartka A4).
W opisie PR podaj, co zrobione, żeby inny agent to widział; link do „Stanu projektu” dołączaj przy każdym PR.
Po każdym scaleniu i wyniku testu zaktualizuj tę stronę i pokaż Krystianowi link z krótkim podsumowaniem.
Na hasło **„przejmij koordynację”** przejmujesz prowadzenie projektu (rola: `docs/agents/COORDINATOR.md`).

## Cel: start sprzedaży

- Stałe fakty o produktach i usługach: `docs/agents/STATE.md`. Zaległości: `TASKS.md`. Etapy C0–C10:
  `docs/content-sites/TASKS.md`.
- Komunikacja z Krystianem po polsku i krótko; przy każdym zadaniu podaj, kto je robi.
- Lokalnie: Playwright 1.61 nie importuje lokalnych modułów specs na Node 22.15.0 — E2E uruchamiaj na Node 20
  albo nowszym 22.x. Projekt dev Supabase jest wstrzymany.
- Historia (wrzesień 2026, launch TMC Studio): checklista w dokumencie „TMC Studio — audyt i plan wdrożenia”
  https://claude.ai/code/artifact/42984cc2-d597-4fdf-b590-b30adf0549bf.

## Niezmienniki (łamanie = błąd P0)

1. **Zapis dokumentu** (`apps/web/src/store/slices/documentSlice.ts`):
   - elementy z canvasa zapisuj zawsze do `steps[currentStepIndex]` (helper `withCurrentStepElements`), nigdy do `steps[0]`;
   - każdy zapis do chmury idzie przez `enqueueCloudWrite`; stan (`cloudProjectId`, `document`) czytaj wewnątrz zadania w kolejce;
   - każda zmiana `cloudProjectId` idzie w parze z `persistCloudProjectId`;
   - „brudność” dokumentu oceniaj licznikiem `changeSeq`, nie `updatedAt`.
   - dokument przed zapisem do chmury przechodzi `validateBoardDocument` (`@tmc/core`); błąd = brak zapisu w chmurze
     + zdarzenie `save.invalid_document` w Sentry (kopia lokalna zostaje).
2. **Baza danych:** migracje tylko jako pliki w `supabase/migrations` + `supabase db push`. Nigdy ręcznie w dashboardzie ani przez MCP.
   Na produkcję migracje wgrywa workflow `Deploy DB migrations` (`.github/workflows/deploy-migrations.yml`) po merge do `main`
   (sekrety w środowisku GitHub `production`); ręcznie: Actions → Deploy DB migrations → Run workflow.
   Nowa funkcja `SECURITY DEFINER`: `SET search_path`, sprawdzenie `auth.uid()`, jawne `REVOKE ... FROM PUBLIC, anon`.
   Po migracji uruchom advisora Supabase (security).
   Testy RLS/funkcji: pgTAP w `supabase/tests/database`, lokalnie `pnpm db:start` (raz) i `pnpm test:db`
   (resetuje wyłącznie lokalną bazę); w CI job „DB Tests”.
3. **Produkcja Supabase** = `pgacjczecyfnwsaadyvj`. `pnpm supabase:link-dev` i `.env.local` wskazują projekt dev; produkcja tylko jawnie `pnpm supabase:link-prod`.
4. **i18n:** każdy nowy tekst w `packages/ui/src/locales/{en,pl,es}.ts`.
5. **Sekrety:** nigdy `service_role`, kluczy Stripe secret ani tokenów Postmark w kodzie frontendu.

## Definition of Done

- Fix błędu = test, który bez fixa nie przechodzi.
- Zielone: `pnpm test`, `pnpm test:functions`, `pnpm typecheck`, `pnpm build`, `pnpm lint`
  (`pnpm test:db` dla zmian w `supabase/migrations`)
  (E2E `pnpm e2e` dla zmian w edytorze, zapisie, auth, billingu).
- Praca na gałęzi, merge do `main` tylko przez PR z zielonym CI i review właściciela.
- Wersja + `CHANGELOG.md` przy wydaniu; odhaczony punkt w checkliście launchu.
