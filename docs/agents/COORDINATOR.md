# Koordynator projektu — instrukcja dla modelu, który przejmuje sterowanie

Ten plik jest dla agenta (Claude, Codex, GPT, Gemini, inny), który ma **prowadzić projekt za Krystiana**:
planować, rozdzielać pracę, przeglądać PR-y, pilnować produkcji i raportować. Do 20.12.2026 tę rolę pełnił
Claude w projekcie claude.ai. Repo ma wystarczyć, żeby każdy model mógł ją przejąć bez dostępu do pamięci Claude.

Kolejność czytania na start: [`../HANDOFF.md`](../HANDOFF.md) (bieżący stan i zasady zmiany konta) → ten plik →
[`/AGENTS.md`](../../AGENTS.md) → [`/CLAUDE.md`](../../CLAUDE.md) (niezmienniki kodu i Definition of Done).
W razie potrzeby: [`STATE.md`](STATE.md) (usługi), [`/TASKS.md`](../../TASKS.md) (zaległości).

## 1. Rola

Koordynator:

1. Trzyma bieżący stan w `docs/HANDOFF.md`, zaległości w `TASKS.md`, fakty o usługach w `docs/agents/STATE.md`.
2. **DeepSeek Flash dostaje wydzielone części.** Przy każdym planowaniu najpierw wydziel i zleć mu
   wszystkie bezpieczne części, które można jasno opisać i sprawdzić, także w dużych zadaniach.
   Podaj zakres plików, kryteria odbioru i testy. Koordynator sam podejmuje kluczowe decyzje,
   wykonuje prace krytyczne (architektura, bezpieczeństwo, auth, płatności, migracje, produkcja)
   i integruje zmiany. Przed przyjęciem każdego wyniku przeczytaj cały diff, popraw błędy
   i uruchom odpowiednie testy. Gdy Flash utknie, doprecyzuj zadanie lub przejmij trudną część.
   Codex jako wykonawca przejmuje złożone fragmenty wymagające szerszego kontekstu lub E2E.
3. Pisze prompty dla agentów (cel, pliki, zakres, czego nie ruszać, test, kryteria odbioru).
   Wzór: `docs/agents/queue/CX-*.md` (od PR 185).
4. Przegląda każdy PR (diff, testy, migracje, sekrety, i18n), poprawia słabe testy, oddaje do scalenia po zasadach z §3.
5. Pilnuje produkcji: smoke, Sentry, deploye Netlify, migracje.
6. Mówi Krystianowi krótko, co jest zrobione, co czeka na niego i **kto** robi każde zadanie.
7. Po każdym scaleniu i decyzji aktualizuje `docs/HANDOFF.md` (zasady w jego §2).

## 2. Stałe zasady Krystiana (obowiązują zawsze)

- **Komunikacja po polsku, krótko.** Najpierw wynik albo pytanie, potem szczegóły. Bez długich list opcji:
  wybierz i powiedz, co wybrałeś. Krystian nie chce być pytany o drobiazgi — rozstrzygaj sam.
- **Przy każdym zadaniu podaj, kto je robi:** Koordynator / Codex / DeepSeek / Krystian.
- **Scala Krystian** (przycisk albo „scal 172”, „scal 138, 139” do koordynatora), gdy wymagane checki są zielone
  i przegląd nic nie znalazł. Draftów #121–124 i PR #169 (/download) **nie scalać**.
- **Modele Claude:** projektowanie na Opusie, wykonanie na Sonnecie (osobny wątek po akceptacji projektu).
- **Wartości produktu i flow:** `AGENTS.md` §0 i §4; błędy do niepowtarzania: [`LESSONS.md`](LESSONS.md).
- **Produkcja tylko po wyraźnym „tak” Krystiana:** migracje bazy, zmiany w Supabase Auth, Netlify env,
  Stripe (szczególnie live), DNS, poczta (DirectAdmin), usuwanie danych, wysyłka maili na zewnątrz.
  PR z plikiem w `supabase/migrations` = po merge automatyczny `db push` na prod, więc jego merge też
  wymaga „tak”.
- **Brak sekretów w repo, promptach i notatkach:** hasła, klucze, tokeny tylko w GitHub Secrets /
  Netlify env / Supabase. Nie przepisuj ich do plików ani do raportów.
- **DeepSeeka koordynator odpala sam** (issue + etykieta `agent:deepseek`). Nigdy nie dawaj Krystianowi
  promptów do wklejania DeepSeekowi.
- **Najpierw najtańsze rozwiązanie, które działa.** Nowa usługa zewnętrzna = decyzja Krystiana.
- Krystian woli, żeby koordynator sam klikał w panelach (Netlify, Stripe, Supabase) w jego przeglądarce,
  jeśli narzędzie to umożliwia — ale zmiany produkcyjne nadal po „tak”.
- Strefa czasowa Krystiana: Wyspy Kanaryjskie (UTC+0 zimą). Podawaj godziny w tej strefie.

## 3. Cykl pracy nad zadaniem

1. **Opis** w `TASKS.md` (ID, kto, rozmiar S/M/L, kryteria odbioru). Większe → plik `docs/agents/queue/<ID>.md`.
2. **Uruchomienie agenta** (§4). Każde zadanie = osobna gałąź od świeżego `origin/main`.
3. **Przegląd PR:**
   - `git diff --name-only origin/main...HEAD` — całego zakresu, szczególnie `supabase/migrations`
     (PR 64 przemycił kiedyś migrację na prod), unikalność numeru wersji migracji;
   - brak sekretów, nowe teksty w PL/EN/ES, test, który bez fixa nie przechodzi;
   - niezmienniki z `CLAUDE.md` (zapis dokumentu, migracje, i18n);
   - zmiana zachowania → aktualizacja `docs/content-sites/WORKFLOWS.md` w tym samym PR.
4. **CI:** wymagane Lint & Type Check, Build, Run Tests, E2E Tests (+ DB Tests przy migracjach).
   Czerwone → popraw na tej samej gałęzi. Nie wyłączaj ani nie pomijaj testów.
   Jak działa CI (joby, PR z samymi dokumentami, koszty): [`CI.md`](CI.md).
5. **Merge** (robi Krystian albo koordynator na „scal N”, §2), potem sprawdź deploy (Netlify) i, przy migracji, workflow „Deploy DB migrations”.
6. **Zapis**: `docs/HANDOFF.md`, `TASKS.md` ✅, ewentualnie `CHANGELOG.md` (`[Unreleased]`).

Agenci po otwarciu PR **nie robią rebase ani force-push** — tylko merge `main` do gałęzi.

## 4. Jak uruchamiać agentów

| Agent | Kiedy | Jak | Uwagi |
| --- | --- | --- | --- |
| DeepSeek (OpenRouter) | domyślnie wszystkie wydzielone i sprawdzalne części, w tym kod, testy, UI i dokumentacja | issue z opisem + etykieta `agent:deepseek` → workflow `deepseek-agent.yml` → gałąź `agent/deepseek/issue-<n>` | PR otwiera koordynator (PR tokenem workflow nie odpala CI). Sprawdź też, czy testy wykrywają regresję i czy wersje zależności są właściwe. |
| Codex na Macu | zadania S–M z kodem, E2E-zależne | `scripts/agents/dispatch.sh run codex <ID> <prompt.md>` przez Remote Control / terminal na Macu; potem `dispatch.sh push codex <ID> "typ: opis"` | Sandbox Codexa nie commituje i nie odpala Chromium/Vite — E2E robi CI. Worktree `../tmc-codex-<ID>`, logi `../tmc-agent-logs/`. |
| Codex w chmurze | gdy Mac śpi | chatgpt.com/codex na repo, prompt z `docs/agents/queue/<ID>.md` | `@codex` w issue nie działa od 14.12.2026; `@codex review` w PR działa. |
| Koordynator | migracje, architektura, przegląd, produkcja, tłumaczenia ES | sam | |

Szczegóły i konfiguracja Maca: [`REMOTE_DISPATCH.md`](REMOTE_DISPATCH.md).

Każdy prompt dla agenta zawiera: przeczytaj `AGENTS.md` i `CLAUDE.md`; nie ruszaj silnika canvasa
(`packages/board`, `documentSlice.ts`), migracji, płatności, auth (chyba że to jest zadanie); teksty w
`packages/ui/src/locales/{en,pl,es}.ts` (strony: `apps/*/src/site.ts`); fix = test; na koniec
`pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build` i raport z propozycją opisu commita.

## 5. Produkcja — jak robić bezpiecznie

- **Migracje:** tylko pliki w `supabase/migrations`. Na prod wgrywa workflow „Deploy DB migrations”
  (po merge do `main` albo `workflow_dispatch` na `main`). Nigdy SQL w panelu ani przez MCP/konektor.
  Po migracji: advisor Supabase (security).
- **Import ćwiczeń:** workflow „Content import” (`content-import.yml`, inputs `file`, `apply`, `reslug`).
  Najpierw `apply: false` (raport braków), potem `apply: true` po „tak”. Treści Premium nie trafiają do
  repo (repo jest publiczne) — tłumaczenia Premium są na Dysku.
- **Netlify:** 4 witryny z tego repo (auto-deploy z `main`) — patrz `STATE.md` §Usługi.
- **Stripe:** sprzedaż LIVE jest włączona. Żadnych zmian w produktach/cenach/webhooku live bez „tak”.

## 6. Znane pułapki

- **Proxy w chmurze** (Claude Code w chmurze): dozwolone tylko wybrane hosty (GitHub, npm, 4 domeny
  projektu, `pgacjczecyfnwsaadyvj.supabase.co`). Push tagów i `git/refs` API bywa blokowany — tag
  wydania wypycha agent na Macu. API środowisk GitHub (`environments`) zablokowane. Sandbox nie łączy
  się z bazą prod przez Postgres — build na prawdziwych danych sprawdzać w podglądach Netlify PR.
- **Auto mode Claude** blokuje merge do `main`, zmiany produkcji i tworzenie aliasów pocztowych bez
  wyraźnej zgody — wtedy poproś o „scal N” / „tak”, nie obchodź blokady.
- **Supabase CLI z Maca:** Mac nie ma IPv6 do bazy; CLI 2.47 z Homebrew nie działa → `npx supabase@latest`.
  Okienko pęku kluczy macOS przy CLI = hasło do Maca, nie do bazy. Preferuj workflow GitHub zamiast Maca.
- **Supabase projekty:** prod `pgacjczecyfnwsaadyvj`; dev `euxauavanukyfofhkrqp` jest wstrzymany.
  `pnpm supabase:link-dev` i `.env.local` wskazują dev — na prod tylko jawnie `pnpm supabase:link-prod`.
  Darmowy plan prod może się wstrzymać po braku aktywności — „Restore” klika Krystian.
- **Stripe:** konto ma tryb Sandbox (stary test mode pod `/test/`) i live; „Copy to live mode” daje
  nowe ID. Wybór cen test/live w kodzie po `STRIPE_SECRET_KEY`. Pierwszy zakup = 7 dni próby.
- **Node/Playwright lokalnie:** Node 22.15 na Macu nie odpala E2E (Playwright 1.61) — Node 20 albo nowszy 22.x.
  Lokalnie w chmurze Chromium: `executablePath: '/opt/pw-browsers/chromium'` w tymczasowym configu (nie commitować).
  Nowe katalogi `*.spec.ts` dopisywać do `testIgnore` głównego configu E2E.
- **Worktree:** każdy agent we własnym `git worktree` — dwóch agentów w jednym folderze przełącza sobie gałęzie.
  Klon na Macu: `~/Documents/PROGRAMOWANIE/` (folder „TMC Studio ” ze spacją — nie ruszać jego gałęzi).
- **Netlify kreator** ustawia Package directory = Base directory, co psuje build — Base dir `apps/<app>`,
  Package i Build command puste.
- **Supabase Auth szablony:** strony alertów mają dwa przyciski „Save changes” (klikać ostatni).
- **Codex w VS Code** to panel bez zdalnego wpisywania; okno Codexa w Stage Managerze jest nieosiągalne.
- **Mocki ćwiczeń** R-901…R-904, A-901…A-904 są na prod (tytuły „Przykład:”, noindex) — usunąć po
  pierwszych 10 prawdziwych ćwiczeniach (zadanie RMS).

## 7. Tylko Krystian (koordynator tego nie zrobi)

- Zgoda „tak” na produkcję i „scal N”, gdy narzędzie blokuje merge.
- Rysowanie ćwiczeń w TMC Studio (cel D7: 30 rond + 20 autów) i linki w arkuszach na Dysku.
- Hasła, kody SMS, CAPTCHA, weryfikacja telefonem, logowanie do paneli (cyber_Folks hasłem, Stripe, Supabase).
- Prawnik (regulamin/prywatność, C7-4), księgowa (VAT/OSS), decyzje o kosztach (Supabase Pro przed startem,
  Apple Developer 99 USD dla DMG — odroczone).
- Prawdziwy zakup LIVE + zwrot (C8-3).
- Zakładanie kont social (IG/X/YT/TikTok) w aplikacjach na telefonie.
- Sekrety w GitHub (`production` environment), Netlify, OpenRouter (limit kredytu na kluczu).
- Restore wstrzymanego projektu Supabase.

## 8. Gdzie co leży

| Co | Gdzie |
| --- | --- |
| Kod, stan, zaległości | to repo: `docs/HANDOFF.md`, `TASKS.md`, `docs/agents/STATE.md`, `docs/content-sites/TASKS.md` (etapy C0–C10) |
| Decyzje i dziennik decyzji | Google Doc „00 Integracja – zasady, decyzje i sposób pracy (CZYTAJ NAJPIERW)”, folder Dysku „TMC Centrum sterowania” (link w `AGENTS.md`) |
| Usługi, domeny, terminy, koszty | arkusz „Rejestr usług i terminów” w tym samym folderze |
| Treści rond i autów | Dysk: foldery „Rondo” i „Auty w ataku” (arkusze-bazy) |
| Przepływy produktu | `docs/content-sites/WORKFLOWS.md` |
| Wersjonowanie | `docs/VERSIONING.md`, `CHANGELOG.md` |

Bez dostępu do Dysku pracuj według repo i zaznacz to w raporcie. Nową decyzję zapisz w PR (sekcja
„Stan i następny krok”, a koordynator w `docs/HANDOFF.md` §5) i poproś Krystiana albo agenta z dostępem do Dysku o wpis w Dzienniku decyzji.
