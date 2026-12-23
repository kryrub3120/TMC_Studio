# Nowy układ edytora: opis do wdrożenia

Makieta (klikalna): https://claude.ai/artifact/4pu1z2JmfiENLwPhDEercG, źródło obok w `docs/handoff/makiety/uklad-edytora/index.html`.
Przełączniki nad makietą: Komputer / iPad pionowo / Telefon oraz Ciemny / Jasny.
Stan kodu: origin/main `9332bdc`, 23.12.2026. Kod nie jest zaczęty. Numery linii mogą się przesunąć po wejściu pasków, szukaj po nazwach.
Wspólne zasady i siatka testów: `docs/handoff/integracja-edytora.md`. Ten opis ich nie powtarza.

"Decyzja" = powiedział lub wybrał to Krystian. "Propozycja" = moja, można zmienić.

## 0. Kiedy zacząć i jak podzielić

Decyzja: najpierw wchodzą skład, biblioteka, konspekt i konto, potem to.
Propozycja, cztery osobne PR w tej kolejności (każdy da się wydać sam):
1. Menu radialne dla wszystkich elementów (myszą i dotykiem jedno).
2. Kółko i dwa palce przybliżają.
3. Wspólny układ, przycisk Widok, usunięcie panelu Warstwy, 2,5D.
4. Tryb do druku.

Druk na końcu układu, ale koło od pierwszego PR musi działać w druku (punkt 1.4).

## 1. Menu radialne

Decyzje: jedno koło wszędzie, jak na iPadzie u zawodnika. Prawy przycisk nigdy nie otwiera pionowej listy. Jeden mechanizm dla myszy i dotyku.

### 1.1 Podstawa w kodzie
- Rozbudować `PlayerWheel` z `apps/web/src/app/board/TouchActions.tsx` do ogólnego koła, które dostaje listę pozycji. Nie pisać drugiego koła.
- Pozycje: maks. 7 dookoła, na dole zawsze jeden przycisk: kosz przy elemencie, × przy pustym polu, strzałka wstecz w podmenu.
- Akcje brać z istniejących handlerów: `utils/canvasContextMenu.ts` (lista), `useBoardPageHandlers.ts` (działanie), `TouchTools.tsx`. `TouchTools` dostaje dziś tylko `player` albo puste pole, inne typy mają `TouchActions`, `ZoneTools`, `EquipmentTools`.
- Stare pionowe menu usunąć dopiero, gdy każda akcja z tabeli 1.2 działa w kole.

### 1.2 Co gdzie trafia

| Kliknięte | Pierwsze koło | Podmenu |
| --- | --- | --- |
| Zawodnik | Ruch, Podanie, Prowadź, Łuk, Kopia, Skala, Więcej | Więcej: Drużyna, Kształt, Numer, Kolor, Zablokuj, Kolejność, Patrzy. Patrzy: Za piłką, Widzenie, Obróć |
| Strzałka | Numer, Od 1, Auto nr, Kolor, Kopia, Zablokuj, Kolejność | |
| Strefa | Kształt, Kolor, Kopia, Zablokuj, Kolejność | |
| Tekst | Edytuj, Kolor, Wyrównaj, Kopia, Zablokuj, Kolejność | Wyrównaj: Do lewej, Środek, Do prawej, Justuj |
| Sprzęt | Kolor, Obróć, Skala, Kopia, Zablokuj, Kolejność | |
| Piłka | Patrzą tu, Kopia, Zablokuj, Kolejność | |
| Kilka zaznaczonych | Grupuj, Rozdziel, Kopia, Skala, Zablokuj, Za piłką | |
| Puste pole | Swoi, Rywale, Piłka, Strzałka, Strefa, Sprzęt, Więcej | Strzałka: Podanie, Ruch, Prowadź, Strzał, Łuk. Strefa: Prostokąt, Elipsa. Sprzęt: Pachołek, Bramka, Manekin, Drabinka, Obręcz, Płotek, Tyczka. Więcej: Tekst, Rysuj, Druż. 3, Druż. 4, Wklej, Wszystko, Auto nr |

Kolejność (wspólne podmenu): Na wierzch, Wyżej, Niżej, Pod spód.

- "Kopia" = duplikuj, tak jak dziś na iPadzie. Kopiowanie do schowka zostaje pod Ctrl/⌘C.
- "Zablokuj" zmienia się na "Odblokuj", gdy element jest zablokowany. Auto nr, Za piłką, Wyrównaj pokazują stan włączony.
- "Obróć" przy sprzęcie jest dziś w liście pustą funkcją (`onClick: () => {}`), działa tylko skrót. W kole musi obracać.
- Skróty z dzisiejszej listy zostają bez zmian. Trzeba je pokazać w spisie skrótów, bo znikają razem z listą.
- Rysunek odręczny (`drawing`) nie ma dziś własnej gałęzi w `canvasContextMenu.ts`: dać Kolor, Kopia, Zablokuj, Kolejność tylko w zakresie, który ma dziś działające akcje.

### 1.3 Zachowanie
- Otwiera: prawy przycisk, Ctrl+klik na Macu, dotknięcie jak dziś. Menu przeglądarki na boisku nie może się pojawić.
- Prawy klik w element niezaznaczony zaznacza tylko jego. Prawy klik w element należący do zaznaczenia kilku zostawia zaznaczenie i otwiera koło dla kilku.
- Myszą: podświetlenie po najechaniu, klawisze 1–7, Esc zamyka. Esc: najpierw koło, potem pasek, potem zaznaczenie.
- Koło zawsze w całości na ekranie. Przy krawędzi odsuwa się od elementu, a w środku pokazuje jego numer lub nazwę (makieta: Telefon, zawodnik 2).
  Dziś przy krawędzi (poniżej 142 px) jest zwarta siatka w 4 kolumnach. Propozycja: siatka znika, zostaje odsunięte koło. `touch-edge.spec.ts` to sprawdza, więc zmiana ma być opisana w PR.
- Koło zamyka się przy przybliżaniu, przesuwaniu widoku, zmianie kroku i starcie odtwarzania.
- Dostępność: `role="menu"` i `menuitem`, fokus wchodzi do koła i wraca, etykiety pełne (nie skróty typu "Druż. 3").
- Najdłuższe napisy sprawdzić w EN i ES. Napis nie może wyjść poza koło.

### 1.4 Druk
`editable` w `BoardCanvasSection.tsx` jest fałszywe w druku, a od niego zależy `TouchTools`. Sama zamiana listy na koło zabrałaby więc edycję w druku. Koło ma się opierać na warunku bez `!isPrintMode`. Pozostałe użycia `editable` sprawdzić po kolei, nie zmieniać hurtem.

### 1.5 Kolejność elementów
Dziś cztery akcje pokazują tylko komunikat "Kontrola warstw wkrótce" (`useBoardPageHandlers.ts`, ok. 596). Elementy mają pole `zIndex` w `@tmc/core`, ale nic go nie używa do rysowania: canvas rysuje typami (strefy, strzałki, zawodnicy...).
- Propozycja na start: kolejność działa w obrębie tego samego typu, sortowanie po `getElementZIndex`, przy remisie po kolejności w tablicy. Stare projekty bez `zIndex` wyglądają identycznie.
- Zmiana wchodzi w cofnij/ponów, zapis i `validateBoardDocument`. Ta sama kolejność w PNG, GIF, PDF, miniaturze i w kolejnych krokach.
- Jeśli to nie wejdzie w pierwszym PR, ukryć pozycję Kolejność. Nie pokazywać przycisku, który nie działa.

## 2. Przybliżanie

Decyzja: samo przewijanie kółkiem lub dwoma palcami na Macu przybliża i oddala. Boisko przesuwa się, przeciągając puste miejsce.

- `handleWheel` w `BoardCanvasSection.tsx` reaguje dziś tylko z Ctrl/Cmd. Zdjąć ten warunek, resztę (zoom do kursora, wyśrodkowanie, ograniczenie przesunięcia) zostawić.
- `handleResizeWheel` w `useKeyboardShortcuts.ts` zmienia rozmiar zaznaczonego elementu pod kursorem. Usunąć. Rozmiar zostaje w menu (Skala) i pod Alt+Ctrl/⌘ +/−.
- Bez zmian: Alt + kółko obraca zawodnika, blokada widoku wyłącza zoom, szczypanie i Ctrl/⌘ + kółko, Spacja + przeciągnięcie. Zakres 25–200%.
- Przewijanie nad paskami, panelami i oknami przewija je, nie boisko.
- Przeciąganie pustego miejsca już działa powyżej 105%. Przy 100% nadal zaznacza prostokątem, to zostaje. Po przybliżeniu zaznaczanie prostokątem ma być dostępne z Shift, jeśli dziś go brak (sprawdzić, propozycja).
- Czułość osobno dla trackpada (małe, częste `deltaY`) i myszy (skoki ok. 100). `WHEEL_ZOOM_FACTOR = 0.001` jest dobrane do Ctrl + kółko. Znormalizować `deltaMode` i ograniczyć pojedynczy skok. Makieta używa współczynnika 0,004 z ograniczeniem do ±60, to punkt startu, nie wynik.
- Bezwładność trackpada nie może zoomować po otwarciu okna ani paska.
- Zoom nie wpływa na eksport, miniaturę ani dokument.
- Sprawdzić ręcznie na Macu w Chrome i Safari. CI tego nie pokaże.

## 3. Wspólny układ

Decyzje: układ A, ikony po lewej w stylu aplikacji, większe i w jednym kolorze. Dolny pasek ten sam w edytorze i w Focusie. Focus tylko chowa górną belkę i ikony po lewej. Boisko zawsze wyeksponowane. Skład i Formacje to osobne przyciski, ich pasek wchodzi w miejsce dolnego.

- Podstawa dolnego paska: grupy z Focusa w `.coach-bottom` (`BoardCanvasSection.tsx`, `coachDock.css`, `CoachDock.tsx`). Zastępuje `SmartBottomBar` w zwykłym widoku od 768 px. Sprawdzić, czy żadna funkcja `SmartBottomBar` nie ginie, i wypisać w PR, gdzie trafiła.
- Zostają `data-testid="board-bottom"` i `bottomStrip` (albo `squadStrip`, jeśli wspólnego stanu jeszcze nie ma).
- Ikony: `FieldIcons.tsx`, jeden kolor `currentColor`.
- Wejście i wyjście z Focusa nie zmienia kroku, zaznaczenia ani otwartego paska.

| | Komputer | iPad pionowo (768–1023) | Telefon (do 767) |
| --- | --- | --- | --- |
| Narzędzia | kolumna po lewej, podmenu w bok | rząd nad dolnym paskiem, podmenu w górę | brak, elementy z koła |
| Dolny pasek | jeden rząd | dwa rzędy | cofnij, odtwórz, klatki; niżej 2D/2,5D i Udostępnij |
| Góra | pełna | bez logo i stanu zapisu (błąd zapisu nadal widoczny) | wstecz, nazwa, Eksport, Focus |
| Boisko | poziomo | poziomo | pionowo tylko w widoku, dokument bez zmian |
| Focus | znika góra i lewa kolumna | znika góra i rząd narzędzi | znika góra, zostaje × |

iPad poziomo: jak komputer, z dotykiem. Telefon poziomo: tylko boisko i dolny pasek w jednym rzędzie.
Pionowe boisko na telefonie jest propozycją. Jeśli obrót widoku bez zmiany dokumentu okaże się duży, wydać resztę bez niego i zostawić jako osobne zadanie.

Jasny motyw: używać tokenów z `packages/ui/src/theme/tokens.css`, bez kolorów wpisanych na stałe. Koło zostaje ciemne w obu motywach i w druku.

### Widok zamiast Warstw
Decyzja: panel Warstwy znika, zostaje mały przycisk Widok (oko) przy zoomie. Otwiera poziomy pasek z 8 przełącznikami i "Pokaż wszystko".
- Usunąć: `'layers'` w `BoardRail.tsx`, panel w `BoardPage.tsx`, zdublowane przełączniki w `FocusSettings.tsx`, LayersTab w `RightInspector.tsx`. ObjectsTab: najpierw sprawdzić, czy ma funkcję niedostępną nigdzie indziej.
- Gdy coś jest ukryte, przycisk ma to pokazywać (kropka), żeby nikt nie szukał "zgubionych" elementów.
- `layerVisibility` nie jest dziś zapisywane i wraca po odświeżeniu do pełnego widoku. Tak zostaje.
- Grupy nadal tworzy się z koła dla kilku elementów. Ukrywanie całej grupy znika z interfejsu (dziś na boisku działało tylko dla zawodników i piłek). Grupy ukryte w bieżącej sesji pokazuje "Pokaż wszystko".
- Test: `touch-layers.spec.ts`.

### 2,5D
Decyzje: na wejściu całe boisko z obiema bramkami. "Zbliż na akcję" tylko na żądanie. Jedna klatka = nieruchoma grafika z "Pobierz grafikę", bez odtwarzania i "Zagraj ponownie". Animacja od dwóch klatek.
- Kod: `apps/web/src/stage/` (m.in. `buildShow.ts`).
- Wejście do 2,5D ma być też w druku i na telefonie.

## 4. Tryb do druku

Decyzje: paski jasne i spójne, układ ten sam co wszędzie, bramki mają dobrze wyglądać, w Focusie paski zostają, druk testowany przy każdej zmianie.

Przyczyny dzisiejszych błędów:
- Warunki `!isPrintMode` przy `rail` i `FocusSettings` (`BoardPage.tsx`) i przy `.coach-bottom` (`BoardCanvasSection.tsx`) chowają paski. W druku i Focusie zostaje sam przycisk wyjścia.
- Włączenie druku zapisuje białe boisko do `pitchSettings` w dokumencie, a `isPrintMode` żyje tylko w pamięci. Po odświeżeniu boisko jest białe, a tryb wyłączony.
- Wyłączenie zawsze ustawia trawę, więc gubi wcześniejszy motyw boiska użytkownika.
- Ta sama logika jest w dwóch miejscach: `PitchPanel.tsx` (ok. 315) i `useKeyboardShortcuts.ts` (ok. 737). `HelpSidebar` woła samo `togglePrintMode`, bez zmiany boiska.

Propozycja: druk staje się tylko sposobem wyświetlania. `isPrintMode` podmienia kolory boiska przy rysowaniu i eksporcie, dokument się nie zmienia. Jedna akcja włączania dla przycisku, skrótu i pomocy.
- Stare projekty z białym boiskiem (`primaryColor === '#ffffff'`) zostają białe i nie są po cichu zmieniane. Kolor wybiera się w ustawieniach boiska.
- Eksport PNG, PDF i GIF w druku musi dostać te same kolory co ekran. Eksport poza drukiem bez zmian. Miniatura projektu zawsze bez druku.
- Zmiana projektu i odświeżenie wychodzą z druku.
- Bramki (`renderGoalOverlay` i `renderFlatGoal` w `packages/board/src/Pitch.tsx`): ciemna, wyraźna rama i cieńsza, jaśniejsza siatka w kratkę, jak w makiecie. Sprawdzić bramki także na połowie boiska, w pionie i jako sprzęt (`equipment/goal.tsx`).
- Białe strzałki, teksty i linie muszą być na białym tle czytelne: ciemnieją tylko w wyświetlaniu.

## 5. Czego nie ruszać
- Formatu dokumentu (poza użyciem istniejącego `zIndex`), zapisu do chmury, limitów planów. Niezmienniki z `CLAUDE.md` obowiązują.
- Rysika, gestów cofnij/ponów i zachowania dotyku opisanego w zasadach edytora.

## 6. Testy i odbiór
- Siatka ekranów i lista z zasad edytora, punkt 4. Każdy punkt w: zwykły, Focus, druk, druk + Focus.
- Nowe E2E:
  - prawy klik na każdym typie elementu i na pustym polu: koło z pozycjami z tabeli 1.2, w całości na ekranie, brak pionowej listy;
  - to samo w druku, z wykonaną zmianą i cofnięciem;
  - kółko nad zaznaczonym elementem zmienia zoom, nie rozmiar; Alt + kółko nadal obraca; blokada widoku działa;
  - punkt pod kursorem zostaje w miejscu po przybliżeniu;
  - druk: włącz i wyłącz przy motywie innym niż trawa, dokument bez zmian, `changeSeq` bez zmian;
  - druk, odświeżenie: zwykłe boisko;
  - 2,5D z 1 klatką: brak odtwarzania, jest pobieranie; z 2 klatkami jest odtwarzanie.
- Testy, których to dotknie: `desktop-focus`, `laptop-view`, `focus-settings`, `focus-without-leaving`, `focus-animation-tools`, `focus-effects`, `touch-edge`, `touch-layers`, `touch-delete`, `touch-dock-fit`, `touch-toolbar-tap`, `touch-trash-position`, `touch-phone`, `touch-vision-more`, `responsive`, `studio-contrast`, `quick-animation`, `tactical-board`.
- Teksty w `packages/ui/src/locales/{en,pl,es}.ts`. Definition of Done z `CLAUDE.md`, scala właściciel.
- Ręcznie u Krystiana: trackpad Maca w Safari i Chrome, iPad pionowo i poziomo, telefon, prawdziwy wydruk.

## 7. Czego makieta nie pokazuje
- Telefon i iPad to układ na komputerze, nie test na urządzeniu.
- Większość pozycji w kole tylko je zamyka i nie zmienia elementu. Wyjątki: przejścia do podmenu oraz okienka Numer i Kolor.
- Telefon poziomo, iPad poziomo i ustawienia konta nie są narysowane.
- W makiecie zoom zaczyna się od 100%, w aplikacji zostaje od 25%.
