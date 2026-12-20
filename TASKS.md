# TASKS — bieżąca kolejka koordynatora

Krótka, aktualna lista „co teraz”. Pełny plan etapów C0–C10 z kryteriami: `docs/content-sites/TASKS.md`.
Stan projektu: `docs/agents/STATE.md`. Zasady koordynacji: `docs/agents/COORDINATOR.md`.

Kto: **K** = koordynator (model, który prowadzi projekt), **CX** = Codex, **DS** = DeepSeek (Actions),
**KR** = Krystian. Status: ✅ zrobione, 🔄 w toku / PR otwarty, ⏳ czeka na kogoś, ○ do zrobienia.
Aktualizuj przy każdym kamieniu (osobny mały PR `docs(agents): …`).

_Stan na 2026-12-20 12:00 (UTC+0)._

## Teraz — otwarte PR-y do przeglądu i scalenia

| PR | Zadanie | Kto | Status |
| --- | --- | --- | --- |
| #185 | C10: kolejka agentów + prompty `docs/agents/queue/CX-1..3.md` (docs) | K | 🔄 CI zielone → scalić |
| #188 | DS-6: „Guest” po PL/ES w oknie limitu gościa | DS → K | 🔄 CI zielone → przegląd, scalić |
| #189 | DS-7: `security.txt` bez prywatnego Gmaila (kontakt `privacy@tacticsmadeclear.store`) | DS → K | 🔄 CI zielone → przegląd, scalić |
| #190 | DS-8: `CHANGELOG.md` `[Unreleased]` od v1.0.0 | DS → K | 🔄 CI zielone → sprawdzić numery PR, scalić |
| #191 | CX-1: samouczek nie wraca po odświeżeniu ćwiczenia z importu | CX → K | 🔄 **1 check czerwony** → zbadać, poprawić na gałęzi |
| #192 | CX-2: podgląd ćwiczenia w TMC w kolorach drużyn z dokumentu | CX → K | 🔄 CI zielone → przegląd, scalić |
| #169 | /download | — | ⛔ nie scalać (DMG odroczone na po starcie) |
| #121–124 | szkice identyfikacji | — | ⛔ nie scalać (drafty referencyjne) |
| #115, #117, #120 | Dependabot major (pnpm/action-setup 6, @types/node 26, konva 10) | — | ⛔ po starcie (C9) |
| #118, #119 | Dependabot tailwind 4, @sentry/react 11 (CI czerwone) | K | ○ zamknąć z `@dependabot ignore this major version`, dopisać do C9 |

## Następne

| ID | Zadanie | Kto | Status |
| --- | --- | --- | --- |
| CX-3 | Smoke zalogowanego trenera na prod (TMC, Rondopedia, Throwinpedia); prompt `docs/agents/queue/CX-3.md` | CX | ○ po SMK |
| SMK | Sekrety `SMOKE_TEST_EMAIL` / `SMOKE_TEST_PASSWORD` w GitHub (konto testowe `social@tacticsmadeclear.store`, Free, już założone) → pierwszy zielony „Production smoke” | KR (wpisuje hasło) + K | ⏳ |
| RE-TEST | Ponowny test prod strona → TMC po PR #172 (podgląd autu, strzałki na telefonie, powrót do karty) | K | ○ |
| RMS | Usunąć mocki R-901…904 / A-901…904 po pierwszych 10 prawdziwych ćwiczeniach (`content/samples/README.md`) | K | ⏳ czeka na treść |
| C8-4 | Wydanie stron: wersje, CHANGELOG z DS-8, `docs/INDEX.md`, tag (tag wypycha agent na Macu) | K | ○ po DS-8 |
| PLAUS | tmcstudio.app ma kod Plausible bez konta — decyzja: Umami (1 witryna w planie Hobby zajęta) czy usunąć | KR decyduje, K wdraża | ⏳ |
| LEGAL@ | Alias `legal@tacticsmadeclear.store` nie istnieje (strony go podają) + przekierowanie `support@` na Gmail | KR „tak”, K w DirectAdmin | ⏳ |

## Blokuje start sprzedaży (P0)

| ID | Zadanie | Kto | Status |
| --- | --- | --- | --- |
| C3-4 / C8-1 | Narysować ćwiczenia w TMC Studio + linki w arkuszach (cel D7: 30 rond + 20 autów) | KR | ⏳ (w bazie prod 0 prawdziwych ćwiczeń) |
| IMPORT | Import ćwiczeń: „Content import” `apply: false` (raport braków) → `apply: true` po „tak”; tłumaczenia EN/ES (Premium tylko na Dysku) | K | ⏳ po C3-4 |
| C8-3 | Prawdziwy zakup LIVE 19 zł + zwrot (pierwszy zakup = 7 dni próby) | KR | ⏳ |
| C7-4 | Prawnik: regulamin, prywatność, kapitał zakładowy | KR | ⏳ |
| VAT | Księgowa: VAT/OSS | KR | ⏳ |
| SB-PRO | Supabase Pro przed startem (ochrona wyciekniętych haseł tylko na Pro) | KR | ⏳ |

## Po starcie

- C9-1…C9-5: duże skoki zależności (actions/*, tauri-action, @netlify/functions 7, react-hooks 7, TypeScript 7).
- DMG macOS: Apple Developer Program, podpis, notaryzacja, naprawa buildu, autoaktualizacja (PR #169 wtedy).
- Sekwencje marketingowe (`docs/content-sites/emails/SEQUENCES.md`) — po wyborze narzędzia i zgodzie prawnika.
