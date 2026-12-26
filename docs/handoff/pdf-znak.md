# PDF-y i znak TMC Studio: stan i następny krok (26.12.2026, 01:40 PL)

Makieta zatwierdzona przez Krystiana („Tak, wdrażamy całość”): [makiety/pdf-znak/makieta.pdf](makiety/pdf-znak/makieta.pdf)
(pliki w `docs/handoff/` są na `main`). Znak i adres tmcstudio.app na każdym pliku, w każdym planie, PDF w A4.

## Zrobione

- Część 1, PR 382, na `main` i na tmcstudio.app: znak na każdej stronie PDF, tablica w A4 (krok na stronę).
- Część 2, PR 389 (gałąź `claude/project-thread-hxv36j`): nowy konspekt, PDF ćwiczenia w A4, „Drukuj” na stronie
  ćwiczenia i konspektu drukuje ten sam PDF (bez podglądu PDF w przeglądarce zapisuje plik).

## Co zostało w PR 389

1. Poczekać na kolejkę scalania: 381, 391, 388, 383, 387, 386, 385, potem 389 (każde scalenie uruchamia innym pełne testy).
2. W swojej kolejce: `git merge origin/main` (konflikt tylko w `CHANGELOG.md`, zostawić oba wpisy).
   Dopóki jest konflikt, GitHub nie uruchamia testów w Actions, więc ostatni commit nie ma jeszcze pełnego CI.
3. Po zielonym CI: squash merge, sprawdzić tmcstudio.app, napisać Krystianowi „Scalono, zweryfikuj to”.

Sprawdzone lokalnie przed scaleniem `main`: `pnpm test`, `test:functions`, `typecheck`, `lint`,
E2E `library-workflow`, `coaching-pdf`, `rail-pdf`.

## Część 3 (nie zaczęta)

Obrazki tablicy PNG/JPG (także wszystkie kroki), GIF tablicy i SVG:

- znak **pod** boiskiem, nie na nim; nigdy na liniach ani zawodnikach,
- w pełni widoczny (dziś `globalAlpha = 0.78`), adres o 40% większy (dziś `size * 0.62`),
- bramki nie mogą znikać na białym tle.

Gdzie: `apps/web/src/stage/drawMark.ts` (wspólne także z filmem), `markedBoard` w `apps/web/src/utils/exportUtils.ts`,
`apps/web/src/hooks/useExportController.ts`. Pas pod boiskiem na film już jest (PR 380, `stage/ShowRenderer.ts`, `band.mark`).

## Do sprawdzenia przez Krystiana po scaleniu 389

1. Konspekt → „Pobierz PDF”: układ jak na makiecie, nazwy na osi czasu, boisko wypełnia obrazek, znak na dole.
2. Ćwiczenie → „Pobierz PDF”: pionowe A4, duże boisko, długie teksty przechodzą na kolejną stronę.
3. „Drukuj” na obu stronach na Macu: otwiera się okno druku z tym samym PDF (prawdziwego okna nie dało się sprawdzić).
4. iPad i telefon: „Drukuj” zapisuje plik PDF.
