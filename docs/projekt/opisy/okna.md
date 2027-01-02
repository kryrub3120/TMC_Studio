# Okna w jednym stylu

Status: **na stronie od 31.12.2026 (#500).** Wzór poniżej obowiązuje przy każdym nowym oknie. Lista plików, teksty i testy to plan
sprzed wdrożenia, a stan kodu jest w `packages/ui/src/Dialog.tsx` i `dialogStyles.ts`. Prawdziwy iPhone i iPad jeszcze niesprawdzone.
Obrazy przed i po: grupa „Okna” w [`ekrany.md`](../ekrany.md) i na stronie projektu (`#okna`). Style i treści makiet:
[`docs/handoff/makiety/okna/makieta.cjs`](../../handoff/makiety/okna/makieta.cjs) (stała `CSS`), otwieranie okien: `ekrany.cjs`.
Sprawdzone na `main` 53e18fa, Chromium, 1440×820 i 390×844. iPad i Safari niesprawdzone.

Wzór to okno logowania (`AuthModal`), już przyjęte. Zasady X i cofania z [`cofanie.md`](cofanie.md) bez zmian.

## Wzór

| Część | Pytanie | Okno | Duże okno |
| --- | --- | --- | --- |
| Kiedy | wybór między dwiema drogami | pole, lista, informacja | cennik, PDF, logowanie na telefonie |
| Szerokość | 400 | 440, z krokami 480 | cennik 896, PDF 1200 |
| X | nie ma, jest „Anuluj” | róg ekranu, `<CloseButton corner>` | jak obok |
| Tytuł | 20/26, 700 | 24/30, 700 | 24/30, 700 |
| Telefon (do 639 px) | karta na środku | karta; z polem do pisania 64 px od góry | cały ekran, bez rogów i obwódki |

- Karta: `bg-surface`, obwódka 1 px `border-border`, róg 20 px, `shadow-2xl`, odstęp 28 px (telefon 24 i 20), przerwy 20 px.
- Tekst 15/24 `text-muted`, wszystko do lewej. Bez nadtytułów wersalikami, emoji i ikony ostrzeżenia.
- Przyciski: wysokość 52, róg 12, 16 px / 700. Główny `bg-accent` z tekstem `#062016` (nigdy biały). Kasujący `bg-red-600`
  z białym. Drugi `bg-surface2` z obwódką. Trzeci to link jak `LINK` w `AuthModal`.
- Pytanie: „Anuluj” z lewej, działanie z prawej, równe. Gdy napis się nie mieści: jeden pod drugim, zalecany u góry.
- Okno: jeden główny przycisk na całą szerokość, na dole. „Anuluj” znika, bo jest X.
- Pole: wysokość 52, róg 12, tekst 16 px (mniejszy przybliża stronę na iPhonie), podpis 14/600 nad polem.
- Tło: `bg-black/60`, **bez** `backdrop-blur`: boisko ma zostać ostre. Kliknięcie w tło zamyka, jeśli okno da się zamknąć.
- Kiedy duże okno nie zostawia 68 px z każdej strony (szerokość ekranu poniżej okna + 136), zajmuje cały ekran, żeby X
  nie leżał na karcie.

## Jeden komponent

`packages/ui/src/Dialog.tsx`, eksport z `index.ts`:

- `Dialog`: `title`, `description?`, `onClose?`, `size?: 'question' | 'window' | 'steps' | 'large'`, `hasInput?`,
  `role?: 'dialog' | 'alertdialog'`, `history?`, `testId?`, `children`. Portal do `document.body`, `z-[500]`, `useDialog`,
  `aria-labelledby`, `max-h` ekranu i przewijanie w środku, `env(safe-area-inset-*)`, `data-touch-layer`.
  Zdarzenia wskaźnika i klawiszy nie mogą bąbelkować przez portal do tablicy (jak dziś w `SharedLinks`).
- `Question`: `title`, `description?`, `confirmLabel`, `cancelLabel`, `danger?`, `busy?`, `error?`, `onConfirm`, `onCancel`.
  Przejmuje z `ConfirmModal`: Enter potwierdza, blokada drugiego kliknięcia, fokus na „Anuluj” przy `danger`.
- Klasy `PRIMARY`, `DANGER`, `QUIET`, `LINK`, `INPUT` z `AuthModal` do jednego pliku `dialogStyles.ts`.
- `ConfirmModal` zostaje jako cienka nakładka na `Question` (te same właściwości), żeby nie ruszać wszystkich wywołań.

## Lista plików i kolejność

Jeden PR, commity w tej kolejności. Każdy commit ma zielone testy.

| Nr | Plik | Co zmienić |
| --- | --- | --- |
| 1 | `ui/Dialog.tsx`, `ui/dialogStyles.ts`, `ui/index.ts` | nowy komponent |
| 2 | `ui/ConfirmModal.tsx` | własny kolor `#1a1a2e` i niebieski przycisk znikają, działa jasny motyw |
| 2 | `web/components/SharedLinks.tsx` + `sharedLinks.css` | `Confirm` na `Question`, usunąć `.tmc-links-ask` |
| 2 | `web/app/coaching/SessionLinkView.tsx` | pytanie w panelu (`asking`) na to samo `Question` |
| 2 | `ui/LimitReachedModal.tsx` | `window.confirm` na `Question` (nowe teksty niżej) |
| 2 | `web/components/LeavePrompt.tsx` | wygląd; `history: false` zostaje, kolejność przycisków zostaje |
| 3 | `web/app/coaching/ClashDialog.tsx` | **błąd:** `z-[100]` leży pod sesją na telefonie (`z-[150]`); „Zostaw obie” pierwsze; okna nie da się zamknąć bez wyboru |
| 4 | `ui/CreateFolderModal.tsx`, `ui/FolderOptionsModal.tsx` | jeden wspólny formularz, dochodzi `role="dialog"` i pułapka fokusu |
| 4 | `ui/FolderColorPicker.tsx` | kółka 44 px w jednym rzędzie zamiast emoji, `aria-pressed`, nazwy kolorów po polsku i hiszpańsku |
| 4 | `ui/ProjectsDrawer.tsx` (`organize-project-dialog`, `library-tutorial`) | na `Dialog`; pytania o usunięcie wychodzą do `body`, dziś nie zakrywają górnego paska |
| 4 | `web/app/coaching/NewPlanDay.tsx` | X w rogu ekranu |
| 5 | `web/app/coaching/CoachingWorkspace.tsx` (`WorkspaceGuide`) | na `Dialog size="steps"`; „konspekcie” → „sesji” w tekście |
| 5 | `ui/LimitReachedModal.tsx`, `ui/UpgradeSuccessModal.tsx` | układ do lewej, krótsza treść limitu |
| 5 | `ui/PricingModal.tsx`, `ui/PassTeamWarning.tsx` | tylko rama; na telefonie cennik na cały ekran. Cen i zakupu nie dotykać |
| 5 | `web/app/coaching/SessionPdfDialog.tsx` | X w rogu ekranu, przyciski 52 px |
| 5 | `ui/CommandPaletteModal.tsx` | `role="dialog"`, X, wiersze 44 px, bez skrótów na dotyku |
| 5 | `ui/AuthModal.tsx` | tylko przejście na wspólne klasy i brak rozmycia, wygląd bez zmian |
| 6 | `web/components/UpdatePrompt.tsx` | teksty do `locales`, przyciski; zostaje małym oknem w rogu |
| 6 | `ui/ClubWelcomeModal.tsx` i jego użycie w `AppShell.tsx` | **usunąć**: nic go nie otwiera (`setClubWelcomeModalOpen(true)` nie występuje) |
| 6 | pozostałe `bg-accent text-white` w `ui` i `web/app` | tekst `#062016`; biały na zielonym jest nieczytelny |

`ui` = `packages/ui/src`, `web` = `apps/web/src`.

## Nowe i zmienione teksty (en, pl, es)

| Miejsce | pl | en | es |
| --- | --- | --- | --- |
| usuwanie, tytuł | Usunąć „{{name}}”? | Delete “{{name}}”? | ¿Eliminar «{{name}}»? |
| usuwanie, opis | Możesz przywrócić projekt przez 7 dni. | You can restore the project for 7 days. | Puedes restaurar el proyecto durante 7 días. |
| zastąpienie, tytuł | Zastąpić obecną grafikę? | Replace the current graphic? | ¿Reemplazar el gráfico actual? |
| zastąpienie, opis | Obecna praca zniknie bezpowrotnie. | Your current work will be gone for good. | El trabajo actual se perderá para siempre. |
| zastąpienie, przycisk | Zastąp | Replace | Reemplazar |
| aktualizacja, tytuł | Nowa wersja {{version}} | New version {{version}} | Nueva versión {{version}} |
| aktualizacja, opis | Zainstalujemy ją i otworzymy TMC Studio ponownie. | We will install it and reopen TMC Studio. | La instalaremos y volveremos a abrir TMC Studio. |
| aktualizacja, przyciski | Zainstaluj / Później | Install / Later | Instalar / Más tarde |

`ClashDialog` bierze nazwę pola z `coaching.session.<pole>`. Brakuje tam `totalDistance`, `highSpeedDistance`
i `sprintDistance`, więc przy konflikcie tych pól widać sam klucz. Dopisać w trzech językach.

## Bez zmian

Koło, dymki przy przyciskach (czas kroku, opcje kroku, kalendarz w bibliotece), panele z boku i z dołu, konto (też „Usuń
konto” w panelu), pokaz 2,5D, zapis, Udostępnij, samouczek na tablicy, komunikaty na dole, pasek ciasteczek, strony
publiczne i TMC Admin.

## Testy

- Nowy `e2e/dialog-style.spec.ts` dla każdego okna, 1440×820 i 390×844: róg 20 px, przyciski co najmniej 52 px, X w rogu
  (`inCorner` z `close-corner.spec.ts`) albo „Anuluj”, w jasnym motywie jasna karta. Bez zmian ma nie przechodzić.
- Konflikt pola na telefonie przy otwartej sesji: `document.elementFromPoint` na przycisku trafia w okno.
- Esc, X, tło i „wstecz” zamykają jedno okno i nie zmieniają zaznaczenia na tablicy.
- Zostają zielone: `purchase-dialogs`, `back-button`, `back-layers`, `close-corner`, `shared-links`, `library-organize`,
  `library-workflow`, `konspekt-lists`, `trash`, `rail-pdf`, `session-print`, `settings`, `clicks`, `public-to-board`.
- `data-testid` i nazwy przycisków bez zmian, poza tekstami z tabeli.
