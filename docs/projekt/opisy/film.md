> Opis przyjętej makiety. Gdy różni się od [zasad projektu](../README.md) albo tabeli różnic w [ekranach](../ekrany.md), wygrywają one.

# Film dopasowany do boiska: wdrożenie (Sonnet)
Makieta: https://claude.ai/artifact/XgMFpfwGkhBQUKJvHZKPm8 (źródło: makieta/project). Zrzuty: zrzuty/. Kod aplikacji bez zmian.
Status: całość zaakceptowana przez Krystiana (25.12, 23:11: „makiety mi pasują”; 23:48: „akceptuję”, po dodaniu Drukuj, pomocy, komunikatów i X w rogu ekranu). Start po pakiecie 1, moment wybiera koordynator.
Post na X w kształcie boiska („Tak, wszędzie”) to decyzja koordynatora, nie słowa Krystiana; łatwa do cofnięcia: w Udostępnij wymusić 16:9.
Numery linii z main d1975b9, sprawdź je przed zmianą. `zrodla/main.js` to rysowanie i zasady z makiety (wzór, nie kod do wklejenia).

## Kolejność (każdy punkt osobny PR do akceptacji)
1. Kadr: `shapeOf` + rozmiary w `exportVideo.ts`, wspólny kadr podglądu i plików, pas na podpis i znak, 2,5D w pionie, GIF 540 i paleta.
2. Okno: „Co zapisać?” w układzie Udostępnij, „Boisko w pliku”, unieważnianie pliku, komunikaty.
3. Tablica i druk: przyciski w 2D i Focusie, „Do druku”, „Wygląd pliku”.
Błąd „Zapisz PDF” bez widocznego komunikatu (część 2.1 uwag) nie jest w tym opisie; komunikat musi być widać w nowym oknie.

## Testy (bez zmiany mają nie przechodzić)
- `shapeOf`: 6 przypadków; okno przeglądarki nie wpływa na kształt.
- Pionowe boisko: MP4 1080x1920, GIF 540x960, podgląd ma te same proporcje; Udostępnij tak samo.
- Obrót lub wygląd w oknie nie zmienia dokumentu tablicy (`changeSeq` bez zmian) i kasuje gotowy plik.
- Tryb do druku: film, GIF i obraz mają białe tło, w 2D i 2,5D.
- E2E: „Zapisz obraz” i „Zapisz film” widoczne w 2D, 2,5D i Focusie na komputerze, iPadzie; „Zapisz” na telefonie.
- Teksty en/pl/es; stare intencje z `showIntent` (pole `portrait`) po logowaniu i płatności nadal działają.

## Zależność: wygląd napisów
Napisy mają mieć spójne zasady i zmienne kolory. Czcionki i kolory napisów w tej makiecie to dzisiejszy stan, NIE projekt do skopiowania. Bierz je z osobnego projektu napisów; stąd tylko miejsce, minimalny rozmiar i czytelność w druku.

## Skąd puste pole (sprawdzone w kodzie, main d1975b9)
- `AnimationShow.tsx:104`: `portrait` startuje od kształtu OKNA (`innerHeight > innerWidth`), nie boiska. Na Macu zawsze 16:9.
- Obraz (l. ~304) też bierze kształt okna. Udostępnij (`prepare`, l. ~352) ma na sztywno `portrait: false`.
- Podgląd rysuje się na całej wolnej scenie, więc nie ma proporcji pliku.
- Przełącznik „Kształt filmu” już jest (`ExportPanel`), ale zmienia tylko kadr, nie boisko.
- PDF ma stronę w proporcjach planszy (`exportUtils.ts exportPDF`); zły jest tylko podgląd.

## Zasada kadru
- Kształt wybiera się z widocznego boiska (orientacja + widok), nie z okna: ten z 16:9, 1:1, 9:16, w którym boisko zajmuje największą część. Całe pion 9:16, całe poziom 16:9, połowa 1:1, pole karne z bramką u góry 16:9, z bramką z boku 9:16. Funkcja `shapeOf` w makiecie, test na 6 przypadków.
- Piksele: 1080x1920, 1920x1080, 1080x1080. GIF: krótszy bok 540 (dziś 432). Sprawdzić wagę GIF-a.
- Jeden kadr dla podglądu, filmu, GIF-a, obrazu i Udostępnij. Podgląd ma dokładnie proporcje pliku, reszta sceny jest ciemna.
- „Boisko w pliku” zastępuje „Kształt filmu”: obraca boisko razem z kadrem, tylko w pliku (kopia dokumentu w `buildShow`), tablica bez zmian. Start: jak na tablicy.
- Zmiana po zrobieniu pliku unieważnia go. Po obróceniu tablicy krótki komunikat z kształtem filmu.

## Podpis, znak, napisy
- Pas pod boiskiem, nic nie leży na liniach. Pion: podpis na środku, znak pod nim od lewej linii. Poziom i kwadrat: podpis od lewej linii, znak przy prawej, podpis zmniejsza się, gdy brak miejsca. Do ustalenia przy wdrożeniu: wyrównanie wybrane w `captionStyle.align`.
- Chmurki i napisy: min. 3,2% krótszego boku. Nie mogą przez to zasłaniać zawodników.
- 2,5D w pionie: słabsze pochylenie (do 0,3), żeby boisko wypełniło wysokość.
- GIF: paleta tylko z ostatniej klatki psuje kolory napisów; pobrać z kilku klatek.

## Układ okna
Podgląd i kolumna obok siebie na komputerze i iPadzie; iPad pionowo z szerokim plikiem: kolumna pod podglądem; telefon z filmem pionowym: przełącznik obok podglądu. „Co zapisać?” ma ten sam układ co Udostępnij.

## Zmienia decyzję z 23.12
Było: film do posta zawsze 16:9, całe boisko. Będzie: całe boisko zostaje, kształt idzie za boiskiem. Teksty `filmPreview`/`picturePreview` (en/pl/es) mówią dziś „16:9”.
Nie sprawdzone: jak X przycina film 9:16 na osi czasu.

## Zapis w 2D i wersja do druku (część 3 uwag, 25.12, 22:59)
- Przyczyny w kodzie: testy-25.12/uwagi-krystiana.md, część 3. `buildShow.ts` nie czyta `isPrintMode`, więc pokaz zawsze jest zielony.
- „Zapisz obraz”, „Zapisz film”, „Udostępnij” stoją w tym samym miejscu paska w 2D i 2,5D, także w Focusie (dziś tam tylko ikona aparatu). Telefon: „Zapisz” i „Udostępnij”. Jeden krok: bez „Zapisz film”.
- „Zapisz obraz” otwiera okno od razu na „Ten krok / Obraz”; „Zapisz film” na „Cały film”, z widokiem takim jak na tablicy.
- „Do druku” to widoczny przycisk na tablicy (dziś klawisz W i panel „Boisko”).
- „Wygląd pliku”: Kolor / Do druku / Czarno-białe, dla filmu, GIF-a, obrazu, PDF-a i Udostępnij, 2D i 2,5D. Start: jak na tablicy. Wybór zmienia tylko plik.
- Do druku = kolory z `printView.ts PRINT_COLORS`, bez cieni i mgły; strefy i strzałki jak `onPaper` w `CanvasElements.tsx`; podpis czarny; znak TMC w wersji `onLight`.
- Czarno-białe (nowe): jedna drużyna czarna z białym numerem, druga biała z czarnym obrysem. Do ustalenia przy wdrożeniu: drużyny 3 i 4, kolorowe strefy i strzałki (odróżniać kreską lub wzorem).

## Wymiary pasa na podpis (z makiety, w % krótszego boku pliku)
- Podpis: zawsze jeden wiersz, wysokość liter (font-size) maks. 7,5%. Dłuższy tekst zmniejsza się, nie zawija.
- Pion: podpis maks. 92% szerokości kadru; pas na podpis ok. 9% + znak TMC ok. 6,8%, razem ok. 15,8%.
- Poziom i kwadrat: pas ok. 9,4%, podpis i znak w jednej linii; podpis ma szerokość boiska minus znak i odstęp.
- Wyższy pas albo drugi wiersz zmniejsza boisko w poziomie i kwadracie, w pionie jest na to zapas.

## Telefon w pionie: pasek z innego projektu
Układ górnego paska i dołu tablicy na telefonie w pionie bierz z telefon.md, nie z planszy „Tablica w 2D, telefon”. Tam: jeden rząd 56 px (menu, nazwa, „Zapisz”, „Udostępnij”); 2,5D, Całe / Połowa / Pole karne, Obróć i Do druku są na dole. Okna „Co zapisać?” i „Udostępnij” na telefonie zostają z tego opisu.

## Drukuj, pomoc i komunikaty (część 4 uwag, 25.12, 23:21) – zaakceptowane przez Krystiana 25.12, 23:48
Strona do przewijania: https://claude.ai/artifact/DqJ4XM8JSrXbKZj8NbH5pW (plik strona/index.html, robi ją zrodla/page.py z makiety). To punkt 4 kolejności, osobny PR po punkcie 3.

### Przycisk „Drukuj”
- Miejsce: górny pasek, między zapisem a Udostępnij, w 2D i 2,5D. Klik od razu robi i pobiera PDF, bez okna. W trakcie przycisk pokazuje „Robię PDF” i nie przyjmuje kolejnych kliknięć.
- PDF: format A4, kierunek jak boisko, jeden krok na stronę. U góry nazwa i „Krok 1 z 3”, na dole podpis kroku. Margines ok. 9 mm. Napisy min. 2,6% krótszego boku obrazu. Dziś `exportPDF` ma stronę wielkości tablicy, bez nazwy i podpisu.
- Wygląd: „Do druku” na start, mała strzałka obok pozwala wybrać „Czarno-białe”. Wybór od razu drukuje i zostaje zapamiętany na urządzeniu. Te same dwa wyglądy co w „Wygląd pliku” i te same funkcje rysowania; wybór zmienia tylko plik, `changeSeq` bez zmian.
- Okno „Co zapisać?”: „PDF do druku” to ten sam plik. Po wybraniu PDF-a wygląd ustawia się na „Do druku”, jeśli był „Kolor”.
- Po zrobieniu: „PDF gotowy, 3 strony A4.” z „Otwórz” (nowa karta z PDF-em; adres blob zwolnić dopiero po zniknięciu komunikatu). Po błędzie: komunikat z „Spróbuj jeszcze raz”.
- Klawisze: dziś ⇧⌘P na tablicy robi PDF, a ⌘P otwiera projekty. To zostaje. W pokazie 2,5D ⌘P i ⇧⌘P robią ten sam PDF zamiast wydruku przeglądarki (stąd rozciągnięte zielone boisko z przyciskami na kartce).
- Najpierw znaleźć przyczynę, czemu „Zapisz PDF” nic nie robi (4.1). Bez tego nowy przycisk też nie zadziała.

### Bez planu Pro
- Kółko z gwiazdką (`ProStarIcon`, tło akcentu) na rogu przycisku widzi tylko osoba bez Pro, tak jak dziś w menu eksportu. Bez Pro nie ma strzałki.
- Klik pokazuje okno: podgląd pierwszej strony z WŁASNEGO boiska, „Do druku” / „Czarno-białe”, „Zobacz plan Pro” i „Zapisz ten krok jako obraz za darmo” (otwiera okno zapisu z tym samym wyglądem). Po zakupie wraca do drukowania przez istniejące `showIntent`.

### Pasek: co się mieści
- Od 1280 px: Biblioteka, Nowa, nazwa, 2D / 2,5D, Szukaj, Zapisz obraz, Zapisz film, Drukuj, Udostępnij, Pomoc, konto, Focus.
- 1024 do 1279 px: jeden „Zapisz” zamiast dwóch, bez „Szukaj” (zostaje ⌘K). Drukuj i Udostępnij z napisem.
- 768 do 1023 px: Drukuj i Udostępnij jako same ikony z `aria-label` i dymkiem, nazwa skraca się pierwsza.
- Telefon w pionie: pasek z telefon-pion bez zmian. „Drukuj” jest w menu, a PDF także w „Zapisz”. Do menu z tamtego opisu trzeba dodać tę pozycję.
- „Zapisz obraz” i „Zapisz film” zastępują menu „Eksport”. Pozostałe formaty (SVG, wszystkie kroki jako obrazy) muszą zostać dostępne w „Co zapisać?”.

### Pomoc
- „?” ma ten sam okrągły przycisk 44 px, tło i pełny kontrast co reszta. Widoczny od 768 px (dziś dopiero w `xl`), na telefonie w menu.

### Komunikaty zamiast fajerwerków
- Usunąć `CelebrationConfetti`, `showCelebration` (`EmptyStateOverlay.tsx`, `BoardPage.tsx`), `confettiDrop` w `index.css` i emoji 🎉 w `ClubWelcomeModal.tsx`. Pustej tablicy z podpowiedziami nie ruszać.
- `ToastHint.tsx`: jeden komunikat naraz, na dole nad paskiem, ze znakiem ✓. Zwykły 4 s, z przyciskiem 8 s (czas stoi, gdy kursor lub fokus jest na nim), błąd zostaje do zamknięcia i ma krzyżyk. `role="status"`, błąd `role="alert"`.
- Warstwa: nad pokazem 2,5D (dziś `--z-toast: 40` jest pod `--z-modal: 50`, więc komunikatu tam nie widać).
- Dotyk łapie tylko komunikat z przyciskiem. Animacja to krótkie pojawienie się, bez ruchu przy `prefers-reduced-motion`.

### Testy (bez zmiany mają nie przechodzić)
- Klik „Drukuj” z Pro: pobrany PDF ma tyle stron ile kroków, format A4, białe tło, w 2D i 2,5D.
- Bez Pro: klik nie pobiera pliku, pokazuje okno Pro.
- Szerokości 1440, 1024, 820, 768: pasek w jednym rzędzie, nic nie wychodzi poza ekran, „?” widoczne.
- Komunikat po zapisie widać w pokazie 2,5D. Dodanie pierwszego elementu nie pokazuje fajerwerków.

## Zamykanie okien (miejsce X w tych oknach zaakceptowane z makietą 25.12, 23:48; „wstecz” w całej aplikacji ma osobną zgodę w wątku o cofaniu)
Obowiązuje cofanie.md, makieta już ją pokazuje. „Co zapisać?”, Udostępnij, okno bez Pro i podgląd PDF-a mają jeden X w prawym górnym rogu EKRANU: środek 34 px od prawej i 28 px od góry, telefon 30 i 28 px. Nigdy na karcie.
- X, Esc i wstecz: jeden krok, do miejsca, skąd okno otwarto (2D albo pokaz). Panel konta lub Pro wewnątrz okna ma w tym miejscu „← Zapis”.
- Zamknięcie w trakcie robienia pliku przerywa je i pokazuje komunikat z „Zacznij jeszcze raz”, z tymi samymi wyborami. Znika po 8 s.
- iPad w pionie z szerokim plikiem: nad podglądem zostaje 60 px na X.
- Górny pasek: w 2,5D X stoi w tym samym punkcie w miejscu Focusa, a na telefonie za „Udostępnij” i bez przycisku menu. Przy otwartym menu na telefonie X zastępuje „Zapisz” i „Udostępnij”. Szczegóły: telefon.md, „Zamykanie i wstecz”.

## Znak TMC i stopka PDF: z innego projektu
Wielkość znaku i adresu oraz stopkę PDF bierz z pdf-znak.md (propozycja: znak 5,2%, adres 3,3% krótszego boku; w makiecie filmu są jeszcze mniejsze). Stąd zostają miejsce i wysokość pasa oraz układ strony A4.
