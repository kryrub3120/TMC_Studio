# Zadanie CX-3 (Codex, 20.12.2026)

Każde zadanie = osobny worktree, gałąź `agent/codex/<ID>`, PR do `main`. Nie scalać bez „scal N” Krystiana.
Wspólne zasady: przeczytaj AGENTS.md i CLAUDE.md. Nie ruszaj silnika canvasa (packages/board, store zapisu
`documentSlice.ts`), migracji, płatności, auth. Każdy nowy tekst w `packages/ui/src/locales/{en,pl,es}.ts`.
Fix błędu = test, który bez fixa nie przechodzi. Na koniec: `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`
i raport (co zrobione, wyniki, propozycja opisu commita).



**Stan:** job „Production smoke” (`.github/workflows/production-smoke.yml`, `e2e/production-smoke.spec.ts`)
pada, bo nie ma sekretów `SMOKE_TEST_EMAIL` / `SMOKE_TEST_PASSWORD`. Konto testowe zakłada Claude (20.12).
Zalogowanego flow stron i TMC nikt dotąd nie sprawdził automatycznie.

**Zrób (bez zmian w kodzie aplikacji):**
- Przejrzyj `e2e/production-smoke.spec.ts`; dopisz w osobnym pliku `e2e/production-signed-in.spec.ts`
  (albo w `e2e/production-sites/`, jeśli tam pasuje) testy na koncie testowym:
  1. TMC Studio: logowanie e-mailem i hasłem, lista projektów, utworzenie projektu „Smoke …”, zapis do chmury,
     odświeżenie, projekt jest, usunięcie projektu (sprzątanie zawsze w `afterAll`).
  2. Rondopedia: sesja z tym samym kontem (strony mają tylko link e-mail i Google — zaloguj przez Supabase
     REST `auth/v1/token?grant_type=password` z kluczem anon/publishable ze zmiennych strony i wstrzyknij sesję
     tak, jak robi to klient Supabase na stronie; sprawdź w `packages/site-kit` nazwę klucza w storage),
     serduszko na darmowym przykładzie R-901 → widoczne w „Moje konto / Zapisane” → usunięcie z zapisanych.
  3. Throwinpedia: Moje konto otwiera się zalogowane, plan na mecz pokazuje licznik bez błędów.
- Testy tylko na obiektach testowego konta, nic Premium, nic płatnego.
- Jeśli sekretów brak, testy mają się pomijać (`test.skip`) z jasnym komunikatem, a nie padać.
- Dopisz uruchamianie nowego pliku do joba „Production smoke”.

**Kryterium:** lokalnie z sekretami w `.env` przechodzi 3/3; bez sekretów 3 skipped. Opis w `docs/ERROR_MONITORING.md`
albo `docs/content-sites/WORKFLOWS.md` (sekcja smoke).

