<!-- Do wklejenia w docs/EDITOR_RULES.md. Stan kodu: main 9332bdc, sprawdzone 23.12.2026 w Chromium. -->
<!-- "Decyzja" = powiedział to Krystian. "Propozycja" = zasada techniczna do zmiany, jeśli Krystian zdecyduje inaczej. -->

## 1. Paski i panele

Decyzja: boisko jest najważniejsze i zawsze wyeksponowane. Focus to ten sam edytor bez belek. Prawy przycisk = menu radialne, bez pionowych list.

Propozycja:
1. Na dole jest jedno miejsce i jeden otwarty pasek: biblioteka, skład, formacje, ćwiczenie, konspekt, Widok (oraz skróty i pomoc, jeśli wygra wersja na dole).
2. Jeden stan w `useUIStore`, np. `bottomStrip: 'library' | 'squad' | 'forms' | 'exercise' | 'session' | 'view' | null`. Bez osobnych stanów, które zamykają się parami.
3. Otwarcie paska zamyka poprzedni. Krzyżyk i Esc zamykają pasek i przywracają zwykły dół. Esc zamyka najpierw koło, potem pasek, potem zaznaczenie.
4. Dolny pasek pod spodem zostaje zamontowany, ale nie przyjmuje kliknięć ani fokusu klawiatury. Cofnij i Ponów są dostępne także przy otwartym pasku.
5. Panel konta z prawej może być otwarty razem z paskiem na dole tylko od 1280 px. Węziej otwarcie jednego zamyka drugi. Inspektor i panel konta nigdy razem.
6. Wejście w 2,5D zamyka paski. Wyjście wraca do tego samego kroku i zaznaczenia.
7. Focus nie zmienia dokumentu, kroku, zaznaczenia ani otwartego paska.
8. Pasek nigdy nie zmienia tego, co trafia do eksportu ani do miniatury projektu.

## 2. Ekrany

| Funkcja | Komputer (od 1024, mysz) | iPad poziomo | iPad pionowo (768–1023) | Telefon (do 767) | Do druku |
| --- | --- | --- | --- | --- | --- |
| Główne zadanie | pełna praca | pełna praca palcem i rysikiem | pełna praca palcem i rysikiem | obejrzeć, pokazać, wyeksportować, czasem przesunąć | to samo co na danym ekranie |
| Ikony po lewej | tak | tak, znikają w Focusie | nie ma miejsca: te same wejścia w belce albo w dole Focusa | nie | tak, jasne |
| Biblioteka | pasek pod boiskiem | pasek | pasek | pełny ekran, jak dziś | jak na danym ekranie |
| Skład i formacje | pasek | pasek | pasek w Focusie | obecne okno | jak na danym ekranie |
| Ćwiczenie i konspekt | cienki pasek | cienki pasek | cienki pasek | podgląd i PDF, bez układania | jak na danym ekranie |
| Konto i ustawienia | panel z prawej | panel z prawej | panel nad boiskiem | pełny ekran | jak na danym ekranie |
| Menu elementu | koło pod prawym przyciskiem | koło po dotknięciu | koło po dotknięciu | koło albo zwarta siatka przy krawędzi | musi działać |
| Focus | przycisk i F | przycisk, domyślnie włączony | przycisk, domyślnie włączony | przycisk widoczny (dziś go brak) | paski zostają |
| 2,5D | tak, 1 krok = grafika | tak | tak | tak, pokaz i szybki zapis | wejście musi zostać |
| Eksport | menu | menu | menu | menu mieszczące się na ekranie, udostępnianie | czarno na białym |

Telefon poziomo ma ok. 390 px wysokości. Paski 234–242 px się tam nie mieszczą.

## 3. Sterowanie

Decyzja: mysz, trackpad Maca, rysik i palec na iPadzie oraz telefon mają mieć określone zachowanie. Nie wszystko od razu.

| Gest | Dziś | Docelowo (propozycja) |
| --- | --- | --- |
| Lewy przycisk | zaznacza i przesuwa | bez zmian |
| Prawy przycisk | pionowe menu | koło, w całości na ekranie, bez menu przeglądarki |
| Kółko / dwa palce na trackpadzie | nic na boisku; nad zaznaczonym elementem zmienia jego rozmiar | Decyzja (23.12): samo przewijanie przybliża i oddala do kursora, także nad zaznaczonym elementem. Rozmiar elementu zmienia się z menu i skrótem |
| Szczypanie na trackpadzie, Ctrl/Cmd + kółko | zoom do kursora | bez zmian |
| Spacja + przeciągnięcie | przesuwa widok | bez zmian |
| Przeciągnięcie pustego miejsca | przesuwa widok po przybliżeniu | bez zmian (decyzja 23.12) |
| Alt + kółko | obrót zawodnika | bez zmian |
| Ctrl + klik na Macu | może przyjść jako prawy przycisk | musi otwierać koło |
| Dotknięcie, przytrzymanie, dwa razy | menu elementu / menu boiska | bez zmian |
| Dwa / trzy palce, stuknięcie w puste pole | cofnij / ponów | bez zmian |
| Szczypanie palcami | zoom | bez zmian |
| Rysik | rysuje; w trybie rysika palce nie zostawiają śladu | bez zmian, test na prawdziwym iPadzie |
| „?” w Focusie na dotyku | opis gestów | gesty, nie lista klawiszy |

## 4. Testy przed scaleniem

Każdy PR zmieniający edytor sprawdza swoją funkcję w tej siatce:
- ekrany: 1366×768 mysz, 1194×834 dotyk, 834×1194 dotyk, 390×844 dotyk, 844×390 dotyk;
- na każdym: zwykły widok, Focus, do druku, do druku + Focus;
- dodatkowo jasny motyw oraz EN i ES (najdłuższe napisy).

Lista obowiązkowa:
- [ ] Boisko jest całe widoczne po otwarciu i zamknięciu każdego paska. Wraca ten sam zoom i położenie.
- [ ] Każda para pasków: otwarcie drugiego zamyka pierwszy.
- [ ] PNG i miniatura są takie same przy pasku otwartym, zamkniętym i przy zoomie 140%.
- [ ] Druk: da się edytować, wejść w Focus, wejść w 2,5D, wyeksportować i wrócić do poprzedniego koloru boiska.
- [ ] Druk → odświeżenie i druk → otwarcie innego projektu nie zostawiają mieszanego stanu.
- [ ] 1 krok w 2,5D: grafika, bez odtwarzania. 2 kroki: animacja.
- [ ] Rysowanie, zmiana kroku i cofanie przy otwartym pasku.
- [ ] Zmiana → natychmiastowe otwarcie innego projektu z paska → powrót: nic nie zginęło (niezmiennik 1 z CLAUDE.md).
- [ ] Stary projekt, stary skład i stare ustawienia otwierają się bez strat.
- [ ] Projekt typu ćwiczenie i konspekt: da się wrócić do biblioteki.
- [ ] Obrót iPada z otwartym paskiem oraz klawiatura ekranowa nad polem edycji.
- [ ] Samouczek trafia w istniejące elementy.
- [ ] Limity gościa, Free i Pro bez zmian.
- [ ] Pełne E2E. Testów nie wolno osłabiać: zmieniony test ma w opisie PR stare i nowe zachowanie.

CI uruchamia te testy tylko w Chromium. Safari, Pencil i trackpad wymagają ręcznego sprawdzenia na urządzeniu.
