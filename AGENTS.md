# AGENTS.md — wspólne zasady dla wszystkich agentów

Ten plik czyta każdy agent pracujący w tym repo: Codex, Gemini, agenci w VS Code (Copilot, OpenRouter, Cline), Claude.
Język roboczy: polski. Właściciel: Krystian (`kryrub3120`).

## 0. Koordynator

**DeepSeek Flash jest domyślnym wykonawcą.** Przy każdym planowaniu najpierw wydziel i zleć mu
wszystkie bezpieczne części, które można jasno opisać i sprawdzić, także w dużych zadaniach.
Podaj zakres plików, kryteria odbioru i testy. Koordynator sam podejmuje kluczowe decyzje,
wykonuje prace krytyczne (architektura, bezpieczeństwo, auth, płatności, migracje, produkcja)
i integruje zmiany. Przed przyjęciem każdego wyniku przeczytaj cały diff, popraw błędy
i uruchom odpowiednie testy. Gdy Flash utknie, doprecyzuj zadanie lub przejmij trudną część.

Projekt prowadzi jeden agent-koordynator (do 20.12.2026 Claude; może go zastąpić Codex lub inny model).
Jeśli masz **koordynować** — planować, rozdzielać zadania, przeglądać i scalać PR-y — zacznij od
`docs/agents/COORDINATOR.md`, potem `docs/agents/STATE.md` (stan) i `TASKS.md` (bieżąca kolejka).
Prompt startowy: `docs/agents/HANDOFF_PROMPT.md`. Jeśli dostałeś jedno **zadanie wykonawcze**,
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
| Defensopedia (baza ćwiczeń obronnych, przed uruchomieniem) | `apps/defenso` | defensopedia.com |
| Tactics Made Clear (sklep, Pass, prawne) | `apps/store` | tacticsmadeclear.store |

Wspólne pakiety: `packages/core` (model diagramu), `packages/board` (canvas i podgląd diagramu),
`packages/ui` (komponenty, tokeny stylu, tłumaczenia), `packages/presets`.

Wszystkie aplikacje mają **jedno zaplecze**: ten sam projekt Supabase (prod `pgacjczecyfnwsaadyvj`),
jedno konto Netlify (osobna witryna na domenę), jeden Stripe, Postmark z domeny `tacticsmadeclear.store`,
Sentry, Plausible (tmcstudio.app) i Umami Cloud (strony i sklep, region EU, darmowy plan). Nie dodawaj nowych usług zewnętrznych bez decyzji zapisanej w centrali.

## 3. Podział pracy

| Agent | Zakres | Nie rusza bez osobnego zadania |
| --- | --- | --- |
| Koordynator (Claude albo model, który przejął rolę) | koordynacja, architektura, migracje Supabase, wspólne pakiety, przegląd i scalanie PR, tłumaczenia ES | — |
| Codex (Mac: `scripts/agents/dispatch.sh`, albo chatgpt.com/codex) | wdrażanie opisanych zadań, testy | architektura, migracje |
| DeepSeek (GitHub Actions, etykieta `agent:deepseek`) i inne tanie modele | wydzielone zmiany kodu, UI, teksty, dokumentacja, testy | baza, płatności, auth, `netlify/functions` |
| Gemini (wstrzymany od 2026-12-10, zadania przejął Claude) | tłumaczenia ES, treści | kod aplikacji |

## 4. Zasady pracy

- Każda zmiana na osobnej gałęzi i przez pull request do `main`. Scala koordynator po zielonym CI i przeglądzie
  (gdy narzędzie blokuje merge — po „scal N” Krystiana). PR z migracją i każda zmiana produkcji: tylko po „tak” Krystiana.
  Agent wykonawca nie scala swoich PR-ów i po otwarciu PR nie robi rebase ani force-push.
- Żadnych haseł, kluczy ani tokenów w repo, promptach i raportach.
- Commity w konwencji Conventional Commits (`commitlint.config.js`).
- Każdy nowy tekst w PL / EN / ES.
- Cudze materiały tylko linkujemy. Opisy piszemy własnymi słowami, diagramy rysujemy w TMC Studio.
- Najpierw najtańsze rozwiązanie, które działa.
- Nowa decyzja (architektura, usługa, domena, styl) = wpis w „Dzienniku decyzji” w centrali na Dysku
  albo prośba o wpis w opisie PR.
