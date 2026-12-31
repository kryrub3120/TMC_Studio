# Zasady edytora — uzgodnione z Krystianem

Wartości ogólne: `AGENTS.md` §0. Tu są konkretne decyzje o edytorze (stan 2026-12-23).
To cel przebudowy, **nie opis obecnego kodu** — część nie jest jeszcze wdrożona.
Nowa decyzja = dopisz tutaj w tym samym PR.

## Zdecydowane

- Boisko zawsze wyeksponowane.
- `V` robi to samo co przycisk „Wzrok” (włącza i wyłącza), a przycisk pokazuje ten skrót.
- Prawy przycisk myszy otwiera menu radialne jak na iPadzie, nie pionową listę.
- Jeśli skład to kafelki z koszulkami, układają się poziomo, nie pionowo.
- Kółko myszy i dwa palce na gładziku przybliżają i oddalają, płynnie i do kursora (potwierdzone 27.12); boisko
  przesuwa się, przeciągając puste miejsce. Po oddaleniu boisko zostaje na środku.
- Czas kroku: wspólny dla wszystkich albo własny jednego kroku (czas ruchu, który do niego prowadzi; pierwszy krok go nie ma). Obowiązuje w odtwarzaniu, filmie, GIF-ie i w linku; „Jak wszystkie” go zdejmuje. Zmiana czasu nie wchodzi w „Cofnij”, tak jak wspólny czas.
- 2,5D: jedna klatka = grafika (bez „Play again”), animacja od dwóch klatek.
- 2,5D pokazuje całe wybrane boisko; kamera nie robi sama zbliżenia bez możliwości oddalenia.
- Nazwa zawodnika jest zawsze nad pionkami; gdy miejsce pod nim jest zajęte, przechodzi na bok, potem nad (2D i 2,5D).
- Zapis z pokazu: najpierw zakres (cały film, ten krok, wszystkie kroki), potem format; 2,5D w Pro.
- Film, GIF, obraz i post mają kształt widocznego boiska (16:9, 1:1, 9:16), nie okna; podgląd ma proporcje pliku, a podpis i znak stoją w pasie pod boiskiem.
- „Boisko w pliku” obraca boisko tylko w pliku i podglądzie (ten sam obrót co klawisz `O`, `utils/turnPitch.ts`); dokumentu nie zmienia.
- Każda zmiana sprawdzana na komputerze, telefonie, iPadzie i w trybie do druku.
- Biblioteka, skład, ćwiczenie, konspekt i ustawienia: łatwe do klikania, nowoczesne na iPada i komputer.
- W konspekcie datę wybiera się z kalendarza, domyślnie dziś albo jutro.
- Wąskie okno na komputerze (768–1023 px) ma lewe menu jak iPad, a nie menu narzędzi w górnym pasku.
- Lewe menu: „Grafiki”, „Ćwiczenia” i „Konspekty” rozwijają na dole swoje listy, „Biblioteka” pokazuje wszystko.
  Pierwszy kafelek zakłada nowy. Przy konspektach jest kalendarz: dzień z konspektem go otwiera, pusty zakłada nowy.
  Przy otwartej liście: `1` `2` `3` grafiki, ćwiczenia, konspekty; `N` nowy; `K` kalendarz. `⇧T` otwiera konspekt na pasku.
  Gość nie ma list: u niego „Ćwiczenia” i „Konspekty” otwierają od razu pasek.
- Pasek konspektu: nazwa i termin stale po lewej (`⇧W`). Nazwa nie zawiera daty, a data wpisana w nazwę trafia do
  kalendarza. Wybór wolnego dnia przenosi otwarty konspekt („Cofnij”); przy zajętym dniu pyta „Otwórz tamten / Zostaw”.
- „Cały konspekt” (`⇧F`) to lista w miejscu boiska z tym samym paskiem i panelem; telefon ma konspekt na cały ekran.
  Stara strona konspektu została tylko dla telefonu trzymanego poziomo.
  Obok sumy minut stan zapisu, przy błędzie „Ponów”.

- Górny pasek po prawej: Szukaj, Eksport, Udostępnij, pomoc, konto, Focus. Język, motyw i skróty są pod awatarem.
- Ławki składu nie ma. Skład i Formacje nie powtarzają się: na szerokim ekranie tylko w lewym menu, w Focusie na dole.
- Biblioteka: typ widać na miniaturze. Kliknięcie zawsze otwiera boisko (ćwiczenie i konspekt z paskiem pod nim), a formularz
  to „Szczegóły” w menu karty. Telefon i iPad pionowo zostają przy formularzu, bo nie mają tam tego paska.
- „Do druku” to wygląd boiska: nie zmienia kolorów pasków ani reszty aplikacji (od tego jest jasny motyw).
- Na komputerze każdy włączony efekt ma własną chmurkę i stoją obok siebie; na iPadzie i telefonie jedna naraz.
- Napisy na boisku (makieta B, 26.12): dwie czcionki (Anton tylko w Podpisie, wielkimi literami; Barlow Condensed
  w reszcie, także w numerach). Tło mówi, kto mówi: trener = granatowe z paskiem w kolorze podpisu (domyślnie żółtym),
  zawodnik (Dymek, Myśl) = białe, opis (Detal, nazwy) = granatowe bez paska. Do druku: białe, czarne litery i ramka.
  Napis o zmienionych ręcznie kolorach zostaje przy swoich. Klawisz `T` i przycisk „Tekst” wyglądają tak samo.
- Trener zmienia tylko swoje napisy (Podpis, Caption/Text): kolor znacznika, tło i wielkość, dla wszystkich albo jednego.
  Słowa zawodnika są białe, detale granatowe; czcionek się nie wybiera. „Zapamiętaj” dotyczy tylko nowych projektów.
- Napis (Caption, Text) wpisuje się tam, gdzie będzie widać; na tablecie to jedna linia z „Gotowe” tuż nad klawiaturą, a kolory i miejsce otwiera „Wygląd”; na telefonie pole jest u góry.

- Znak TMC Studio z adresem jest na każdym pliku i każdej stronie PDF, w każdym planie; stoi pod boiskiem, nie na nim. PDF to A4.

## Nowy układ edytora (zatwierdzony z makiety, 23.12)

- Jeden edytor: widok zwykły wygląda i działa jak Focus, a Focus tylko chowa belki (ten sam dolny pasek).
- Dolny pasek: od 768 px jeden dla edytora i Focusa (w edytorze pod boiskiem, w Focusie na nim). Samouczek ma jeszcze stary
  pasek (`SmartBottomBar`).
- Telefon (makieta „Telefon w pionie”, 26.12): dwa rzędy na dole (`PhoneBar`): kroki z „− / Ruch +” i narzędzia.
  Narzędzie z własnymi opcjami otwiera się w rzędzie narzędzi; dotknięcie aktywnego kroku pokazuje jego opcje.
  Usunięcie ruchu zawsze pyta. Telefon poziomo: oba rzędy obok siebie, a u góry ten sam pasek co w pionie, także od 768 px szerokości. „Odtwórz” rusza animację na płaskim boisku; 2,5D ma własny przełącznik.
- Telefon w pionie u góry: jeden rząd (`PhoneTopBar`), pozostałe działania w menu; X, Esc i wstecz zamykają menu i rząd narzędzi.
- Kolejność wdrożenia: najpierw paski składu, biblioteki, konspektu i panel konta; potem wspólny układ, menu radialne
  i jasny druk.

## Sterowanie: mysz, gładzik, dotyk, rysik, telefon

Zasada (Krystian, 23.12): każde urządzenie pracuje inaczej i każde ma być przemyślane. Nie wszystko wdrażamy od razu,
ale przy każdej zmianie interakcji wiemy, co robi na każdym z nich, i nie psujemy tego, co działa.
Zmieniasz gest, klik lub skrót = popraw tabelę w tym samym PR.

„Dziś” spisane z kodu (`main`), **nie sprawdzone na sprzęcie**. „Docelowo” to **propozycja**, dopóki nie ma jej wyżej w „Zdecydowane”.

| Gest | Dziś | Docelowo (propozycja) |
| --- | --- | --- |
| Lewy przycisk | zaznacza i przesuwa; niczego nie otwiera, także w Focusie; dwa razy: numer albo treść napisu | bez zmian |
| Dotknięcie zawodnika | koło od pierwszego razu, także z włączonym Wzrokiem i Rękami; obrót: uchwyt na końcu stożka, także przy otwartym kole (koło zostawia w tę stronę otwór) | wdrożone |
| Klik w aktywny krok (mysz, iPad) | pierwszy wybiera, drugi szybki otwiera podpis; telefon: opcje kroku | wdrożone |
| Drugie dotknięcie w 0,35 s w to samo miejsce | nic nie robi, jeśli pod palcem jest już inny przycisk | wdrożone |
| Prawy przycisk | koło (menu radialne) dla każdego elementu i pustego boiska, także w druku | wdrożone |
| Kółko / dwa palce na trackpadzie | przybliża i oddala do kursora, także nad zaznaczonym elementem; rozmiar zmienia się z koła (Skala) i `Alt+⌘/Ctrl +/−` | do sprawdzenia na Macu |
| Szczypanie na trackpadzie, Ctrl/Cmd + kółko | zoom do kursora | do sprawdzenia na Macu (Chrome i Safari) |
| Spacja + przeciągnięcie | przesuwa widok | bez zmian |
| Alt + kółko | obrót zawodnika | bez zmian |
| Ctrl + klik na Macu | otwiera koło (do sprawdzenia na Macu) | bez zmian |
| Dotknięcie, przytrzymanie, dwa razy | dotknięcie zawodnika i dwa razy w boisko: koło; przytrzymanie dowolnego elementu: koło | bez zmian |
| Dwa / trzy palce, stuknięcie w puste pole | cofnij / ponów | bez zmian |
| Szczypanie palcami | zoom | bez zmian |
| Rysik | rysuje; w trybie rysika palce nie zostawiają śladu | bez zmian, test na prawdziwym iPadzie |
| „?” w Focusie na dotyku | opis gestów | gesty, nie lista klawiszy |
| Lewy + przeciągnięcie po pustym boisku | ramka zaznaczenia, a po powiększeniu przesuwanie widoku (z `Shift` ramka) | bez zmian |
| `⌘` / `Ctrl` / `Shift` + klik | dodaje do zaznaczenia | bez zmian |
| Klik / dotknięcie linii obrysu | zaznacza obrys: „Usuń obrys” obok, także `Del` | bez zmian |
| Dwuklik | na zawodniku numer; na elemencie właściwości; kończy strefę wielokątną | bez zmian |
| Palec obok zawodnika (telefon, tablet) | łapie najbliższego w zasięgu 24 px | wdrożone |
| Przeciągnięcie zaznaczonej grupy palcem | przesuwa całą grupę, jedno „cofnij” | wdrożone |
| Kółka w rogu boiska (telefon, tablet) | górne obraca boisko, kłódka blokuje obrót przy przekręceniu urządzenia; tylko widok, pamiętane na urządzeniu | wdrożone |
| 2,5D (telefon, tablet) | stoi w miejscu boiska, paski zostają; dotknięcie narzędzia zamyka 2,5D | wdrożone |
| iPad i tablet z Androidem (od 600 px szerokości i 500 px wysokości) | jeden zestaw pasków; w Focusie zostają, z menu ☰ i „Focus ✕” | wdrożone |
| Telefon | te same gesty dotykowe; Focus nie włącza się sam | najpierw oglądanie, pokazywanie i eksport; rysowanie nie jest priorytetem |
| Gesty Safari na Macu | w kodzie nie ma obsługi | ustalić |

## Współistnienie pasków i paneli

„Decyzja” = powiedział to Krystian. „Propozycja” = zasada techniczna, Krystian jej jeszcze nie zatwierdził.

Decyzja: boisko jest najważniejsze i zawsze wyeksponowane. Prawy przycisk = menu radialne, bez pionowych list.
Decyzja: Focus to ten sam edytor bez belek.

Propozycja:
1. Na dole jest jedno miejsce i jeden otwarty pasek: biblioteka, skład, formacje, ćwiczenie, konspekt, Widok (oraz skróty i pomoc, jeśli wygra wersja na dole).
2. Jeden stan w `useUIStore`, np. `bottomStrip: 'library' | 'squad' | 'forms' | 'exercise' | 'session' | 'view' | null`. Bez osobnych stanów, które zamykają się parami.
   **Wyjątek:** otwarta sesja treningowa ma własny stan (`useUIStore.session`: id sesji i wybranego ćwiczenia) i panel
   z prawej. Dolne paski jej nie zamykają; biblioteka chowa panel na czas przeglądania.
3. Otwarcie paska zamyka poprzedni. Krzyżyk i Esc zamykają pasek i przywracają zwykły dół. Esc zamyka najpierw koło, potem pasek, potem zaznaczenie.
4. Dolny pasek pod spodem zostaje zamontowany, ale nie przyjmuje kliknięć ani fokusu klawiatury. Cofnij i Ponów są dostępne także przy otwartym pasku.
5. Panel konta z prawej może być otwarty razem z paskiem na dole tylko od 1280 px. Węziej otwarcie jednego zamyka drugi. Inspektor i panel konta nigdy razem.
6. Wejście w 2,5D zamyka paski. Wyjście wraca do tego samego kroku i zaznaczenia.
7. Focus nie zmienia dokumentu, kroku, zaznaczenia ani otwartego paska.
8. Pasek nigdy nie zmienia tego, co trafia do eksportu ani do miniatury projektu.

## Ekrany (propozycja)

| Funkcja | Komputer (od 1024, mysz) | iPad poziomo | iPad pionowo (768–1023) | Telefon (do 767) | Do druku |
| --- | --- | --- | --- | --- | --- |
| Główne zadanie | pełna praca | pełna praca palcem i rysikiem | pełna praca palcem i rysikiem | obejrzeć, pokazać, wyeksportować, czasem przesunąć | to samo co na danym ekranie |
| Ikony po lewej | tak | tak, znikają w Focusie | nie ma miejsca: te same wejścia w belce albo w dole Focusa | nie | tak, jasne |
| Biblioteka | pasek pod boiskiem | pasek | pasek | pełny ekran, jak dziś | jak na danym ekranie |
| Skład i formacje | pasek | pasek | pasek w Focusie | obecne okno | jak na danym ekranie |
| Ćwiczenie i konspekt | cienki pasek | cienki pasek | cienki pasek | ćwiczenie: podgląd i PDF; konspekt: cały ekran, z układaniem | jak na danym ekranie |
| Konto i ustawienia | panel z prawej | panel z prawej | panel nad boiskiem | pełny ekran | jak na danym ekranie |
| Menu elementu | koło pod prawym przyciskiem | koło po dotknięciu | koło po dotknięciu | koło albo zwarta siatka przy krawędzi | musi działać |
| Focus | przycisk i F | przycisk, domyślnie włączony | przycisk, domyślnie włączony | przycisk widoczny (dziś go brak) | paski zostają |
| 2,5D | tak, 1 krok = grafika | tak | tak | tak, pokaz i szybki zapis | wejście musi zostać |
| Eksport | menu | menu | menu | menu mieszczące się na ekranie, udostępnianie | czarno na białym |

Telefon poziomo ma ok. 390 px wysokości. Paski 234–242 px się tam nie mieszczą.

## Testy przed scaleniem zmian w edytorze (propozycja)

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

## Kosz, „Dodaj na tablicę” i wyczyszczenie kroku (27.12, zatwierdzone z makiety)

- „Dodaj na tablicę” stoi na dole lewego paska. Przy Bibliotece, Grafikach, Ćwiczeniach i Sesjach znika razem z panelem; przy pasku ćwiczenia zostaje, bo trener wtedy rysuje. Focus i telefon bez zmian.
- „Wyczyść krok” (menu kroków, telefon w rzędzie kroków, Shift+C) pyta, czyści tylko ten krok i da się cofnąć.
- Usunięcie projektu pyta, przenosi do kosza na 7 dni i pokazuje „Cofnij”. Kosz: obok „+ Nowe” na liście, na telefonie na końcu pełnej listy. „Usuń na zawsze” i „Opróżnij kosz” pytają.
- Do projektu w koszu nic się nie zapisuje. Praca nad otwartą, usuniętą tablicą zapisuje się jako nowy projekt.
- Przywrócona sesja na zajęty dzień pyta o inny. Na darmowym koncie przy komplecie przywrócenie pokazuje okno limitu.
- Mysz i dotyk tak samo (przyciski co najmniej 44 px); kosz nie ma skrótu klawiszowego.

## Koło (menu radialne)

- Maks. 7 pozycji dookoła, na dole jeden przycisk: kosz przy elemencie, × przy pustym polu, strzałka w podmenu.
- Koło zawodnika z włączonym Wzrokiem ma otwór w stronę stożka i nic w nim nie łapie dotyku.
- Na pierwszym poziomie zawodnika: Ruch, Podanie, Prowadź, Łuk, Wzrok, Skala, Więcej; „Kopia” jest w „Więcej”.
- Zawsze w całości na boisku; odsunięte od elementu pokazuje w środku jego numer lub nazwę.
- Klawisze 1–7, strzałki i Esc. Skróty `⌘/Ctrl+C`, `⌘/Ctrl+D`, `Shift+L`, `Del` i reszta działają jak dotąd.
