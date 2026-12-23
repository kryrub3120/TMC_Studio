# Poziomy pasek składu (Opcja B): ustalenia do wdrożenia

Makieta: https://claude.ai/artifact/3MBGeJcCyfRj43EXk3qY9Z
Kod nie jest zaczęty: nie ma gałęzi ani zmian. Stan sprawdzony na origin/main 9332bdc.

## Wybrane przez użytkownika
- Pasek z koszulkami wchodzi w miejsce dolnego paska. Boisko nie zmienia rozmiaru. Krzyżyk przywraca dolny pasek.
- Skład i formacje osobno, edycja osobno. Koszulki poziomo, żadnych pionowych paneli. Najpierw web, potem iPad.

## Gdzie to jest w kodzie
- `apps/web/src/app/board/CoachDock.tsx`: boczny panel „Skład” (zwykły widok) i okno „Skład · Formacje” w Focusie. Nazwy Swoi/Rywale wpisane na stałe, nie biorą `teamSettings[team].name`.
- `apps/web/src/app/board/BoardPage.tsx`: `rail` (szerokość od 1024 px), panel `squad`, `SquadBench` i `SmartBottomBar` na dole strony, upuszczanie zawodnika na boisko (`text/plain` z JSON zawodnika).
- `apps/web/src/app/board/BoardCanvasSection.tsx`: grupy dolnego paska Focusa w `.coach-bottom`; style w `coachDock.css`.
- `packages/ui/src/SquadBench.tsx`: stara ławka. `TeamsPanel.tsx`: stroje. `colors.ts`: `TEAM_KIT_PRESETS`, nieeksportowane z `packages/ui/src/index.ts`. `squadRoster.ts`: `parseSquadRoster` do wklejania listy (sprawdzić eksport).
- Akcje store: `addSquadPlayer(s)`, `updateSquadPlayer`, `removeSquadPlayer`, `saveLineupPreset`, `applyLineupPreset`, `renameLineupPreset`, `removeLineupPreset`, `updateTeamSettings` (documentSlice), `addPlayerFromSquad`, `applyFormation` (elementsSlice).

## Propozycje (moje, nie decyzje użytkownika)
- Jeden komponent `SquadStrip` dla zwykłego widoku od 1024 px i Focusa od 768 px. Telefon zostaje przy obecnym oknie.
- W zwykłym widoku pasek leży nad ukrytym (`visibility: hidden`), ale nadal zamontowanym dolnym paskiem, więc boisko nie zmienia rozmiaru.
- Osobne wejścia Skład i Formacje: w Focusie dwa przyciski zamiast „Skład · Formacje”. W zwykłym widoku lewe menu ma dziś tylko „Skład”, więc trzeba dodać wejście do formacji.
- „Cofnij” i „Wyczyść tablicę” są dziś dostępne przy składzie. Makieta nie ma ich w pasku, trzeba zdecydować, gdzie zostają.

## Pułapki
- `applyFormation` wstawia same numery, bez nazwisk ze składu. Makieta obsadza formację składem: bramkarz, potem zgodne numery, potem reszta.
- Element na boisku nie ma id zawodnika ze składu. Można dopasować tylko po drużynie, numerze i nazwisku, więc zmiana nazwiska w składzie nie zmienia dziś boiska.
- Edycja w Ustawieniach zapisuje też `coachingProfile.squad` (`editSavedSquad` w AppShell), edycja na tablicy tylko `document.squad`. Ujednolicić tak, by nie nadpisać innego zapisanego składu.
- `boardSquad` przy pustym `document.squad` pokazuje skład z profilu.
- `squadBenchVisible` jest zapisywane w preferencjach i włączane w Ustawieniach oraz samouczku. Użyte wprost ukryje dolny pasek po starcie osobom, które miały ławkę włączoną.
- Limity: Free 5 łącznie, Pro 35 na drużynę. `secondaryColor` to kolor numeru.
- Zablokowanych zawodników nie wolno zastąpić. Od drugiego kroku formacja przesuwa zawodników zamiast ich wymieniać.
- iPad: klawiatura zasłania dół ekranu, więc okienko edycji trzeba podnieść (`visualViewport`).
- Teksty w pl, en i es. Zasady zapisu dokumentu z CLAUDE.md obowiązują.

## Testy e2e, które dotykają tego miejsca
`touch-coach`, `laptop-view`, `desktop-focus`, `touch-dock-fit`, `focus-animation-tools`, `focus-effects`, `settings`, `responsive`, `tactical-board`.
Część z nich oczekuje bocznego panelu, okna „Skład · Formacje” albo dolnego paska tuż po wybraniu formacji.
