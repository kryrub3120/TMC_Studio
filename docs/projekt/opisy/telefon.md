> Opis przyjętej makiety. Gdy różni się od [zasad projektu](../README.md) albo tabeli różnic w [ekranach](../ekrany.md), wygrywają one.

# Animacja na telefonie w pionie: wdrożenie (Sonnet)
Makieta (klikalna): https://claude.ai/artifact/FbbTLF3SxsykKQGHU6bo99, źródło w `makieta/project`, zrzuty w `zrzuty/`. `zrodla/main.js` to logika makiety, wzór zachowania, nie kod do wklejenia.
Wszystkie ekrany na jednej stronie do przewijania: https://claude.ai/artifact/ML5En2qKtGupPeSBjkzoyi (źródło `strona/index.html`, generator `zrodla/strona.py`).
Status: układ zaakceptowany przez Krystiana 25.12.2026 („Tak to wygląda ok wszystko”) z poprawką: widoczne usuwanie ruchu i pytanie przed usunięciem (jest już w makiecie i poniżej). „Drukuj” ma zgodę Krystiana (z wątku o filmie). Zasada cofania też ma zgodę (25.12, 23:56, „Tak, strzałka z nazwą”). Kod aplikacji bez zmian. Stan kodu: main 0c26487, 25.12.2026.
Zakres: telefon do 767 px. iPad i komputer bez zmian. Górny pasek uzgodniony z wątkiem o filmie (jego opis: `film.md`).

## Przyczyna dzisiejszego błędu
`SmartBottomBar.tsx`: cofnij, ponów, „Pokaz 2,5D” i „Udostępnij” mają stałą szerokość, a pasek kroków dostaje resztę: 8 px przy 390, 19 przy 412, 37 przy 430. Górny pasek ma 93 px w dwóch rzędach, a ramka z zoomem i „Widok” leży na boisku.

## Układ w pionie
| Miejsce | Wysokość | Zawartość |
| --- | --- | --- |
| Góra | 56 px, jeden rząd | menu, nazwa (wielokropek) ze stanem zapisu pod nią, „Zapisz”, „Udostępnij” |
| Boisko | cała reszta | trawa do krawędzi, bez ramek i pływających przycisków |
| Kroki | 54 px | Odtwórz, przewijane kroki, przypięty przycisk „− | Ruch +” |
| Narzędzia | 52 px | Cofnij, Ponów, Dodaj, Efekty, Boisko, 2,5D |

Dół razem ok. 128 px plus `env(safe-area-inset-bottom)`. Wysokość liczyć od widocznego okna (`dvh` / `useViewportSync`), bo Safari z paskami zostawia ok. 664 px.
Stopka z wersją i linkami oraz uchwyt zmiany wysokości i zwijanie paska znikają na telefonie. Linki prawne i wersja: do „Konto i ustawienia” (sprawdzić, czy już tam są).

## Kroki
- Pasek kroków ma zawsze min. 2 widoczne kroki, aktywny jest przewinięty tak, żeby sąsiedzi byli w zasięgu. Przyciski 44 na 48 px, aktywny 64 px z trzema kropkami.
- Dotknięcie innego kroku: przejście. Dotknięcie aktywnego: jego opcje w miejscu narzędzi: Powiel, Podpis, czas, tempo, Pętla, Usuń. To te same akcje co `StepOptions.tsx`, `CaptionForm` i `confirmRemoveMove`. Czas otwiera istniejący `StepDuration` (makieta tylko przełącza wartości).
- Zmiana kolejności kroków: dziś przeciąganie myszą albo Alt+strzałki, na dotyku nie ma jej w makiecie. Nie obiecywać, osobne zadanie.
- „Ruch +” = dzisiejsze `addStep` (kopia bieżącego, wstawiona za nim) i krótki komunikat „Krok N: przesuń zawodników i piłkę”. Limity gościa i Free bez zmian.
- Minus obok „Ruch +” (jeden wspólny przycisk, jak `.coach-moves` w `MotionBar.tsx`: `motion-remove` i `motion-add`) usuwa bieżący krok. Przy 1 kroku go nie ma. Pole dotyku minusa min. 44 px.
- Przed usunięciem zawsze pytanie, z minusa i z „Usuń” w opcjach kroku: istniejące `confirmRemoveMove` (`app/board/removeMove.ts`), nie nowe okno. „Usunąć ruch N?”, „Ustawienie zawodników z tego kroku zniknie. Tego nie da się cofnąć.”, „Anuluj” i czerwone „Usuń ruch”. Po usunięciu komunikat „Ruch N usunięty”.
- Dzisiejsze teksty `focusSettings.warning` i `focusSettings.remove` mówią „krok”, a przycisk „Ruch”. Ujednolić na „ruch” w PL, EN i ES (zmienia to też komputer).
- ES: „Movimiento” z minusem jest za długie przy 360 px. Dać krótszą etykietę na telefonie (np. „Mov.”), pełna nazwa w aria-label.
- Przy 1 kroku: Odtwórz nieaktywne, wyróżnione „Ruch +”, bez minusa, i podpowiedź w pustym miejscu paska.
- Odtwarzanie: linia postępu nad paskiem (`subscribeToProgress`), dotknięcie boiska zatrzymuje.

## Narzędzia
- Jedno miejsce: Dodaj, Efekty, Boisko i opcje kroku zastępują rząd narzędzi, mają tę samą wysokość i krzyżyk. Boisko nie zmienia rozmiaru. Jeden stan zgodny z `bottomStrip`; kroki i Odtwórz zawsze widoczne.
- Dodaj: Swoi, Rywale, Piłka, Strzałka, Strefa, Sprzęt. Efekty: Ręce, Wzrok, Obrys, Obszar, Tekst, Podpis (akcje z `MotionBar`). Drugi poziom (rodzaj strzałki, kolor obrysu) otwiera dzisiejsze panele nad paskiem.
- Boisko: Całe, Połowa, Karne, Obróć, Druk, Widok. Przy włączonym druku kafelek Boisko jest zaznaczony i ma ikonę drukarki, więc widać go bez otwierania.
- 2,5D: włącza istniejący pokaz. W makiecie to tylko uproszczony widok.
- Koło zawodnika bez zmian (`RadialMenu`), działa jako drugi sposób.

## Boisko i gesty
- Nowa tablica utworzona na telefonie w pionie startuje z boiskiem pionowym. Projekt już zapisany w poziomie otwiera się bez zmian, a „Obróć” to dzisiejsze `rotatePitch`, które obraca dokument. To zastępuje wcześniejszą propozycję „pionowo tylko w widoku”: film bierze kształt z boiska, więc widok i plik muszą się zgadzać. Uwaga: obrócenie telefonu nie obraca boiska.
- Przeciąganie: wokół zawodnika pierścień 60 px i jego numer nad palcem (przy górnej krawędzi pod palcem). Zasięg złapania 26 px jak w `pickPlayer.ts`. To nowe, tylko dotyk.
- Ślad z poprzedniego kroku: użyć istniejącego `RunTrails`, puste kółko oznacza poprzednie miejsce.
- Zoom szczypaniem. Zamiast ramki z zoomem, tylko po przybliżeniu, przycisk „Całe boisko”. Blokada widoku (kłódka) nie ma miejsca w makiecie: przenieść do „Widok”.
- Komunikaty pokazują się na dole boiska, nad paskiem, i nie przechwytują dotyku. Tam też trafia komunikat o kształcie lub wyglądzie pliku.

## Menu (trzy kreski)
Biblioteka, Nowa animacja, Konspekt, Dodaj do konspektu, Drukuj, Skład, Formacje, Focus, Pomoc, Konto i ustawienia. „Eksport” zastępuje „Zapisz” z projektu filmu; dopóki tamto okno nie jest wdrożone, „Zapisz” otwiera dzisiejsze menu eksportu. Focus chowa tylko górny pasek, wyjście pastylką „Focus ×” w rogu.
Błąd zapisu i brak sieci muszą być widoczne pod nazwą. Gość: sprawdzić, co dziś pokazuje stan zapisu, i nie pisać „Zapisane w chmurze”.

„Drukuj” ma zgodę Krystiana (25.12, wątek o filmie), dodać razem z drukiem z tamtego wdrożenia. Zachowanie, PDF i okno bez Pro: `film.md`, „Drukuj, pomoc i komunikaty”. Kółko z gwiazdką (`ProStarIcon`) widzi tylko osoba bez Pro. W menu nie ma strzałki wyboru wyglądu: na telefonie „Czarno-białe” wybiera się w „Zapisz”. Test: z Pro pobiera się PDF, bez Pro otwiera się okno planu i nic się nie pobiera.

Konspekt z menu otwiera się na cały ekran i nie zajmuje rzędów kroków ani narzędzi. Powrót przywraca ten sam krok i zaznaczenie. Projektuje go osobny wątek.

## Zamykanie i wstecz
Zasada, wymiary i mechanizm: `cofanie.md` (ZATWIERDZONE przez Krystiana 25.12.2026, 23:56). Mechanizm wstecz i wspólny `CloseButton` robi wątek od cofania; tu tylko miejsca na telefonie. Makieta to pokazuje:
- Pokaz 2,5D (inny ekran): „← Tablica” w prawym górnym rogu, 48 px, prawa krawędź 6 px od brzegu, środek 28 px od góry. Menu znika, a „Zapisz” i „Udostępnij” schodzą na dół w miejsce rzędu narzędzi. Tak samo inne pełne ekrany (zapis, udostępnij, konspekt, konto, biblioteka).
- Menu: X 48x48 (ikona 22 px) w tym samym rogu, środek 30 px od prawej i 28 px od góry plus safe area, zastępuje „Zapisz” i „Udostępnij”.
- Rząd narzędzi zastąpiony przez Dodaj, Efekty, Boisko lub opcje kroku: X 48x48 po prawej, środek 30 px od prawej, w środku wysokości rzędu.
- Focus: pastylka „Focus ×” 48 px, sam × w tym samym punkcie rogu.
- Wstecz, X i Esc zamykają ostatnio otwartą rzecz, na tablicy wstecz raz pyta o wyjście. Makieta tego nie robi, ma tylko X.
- „Wróć do Rondopedii” w menu: tylko dla kogoś, kto przyszedł z biblioteki (w makiecie widoczne zawsze). Strzałki „←” w górnym pasku nie ma.

## Telefon w poziomie
Górny pasek 56 px (X w tym samym miejscu co w pionie) z pełnym „Zapisane”, dół 64 px w jednym rzędzie: kroki po lewej, narzędzia po prawej.

## Języki
Zmierzone w Interze/Arialu: przy 360 px kafelek ma 56 px, a z krzyżykiem 48 px. Za długie są EN: Equipment (62), Opponent (58), Duplicate (55); ES: Duplicar (49), Leyenda (49). Potrzebne krótkie etykiety (np. Gear, Rivals, Copy), a pełna nazwa w `aria-label`. „Compartir” i „+ Movimiento” się mieszczą, przy 360 px zostają wtedy ok. 3 kroki.

## Testy (dziś mają nie przechodzić)
- Usuwanie: minus otwiera pytanie, „Anuluj” zostawia tyle samo kroków, „Usuń ruch” usuwa właśnie bieżący; ponowne otwarcie działa; przy 1 kroku minusa nie ma.
- 360x640, 390x664, 390x844, 430x932: pasek kroków ma min. 120 px, „− | Ruch +” i Odtwórz są w całości na ekranie, nic nie przewija się w poziomie.
- Dotykiem: dodaj krok, przesuń zawodnika, wróć do kroku 1 (stara pozycja), krok 2 (nowa), odtwórz. Po odświeżeniu to samo (niezmiennik 1 z `CLAUDE.md`).
- 7 kroków: aktywny widoczny po każdym przejściu i po odtworzeniu.
- Górny pasek ma jeden rząd w PL, EN i ES, z długą nazwą projektu.
- Otwarcie każdego panelu nie zmienia rozmiaru boiska ani zoomu.
- Druk, 2,5D, Focus, jasny motyw, 844x390.
- Testy, których to dotknie: `touch-phone`, `responsive`, `touch-dock-fit`, `touch-toolbar-tap`, `animation-steps`, `quick-animation`, `share-post`, `topbar-project-name`, `cookie-banner-mobile`. Samouczek na telefonie używa starego paska (`data-tour="timeline"`).
- Ręcznie: prawdziwy iPhone w Safari i Android w Chrome.

## Proponowany podział
1. Dół (kroki i narzędzia) i usunięcie ramki z zoomem. To naprawia błąd, może wejść samo.
2. Górny pasek i menu.
3. Pionowy start na telefonie, pierścień i numer przy przeciąganiu.

## Czego makieta nie robi
Piłka, strzałki, strefy, sprzęt, Podpis, Widok, menu i pozycje koła poza koszem są tylko przyciskami. Efekty zaznaczają się, ale nic nie rysują. Napisy na boisku należą do osobnego projektu napisów. Nie sprawdzone na prawdziwym telefonie.
