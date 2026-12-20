# TASKS — bieżąca kolejka koordynatora

Krótka, aktualna lista „co teraz”. Pełny plan etapów C0–C10 z kryteriami: `docs/content-sites/TASKS.md`.
Stan projektu: `docs/agents/STATE.md`. Zasady koordynacji: `docs/agents/COORDINATOR.md`.

Kto: **K** = koordynator (model, który prowadzi projekt), **CX** = Codex, **DS** = DeepSeek (Actions),
**KR** = Krystian. Status: ✅ zrobione, 🔄 w toku / PR otwarty, ⏳ czeka na kogoś, ○ do zrobienia.
Aktualizuj przy każdym kamieniu (osobny mały PR `docs(agents): …`).

_Stan na 2026-12-20 13:53 (UTC+0)._

Na main są #185, #188, #189, #191, #192 i #193. Po #169 poprawka #194 przywróciła przekierowanie /download na tablicę.

## Teraz — otwarte PR-y do przeglądu i scalenia

| PR | Zadanie | Kto | Status |
| --- | --- | --- | --- |
| #206 | CX-3 zalogowany trener na trzech domenach | CX | 🔄 [3/3 na produkcji](https://github.com/kryrub3120/TMC_Studio/actions/runs/50633670670/job/156237956116), czeka na merge |
| #207 | DS-11 i DS-12 linki do Studio i licznik planów | DS → CX | 🔄 po poprawkach 233/233 testów site-kit |
| #201 | AV-3 odstępy w nagłówkach Anton (#195) | DS → CX | 🔄 sprawdzone reguły CSS, Vitest 2/2 |
| #202 | SMK test menu projektów przy 1280×720 | CX | 🔄 odtwarza błąd przed #187, przechodzi po poprawce |
| #203 | DS-9 i DS-10 linki FAQ i plany (#199, #200) | DS → CX | 🔄 230/230 testów site-kit, bez zmian routera |
| #197 | AV-10 baner cookies na telefonie | DS → K | 🔄 poprawione odstępy i szerokości, test 390×844 przeszedł |
| #190 | DS-8: `CHANGELOG.md` `[Unreleased]` od v1.0.0 | DS → K | 🔄 CI zielone, numery PR potwierdzone w historii |
| #121–124 | szkice identyfikacji | — | ⛔ nie scalać (drafty referencyjne) |
| #115, #117, #120 | Dependabot major (pnpm/action-setup 6, @types/node 26, konva 10) | — | ⛔ po starcie (C9) |
| #118, #119 | Dependabot tailwind 4, @sentry/react 11 (CI czerwone) | K | ○ zamknąć z `@dependabot ignore this major version`, dopisać do C9 |

## Wyniki integracji

20.12 Codex sprawdził na produkcji A-903 i R-904 w Chromium 390×844. Podglądy w Studio załadowane, widoczna nazwa źródła, kliknięcie prowadzi do właściwej karty. Lokalnie 36/36 scenariuszy importu, biblioteki i przejść na tablicę.

## Następne

| ID | Zadanie | Kto | Status |
| --- | --- | --- | --- |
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
- DMG macOS: Apple Developer Program, podpis, notaryzacja, naprawa buildu, autoaktualizacja (przywrócić stronę pobierania po #194).
- Sekwencje marketingowe (`docs/content-sites/emails/SEQUENCES.md`) — po wyborze narzędzia i zgodzie prawnika.
