# Tactical Board na iPadzie · HIGH · #250

Trener ma ustawić dwóch zawodników, piłkę, podanie i ruch, poprawić kierunek i cofnąć ostatnią zmianę bez klawiatury i szukania narzędzi na brzegu ekranu. Podczas testu mierzymy czas, liczbę błędnych gestów i koniecznych powrotów do paska. Powtarzamy w pionie, poziomie i przy linii bocznej.

## Tryb Focus na tablecie

Przy starcie z głównym wskaźnikiem dotykowym i oknem co najmniej 700 × 550 px tablica otwiera się w Focus. Odblokowanie działa do przeładowania strony. Obrót ekranu zachowuje wybór trenera.

- Znak zapytania u góry po lewej otwiera ściągę gestów. Na dole są Cofnij i Ponów.
- Stuknij „Skład · Formacje” albo przeciągnij ten przycisk w górę. Wybierz drużynę, zawodnika z kadry lub zapisanego ustawienia i miejsce na boisku. Zapisany skład lub formacja w pierwszym kroku zastępuje istniejących zawodników drużyny po potwierdzeniu. W kolejnych krokach szybka animacja przemieszcza zawodników do nowego ustawienia. Blokada zawodnika chroni przed taką zamianą.
- „Wyczyść tablicę” na dole panelu wymaga potwierdzenia. Usuwa odblokowane elementy bieżącego kroku. Sprawdź Cofnij, Ponów i zachowanie innych kroków.
- Stuknij kreskę również podczas rysowania, użyj czerwonego kosza i cofnij. Sprawdź cienką linię i marker.
- Stuknij dwa razy zawodnika z wachlarzem, wybierz „Więcej”, potem „Ukryj wizję”. Sprawdź po zapisie i ponownym otwarciu.

## Kontrola numerów w formacjach

Strony odczytujemy z perspektywy drużyny atakującej. W poziomie prawy obrońca czerwonych jest na dole, a niebieskich u góry. Sprawdź też pion i przejście do innej formacji w drugim kroku.

| Ustawienie | Obrona | Pomoc | Atak |
| --- | --- | --- | --- |
| 4-4-2 na starcie i w menu | 3 4 5 2 | 11 8 6 7 | 9 10 |
| 4-3-3 | 3 4 5 2 | 8 6 10 | 11 9 7 |
| 4-4-2 romb | 3 4 5 2 | 6 za parą 8 i 7, przed nimi 10 | 9 11 |
| 4-2-3-1 | 3 4 5 2 | 8 6 za trójką 11 10 7 | 9 |
| 3-5-2 | 4 6 5 | 3 8 10 7 2 | 9 11 |
| 5-3-2 | 3 4 6 5 2 | 8 10 7 | 9 11 |

Bramkarz nosi 1. Przy animacji pełnej jedenastki o unikalnych numerach 1–11 pozycje wynikają z numerów. Przy innych numerach lub inaczej oznaczonym bramkarzu pozostaje dopasowanie według odległości. Wczytanie projektu zachowuje jego numery.

## Audyt i pierwszy prototyp

BoardCanvasSection otacza aktywny CanvasAdapter. Konva rozpoznaje tap i drag zawodnika. PlayerNode otwiera szybką edycję numeru tylko przy dwukliku myszą. Dotychczas useTouchGestures równocześnie wywoływał dopasowanie widoku już przy drugim kontakcie. Zostawiamy dopasowanie przyciskiem. Pan liczymy od początkowego środka obu palców, bo wcześniejsze dodawanie ostatniego przyrostu do pozycji początkowej gubiło część ruchu.

Po teście na iPadzie menu zawodnika układa się w koło z ikonami i podpisami w PL, EN i ES. Przy krawędzi te same przyciski trafiają do dwóch rzędów. Czerwony kosz usuwa zaznaczenie jednym stuknięciem. Poza menu zawodnika kosz pojawia się pod zaznaczeniem lub z boku, omija komunikaty i przyciski powiększenia. Podczas przeciągania znika. Po zaznaczeniu ramką pokazuje liczbę elementów do usunięcia. Elementy zablokowane zostają. Jedno cofnięcie przywraca usunięte elementy.

| Gest | Działanie |
| --- | --- |
| Stuknięcie zawodnika | Menu kołowe z typami strzałek, skalą, kopią, koszem i przyciskiem „Więcej”. Gdy zawodnik ma widoczny wachlarz lub ramiona, stuknij raz po uchwyt obrotu, dwa razy po menu. |
| Przytrzymanie przez 500 ms i puszczenie | Więcej na zawodniku lub menu na trawie. Ruch ponad 10 px anuluje otwarcie. |
| Dwa stuknięcia zawodnika | Menu bez otwierania klawiatury, również w trybie skupienia. Numer zmienisz przez „Więcej”. |
| Dwa stuknięcia wolnego boiska | Do 320 ms i 24 px. Obie drużyny, piłka, prostokąt, elipsa, tekst, pachołek, podanie i tryb rysowania. |
| Przeciągnięcie końca wachlarza | Obrót zawodnika bez zmiany pozycji. |
| Strefa i elipsa | Zaznacz i przeciągnij jasny narożnik ramki. Przeciwległy róg pozostaje na miejscu. |
| Sprzęt | Po zaznaczeniu przeciągnij narożnik, aby zmienić rozmiar, lub zielony uchwyt nad obiektem, aby go obrócić. |
| Przeciągnięcie zawodnika | Dotychczasowy ruch Konva. |
| Ruch, podanie, prowadzenie albo łuk | Początek w środku zawodnika. Przeciągnij lub wskaż cel. Łuk jest podaniem z punktem kontrolnym. Po zatwierdzeniu strzałka jest zaznaczona. |
| Drugi palec podczas szybkiego rysowania lub przerwanie | Porzucenie podglądu bez zapisu. Anuluj wraca do paska. |
| Skala i obrót | Wybierz na pasku zawodnika. Rozstaw palców zmienia rozmiar (40–250%), obrót zmienia kierunek. Odrywając palce zatwierdzasz jeden krok historii. Trzeci palec lub przerwanie anuluje podgląd. |
| Szczypanie i przesuwanie dwoma palcami | Nawigacja widoku poza szybkim rysowaniem, z zachowaniem blokady widoku. |
| Dwa lub trzy palce na pustym boisku | Cofnij lub ponów. Kontakty rozpoczynają się w ciągu 150 ms, kończą do 280 ms i przesuwają maksymalnie o 6 px. Ruch, anulowanie, edycja i panel narzędzi wykluczają cofnięcie. |
| Rysuj | Kolejne kreski i marker do „Gotowe”. Tryb „Tylko rysik” przyjmuje wyłącznie wskaźnik pen na płótnie. Zakończenie kreski dodaje jeden element. |
| Sprzęt | Bramka, manekin, pachołek, drabinka, obręcz, płotek i tyczka. |

## Następne etapy

1. Na fizycznym iPadzie wykonać IPAD_QA.md. Sprawdzić małe obiekty, klawiaturę ekranową, krzywiznę i uchwyty końców. Na telefonie sprawdzić zawijanie paska.
2. Jeden mechanizm rozstrzygania gestów. Po testach ocenić bezpośredni gest na zaznaczeniu bez wyboru trybu. Zablokować zmianę celu do podniesienia wszystkich palców. Jedna operacja historii na gest.
3. Sprawdzić konflikty gestów historii z iPadOS. Zostawić widoczne przyciski. Sprawdzić brak przypadkowego cofania po szczypaniu.
4. Pencil. Sprawdzić pointerType pen na urządzeniu, tryb pisania rysikiem z nawigacją palcem, ignorowanie dłoni, wygładzanie oraz opcjonalne rozpoznawanie kształtów. Dodatkowe gesty zależą od modelu i zdarzeń dostępnych w przeglądarce.
5. Regresja Mac i Windows, zapis i ponowne otwarcie projektu, eksport oraz dłuższa praca na pełnym boisku. Porównać wyniki z dotychczasową wersją.
## Najważniejsze ustalenia

| Priorytet | Problem | Dowód |
| --- | --- | --- |
| **P0** | Akcje duplikowania i usuwania kroku są ukryte przez `opacity-0 group-hover:opacity-100 group-focus-within:opacity-100`. Na dotyku są **niewidoczne, ale nadal klikalne** (14 × 14 px), więc dotknięcie prawej części chipu może przypadkowo zduplikować lub usunąć krok. | `packages/ui/src/SmartBottomBar.tsx:508-525` |
| **P0/P1** | Wszystkie aktywne kontrolki historii (Cofnij/Ponów) mają 28 × 28 px i są oddalone o 2 px. | `packages/ui/src/SmartBottomBar.tsx:368-385` |
| **P1** | Uchwyty zmiany rozmiaru dolnego paska i inspectora mają 8 px grubości, reagują tylko na mysz (`onMouseDown` + `mousemove`) i sygnalizują się wyłącznie przez `group-hover`. Na iPadzie nie da się nimi wygodnie zmienić rozmiaru. | `packages/ui/src/SmartBottomBar.tsx:300-333,343-352`; `packages/ui/src/RightInspector.tsx:1042-1074,1172-1181` |
| **P1** | Podstawowe kontrolki pływające (zoom, wyrównanie tekstu, menu górne, zwijanie inspectora) mają 24–32 px; inspector na iPadzie (≥768 px) używa wersji desktopowej, więc problem dotyczy też tabletu, nie tylko telefonu. | `ZoomWidget.tsx:86-167`, `TextAlignToolbar.tsx:88-125`, `TopBar.tsx:333-344,910-923,1158-1166`, `RightInspector.tsx:1155-1166` |
| **P2** | Wnętrze inspectora jest zbudowane z kompaktowych kontrolek: zakładki ~25 px, wiersze akcji 36 px, suwaki 6 px, próbki kolorów 22 px, przełączniki 40 × 24 px, segmented control ~28 px. | `RightInspector.tsx:281-310,367-378,590-608,646-657,821-842,858-871,929-964,1125-1139,1185-1199`; `primitives.tsx:25-55,112-132,190-201,225-235,255-285` |

Na tablecie przycisk Focus ukrywa panele i blokuje gesty przesuwania i powiększania boiska. Powiększenie zmienisz przyciskami − i + w prawym dolnym rogu. Obiekty i rysowanie pozostają aktywne. Odblokuj przywraca menu i wcześniejszy stan blokady.
