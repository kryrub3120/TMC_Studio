# Skróty w dymkach: wdrożenie

Krystian wybrał Opcję A (23.12.2026): „?” i ikona klawiatury otwierają poziomy pasek skrótów zamiast dolnego paska, boisko nie zmienia rozmiaru.

Makieta: https://claude.ai/artifact/8EUzYFxM2FgWAFhTaFrJEA Stan kodu sprawdzony na `main` = 9332bdc.

## Dymki
- Nowy komponent dymka w `packages/ui` zamiast atrybutów `title=` na przyciskach edytora (inaczej pojawią się dwa dymki).
- Treść: nazwa i klawisze. Grupa (Strzałki, Sprzęt, Eksport…) pokazuje wszystkie skróty z grupy.
- Podpisany przycisk bez skrótu nie ma dymka; ikona bez podpisu ma samą nazwę.
- 350 ms do pierwszego dymka, kolejne od razu. Znika po kliknięciu, Esc i zjechaniu. Działa też przy fokusie z klawiatury.
- Tylko mysz i klawiatura; przy dotyku brak dymków. W menu radialnym dymek stoi obok koła.
- Mac: ⌘ ⇧ ⌥. Windows: Ctrl Shift Alt.
- Skróty zmienione przez użytkownika w Ustawieniach muszą być w dymku (nadpisania obsługuje `useKeyboardShortcuts.ts`).
- Jedno źródło: `apps/web/src/shortcuts/shortcutMap.ts`. Dziś osobne listy mają też `helpSidebarData.ts`, `CheatSheetOverlay.tsx` i `TopBar.tsx`.
- Teksty w `en`, `pl`, `es`.

## Do usunięcia
- Prawy panel `HelpSidebar`, `CheatSheetOverlay` i pływające przyciski w prawym dolnym rogu. Pomoc projektuje wątek „Przeprojektuj Help Center”.
- „?” otwiera skróty. Pomoc jest w menu konta.

## Błędy na obecnej liście
- Brak tłumaczeń `shortcuts.resize-selected` i `shortcuts.text-bold-italic` (en, pl, es): widać surowe klucze.
- `V` jest opisane jako „Cycle Pitch View”, a włącza pole widzenia zaznaczonych zawodników.
- `O` jest opisane jako „Player Orientation”, a obraca boisko.
- Test: każdy skrót na liście ma tłumaczenie w trzech językach i odpowiada `shortcutMap`.

## Mysz, trackpad i dotyk
- Lista ma też grupę „Mysz” (kliknięcia, kółko, trackpad). Gesty według `docs/handoff/integracja-edytora.md`, punkt 3. Samo kółko na pustym boisku czeka tam na decyzję.
- Przy dotyku „?” w Focusie dalej otwiera opis gestów (`CoachDock`, `focus-help`). Listę klawiszy pokazujemy tylko przy myszy lub klawiaturze.
- Dymek nie może być jedynym miejscem ważnej informacji, bo na dotyku go nie ma. Ikony bez podpisu mają `aria-label`.
- Opcja A: jeden pasek na dole naraz, wspólny stan z pozostałymi paskami; Esc i krzyżyk zamykają.
