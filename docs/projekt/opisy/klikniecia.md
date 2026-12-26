# Kliknięcia i okna: zasady i lista sprzeczności
Status: ZAAKCEPTOWANE przez Krystiana 26.12.2026, 15:27 („Tak, wszystko po kolei”). Kolejność: uciekające boisko i podwójne dotknięcia, potem Esc, wstecz i reszta, w małych PR-ach. Sprawdzone 26.12.2026 na main 496ef3d, na scalonych lokalnie PR 395+400+401+402 i częściowo na tmcstudio.app. Tylko Chromium.
Pełna tabela 20 miejsc: [`ekrany.md`](../ekrany.md), „Zasady kliknięć”.

## Zasady
1. 1 klik/dotknięcie = wybiera; nic nie przesuwa ani nie zasłania. Dotyk na zawodniku otwiera koło (jak dziś), także przy włączonym Wzroku.
2. 2 kliknięcia = otwierają do pracy: projekt (biblioteka się chowa), numer, treść napisu, podpis kroku.
3. Prawy przycisk = przytrzymanie = koło.
4. Ten sam przycisk drugi raz zamyka to, co otworzył.
5. Esc = X = wstecz, jeden krok (cofanie.md).
6. Pasek edycji wraca, gdy zaczyna się edycja; Cofnij i Ponów dostępne przy każdym innym pasku na dole.
7. Świeżo otwarta warstwa ignoruje dotknięcia przez 350 ms.

## Do zrobienia, nikt tego nie ma
1. `RightInspector` otwiera się przy zaznaczeniu od 1280 px (`inspectorOpen` domyślnie true): viewport 1360 -> 1019 px, element ucieka 130-210 px po ok. 60-200 ms, dwuklik (60/150/300 ms) gubi zaznaczenie. Propozycja: panel otwiera tylko uchwyt, zostaje do zamknięcia.
2. Drugie stuknięcie trafia w nowy przycisk: `phone-add` -> piłka, `phone-pitch` -> Widok, `view-tilted` w Focusie na iPadzie -> Udostępnij (po 401 -> Zapisz), `open-show` na telefonie po 395/401 -> Zapisz.
3. Esc: `StepOptions` (obsługa tylko wewnątrz panelu, a fokus zostaje na przycisku), `EffectPanels`, menu Focusa `focus-pitch-settings` i `focus-save`, rząd `open-effects` na telefonie (też po 395).
4. Wstecz pyta o wyjście: podpis kroku, nazwa projektu, `focus-pitch-settings`, `focus-save`, `focus-motion-settings`, chmurka Wzroku, `open-effects`. Brak `useLayer`.
5. Focus na laptopie: `beginTap` w `BoardCanvasSection.tsx` traktuje lewy klik jak dotyk (koło), dwuklik daje koło i pole numeru naraz.
6. iPad pionowo: `handleOpenDrawingBoard` w `AppShell.tsx` otwiera ostatnią grafikę z listy, nie projekt, z którego wszedł trener.
7. Pozostałe: patrz tabela.

## Już robione
Biblioteka po dwukliku: wątek „Napraw chowanie biblioteki po otwarciu”. Udostępnij/Zapisz z tablicy: PR 401. Rzędy Dodaj, Boisko, opcje kroku na telefonie: PR 395.
