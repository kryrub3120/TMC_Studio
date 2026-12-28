# AGENTS.md — wspólne zasady dla wszystkich agentów

Ten plik czyta każdy agent pracujący w tym repo: Codex, Gemini, agenci w VS Code (Copilot, OpenRouter, Cline), Claude.
Język roboczy: polski. Właściciel: Krystian (`kryrub3120`).

## Praca na zmianę (konta Claude, Codex) — przeczytaj najpierw

[`docs/HANDOFF.md`](docs/HANDOFF.md) to jedyne miejsce z bieżącym stanem: kto koordynuje, co w toku, kolejność
scalania, decyzje Krystiana. **Każdy agent czyta go i otwarte PR-y przed pracą** i trzyma się jego §2
(szkic PR od razu, częste wypychanie, „Stan i następny krok” w opisie PR).
Na hasło **„przejmij koordynację”** przejmujesz prowadzenie projektu.

## 0. Wartości produktu (obowiązują przy każdym projekcie i PR)

1. **Boisko jest najważniejsze.** Zawsze wyeksponowane; panel, pasek ani menu nie może go zasłaniać ani niepotrzebnie zmniejszać.
2. **30 sekund.** Trener rysuje dowolną taktykę w 30 sekund. Każdy dodatkowy klik i dialog trzeba uzasadnić.
3. **User friendly.** Intuicyjnie, bez „co to ma znaczyć?”. Nic nie dzieje się samo wbrew użytkownikowi (np. autofocus kamery).
   Sensowne wartości domyślne (np. data w konspekcie: dziś albo jutro).
4. **Keyboard friendly.** Częste akcje mają skrót widoczny dla użytkownika; skróty nie działają podczas pisania w polu.
5. **Tablet friendly.** Pole dotykowe co najmniej 44 × 44 px, nic nie jest dostępne tylko przez `hover`, iPad w pionie i poziomie.
6. **Cztery widoki razem:** komputer, telefon, iPad i tryb do druku (print friendly, klawisz `W`). Zmiana nie jest gotowa,
   dopóki żaden z nich się nie zepsuł.
7. **Każde wejście przemyślane:** mysz (lewy, prawy, kółko), gładzik i gesty Maca, dotyk, rysik, telefon.
   Tabela „działa dziś / cel”: `docs/EDITOR_RULES.md`.
8. **Bez regresji.** Przebudowa nie gubi istniejących funkcji (eksport, ćwiczenie, konspekt, skład).
9. **Uczciwie wobec użytkownika** (bez dark patterns): `docs/PRODUCT_PHILOSOPHY.md`.

Uzgodnione decyzje o edytorze: `docs/EDITOR_RULES.md`. Błędy, których nie powtarzamy: `docs/agents/LESSONS.md`
— przeczytaj przed zmianą, dopisz po każdym nowym błędzie.

## 0a. Koordynator

**DeepSeek Flash (OpenRouter) dostaje wydzielone części.** Przy każdym planowaniu najpierw wydziel i zleć mu
wszystkie bezpieczne części, które można jasno opisać i sprawdzić, także w dużych zadaniach.
Podaj zakres plików, kryteria odbioru i testy. Koordynator sam podejmuje kluczowe decyzje,
wykonuje prace krytyczne (architektura, bezpieczeństwo, auth, płatności, migracje, produkcja)
i integruje zmiany. Przed przyjęciem każdego wyniku przeczytaj cały diff, popraw błędy
i uruchom odpowiednie testy. Gdy Flash utknie, doprecyzuj zadanie lub przejmij trudną część.

Projekt prowadzi jeden agent-koordynator (do 20.12.2026 Claude; może go zastąpić Codex lub inny model).
Jeśli masz **koordynować** — planować, rozdzielać zadania, przeglądać PR-y — po `docs/HANDOFF.md`
przeczytaj `docs/agents/COORDINATOR.md` (rola i zasady). Teksty do wklejenia: `docs/agents/HANDOFF_PROMPT.md`. Jeśli dostałeś jedno **zadanie wykonawcze**,
trzymaj się jego opisu (`docs/agents/queue/<ID>.md` albo issue) i zasad poniżej.

## 1. Zanim zaczniesz

1. Przeczytaj **centralę decyzji** na Dysku Google:
   „00 Integracja – zasady, decyzje i sposób pracy (CZYTAJ NAJPIERW)”
   https://docs.google.com/document/d/1gaHDRf9rEnSSEyjXpCOLjD5l9p7ohv2zGOW0uiJlDrs/edit
   (folder „TMC Centrum sterowania”). Tam są cel, architektura, podział pracy i dziennik decyzji.
2. Przeczytaj `CLAUDE.md`: niezmienniki kodu (zapis dokumentu, migracje, sekrety, i18n) i Definition of Done
   obowiązują **każdego** agenta, nie tylko Claude.
3. Proces pracy agentów w repo: `docs/AGENT_ORCHESTRATION.md`, zdalne odpalanie Codexa i DeepSeeka: `docs/agents/REMOTE_DISPATCH.md`. Architektura: `docs/SYSTEM_ARCHITECTURE.md`.
   Styl UI: `docs/DESIGN_SYSTEM.md`.
4. Jak działa całość (konto, płatności, e-maile, „Otwórz w TMC Studio”, produkcja):
   `docs/content-sites/WORKFLOWS.md`. **PR, który zmienia opisane tam zachowanie, poprawia ten plik.**

Jeśli nie masz dostępu do Dysku, pracuj według tego pliku i `CLAUDE.md`, a w opisie PR zaznacz,
że centrali decyzji nie czytałeś.

## 2. Zakres repo

Monorepo pnpm + Turborepo rodziny Tactics Made Clear:

| Aplikacja | Ścieżka | Domena |
| --- | --- | --- |
| TMC Studio (tablica taktyczna) | `apps/web` | tmcstudio.app |
| Rondopedia (baza rond) | `apps/rondo` | rondopedia.com |
| Throwinpedia (baza autów) | `apps/auty` | throwinpedia.com |
| Defensopedia (baza ćwiczeń obronnych) | `apps/defenso` | defensopedia.com |
| Tactics Made Clear (sklep, Pass, prawne) | `apps/store` | tacticsmadeclear.store |

Wspólne pakiety: `packages/core` (model diagramu), `packages/board` (canvas i podgląd diagramu),
`packages/ui` (komponenty, tokeny stylu, tłumaczenia), `packages/presets`.

Wszystkie aplikacje mają **jedno zaplecze**: ten sam projekt Supabase (prod `pgacjczecyfnwsaadyvj`),
jedno konto Netlify (osobna witryna na domenę), jeden Stripe, Postmark z domeny `tacticsmadeclear.store`,
Sentry i Google Analytics 4 (wszystkie strony, tylko po zgodzie). Nie dodawaj nowych usług zewnętrznych bez decyzji zapisanej w centrali.

## 3. Podział pracy

| Agent | Zakres | Nie rusza bez osobnego zadania |
| --- | --- | --- |
| Koordynator (Claude albo model, który przejął rolę) | koordynacja, architektura, migracje Supabase, wspólne pakiety, przegląd PR, scalanie na „scal N”, tłumaczenia ES | — |
| Codex (Mac: `scripts/agents/dispatch.sh`, albo chatgpt.com/codex) | wdrażanie opisanych zadań, testy | architektura, migracje |
| DeepSeek (GitHub Actions, etykieta `agent:deepseek`) i inne tanie modele | wydzielone zmiany kodu, UI, teksty, dokumentacja, testy | baza, płatności, auth, `netlify/functions` |
| Gemini (wstrzymany od 2026-12-10, zadania przejął Claude) | tłumaczenia ES, treści | kod aplikacji |

## 3a. Chirurgiczne zmiany

Projekt jest duży i blisko startu.

1. Najpierw odtwórz błąd i nazwij przyczynę (plik, funkcja). Bez tego nie ma poprawki.
2. Popraw u źródła, możliwie mało linii. Bez przebudów i porządków przy okazji.
3. Zmiana wyglądu albo gestu: makieta i zgoda Krystiana przed kodem.
4. Poprawka ma test, który bez niej nie przechodzi. Wypisz, co jeszcze korzysta z tego kodu, i to sprawdź.
5. Czego nie dało się sprawdzić (Safari, prawdziwy iPad), napisz w PR.

## 4. Jak idzie zmiana (flow)

1. **Zadanie:** jeden cel, jeden wykonawca, jedna gałąź od świeżego `origin/main`, jeden PR. Zadanie spoza zakresu = osobne.
2. **Projekt przed kodem** (nowy albo przebudowany ekran): klikalna makieta na komputer, iPada, telefon i druk;
   warianty podpisane **Opcja A, B, C**; wykonanie dopiero po wyborze Krystiana.
3. **Modele Claude:** projektowanie (makiety, UX/UI, układ) na Opusie, wykonanie w kodzie na Sonnecie, w osobnym wątku.
4. **Równoległe prace:** przed startem sprawdź otwarte PR-y i wątki. Gdy dwa zadania ruszają te same pliki
   (np. `BoardPage.tsx`, dolny pasek), ustalcie kolejność scalania. Każdy agent we własnym worktree.
5. **Przed PR:** Definition of Done z `CLAUDE.md` i lista z `.github/pull_request_template.md`
   (cztery widoki, klawiatura, dotyk, zrzuty).
6. **PR do `main`:** opis co i dlaczego, czego nie sprawdzono, wpływ na dane. Wymagane checki CI: Lint & Type Check,
   Build, Run Tests, E2E Tests, DB Tests. Czerwone = popraw, nie wyłączaj testów.
   Jak działa CI (joby, PR z samymi dokumentami bez ciężkich jobów, E2E w 5 shardach, cache, koszty po zmianie
   na prywatne repo): [`docs/agents/CI.md`](docs/agents/CI.md).
7. **Merge:** Krystian (przycisk albo „scal N” dla koordynatora). Agent wykonawca nie scala swoich PR-ów
   i po otwarciu PR nie robi rebase ani force-push. PR z migracją i każda zmiana produkcji: tylko po „tak” Krystiana.
8. **Po merge:** sprawdź deploy, zaktualizuj `docs/HANDOFF.md` i `TASKS.md` (robi koordynator); przy wydaniu wersja i `CHANGELOG.md`
   (`docs/VERSIONING.md`).

Zasady stałe:

- Komunikacja z Krystianem po polsku i krótko; przy każdym zadaniu napisz, kto je robi.
- Żadnych haseł, kluczy ani tokenów w repo, promptach i raportach.
- Commity w konwencji Conventional Commits (`commitlint.config.js`).
- Każdy nowy tekst w PL / EN / ES.
- Cudze materiały tylko linkujemy. Opisy piszemy własnymi słowami, diagramy rysujemy w TMC Studio.
- Najpierw najtańsze rozwiązanie, które działa.
- Nowa decyzja (architektura, usługa, domena, styl) = wpis w „Dzienniku decyzji” w centrali na Dysku
  albo prośba o wpis w opisie PR.
