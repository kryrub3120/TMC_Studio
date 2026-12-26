# Ekrany, uwagi i decyzje

> Plik robi `node docs/projekt/generuj.mjs` z `strona/dane.js`. Nie zmieniaj go ręcznie.

Stan na 26 grudnia 2026, 15:00.

## Tablica

| Ekran | Stan | PR | Ustalenie |
| --- | --- | --- | --- |
| Tablica 2D | w robocie | #395 | Zostaje układ, zmienia się górny pasek. Na komputerze „Eksport” zastąpią dwa przyciski: „Obraz / PDF” i „Film”. Telefon dostaje jeden rząd z menu i boisko od krawędzi do krawędzi. Przyciski zapisu na komputerze nie mają jeszcze PR. |
| Menu na telefonie | w robocie | #395 | Trzy kreski otwierają wszystko, co na komputerze jest z boku i u góry. „Wróć do Rondopedii” ma ikonę drzwi i widzi je tylko ten, kto stamtąd przyszedł. „Dodaj do konspektu” dojdzie razem z konspektem na telefonie. |
| Kroki animacji | na stronie | #383 | „Ruch +” dodaje krok, „−” usuwa go po pytaniu. Na telefonie kroki mają własny rząd nad narzędziami. |
| Dodaj i Boisko | w robocie | #401 | Panele przechodzą z lewej na prawą stronę, żeby X był tam, gdzie wszędzie. Na telefonie zastępują rząd narzędzi i to już działa. |
| Koło pod prawym przyciskiem | na stronie | – | To samo koło na każdym urządzeniu: prawy przycisk na komputerze, dotknięcie na iPadzie i telefonie. |
| Telefon: koło przy krawędzi i jasny motyw | w robocie | – | Koło odsuwa się od brzegu, żeby żadna pozycja nie była ucięta. W jasnym motywie jasne są paski, boisko zostaje zielone. Nie ma jeszcze PR. Wejdzie po górnym pasku telefonu. |
| Napisy i ich kolory | na stronie | #387, #396, #405 | Kolor, tło i wielkość dla wszystkich napisów albo tylko dla jednego. Panel otwiera kolorowa kropka w pasku tekstu. Prawy klik ma też zmieniać styl napisu: poprawka jest w PR 405 i czeka na scalenie. |
| Boisko do druku | na stronie | – | Białe boisko i czarne linie, a paski aplikacji zostają bez zmian. Włącza je klawisz W albo panel „Boisko”. |
| Focus | w robocie | #401 | Ten sam edytor bez belek. Aparat dostaje napis „Obraz / PDF”, a wyjście to zawsze pastylka „Focus ×” w prawym górnym rogu. Napis przy aparacie nie ma jeszcze PR. Na makiecie jest jeszcze stare „Exit Focus”, obowiązuje „Focus ×”. |
| Skład i formacje | w robocie | #401 | Pasek pod boiskiem z drużynami, strojem i zawodnikami. Układ zostaje, X przechodzi na górę paska. |

## Biblioteka i trening

| Ekran | Stan | PR | Ustalenie |
| --- | --- | --- | --- |
| Biblioteka | na stronie | #386 | Wszystkie projekty pod boiskiem, typ widać na miniaturze. Kliknięcie od razu otwiera projekt. |
| Lista konspektów i kalendarz | w robocie | #386, #400 | Na komputerze i iPadzie działa: dzień z konspektem otwiera go, pusty zakłada nowy. Na telefonie lista ma zająć cały ekran. |
| Pasek ćwiczenia | na stronie | – | Czas, liczba zawodników, „Dodaj do konspektu” i PDF pod boiskiem. |
| Konspekt: nazwa i termin | w robocie | #386, #400 | Nazwa, data, suma minut i stan zapisu są stale na dole. Na telefonie nazwa i termin dostaną cały ekran. |
| Dodaj ćwiczenie | w robocie | #400 | Małe okienko zmienia się w panel z prawej. Szuka po nazwie, kategorii i folderze, a boisko zostaje całe widoczne. |
| Więcej o treningu | w robocie | #400 | Panel na całą wysokość, bez przewijania na laptopie. iPad w pionie ma go pod boiskiem. |
| Cały konspekt | w robocie | #400 | Lista ćwiczeń staje w miejscu boiska, a dolny pasek i panel zostają na swoich miejscach. Zastępuje dzisiejszą osobną stronę. |

## Pokaz, zapis i udostępnianie

| Ekran | Stan | PR | Ustalenie |
| --- | --- | --- | --- |
| Pokaz 2,5D | w robocie | #401 | Pokaz zostaje bez zmian, a zamiast X pojawia się „← Tablica” w prawym górnym rogu. Na telefonie „Zapisz” i „Udostępnij” schodzą na dół. Dolny rząd na telefonie nie jest częścią PR 395. |
| Co zapisać? | w robocie | – | Najpierw wybierasz plik, potem kroki. Sześć rodzajów jest zawsze w tej samej kolejności, a PDF działa też dla jednego kroku. Zaakceptowane dziś. PR jeszcze nie ma, wchodzi po PR 402. |
| Wygląd pliku | w robocie | #402 | Kolor, Do druku albo Czarno-białe. Zmienia tylko plik, nigdy tablicę. |
| Kształt pliku i znak pod boiskiem | w robocie | #380, #403 | Film, GIF i obraz mają już kształt boiska. Większy znak i pas pod boiskiem na PNG, JPG, GIF i SVG czekają na scalenie. |
| Udostępnij | w robocie | – | „Kopiuj link” przechodzi na samą górę. Ćwiczenie z Rondopedii pokazuje w tym miejscu, dlaczego linku nie ma. Zaakceptowane dziś, PR jeszcze nie ma. |
| Strona animacji z linku | na stronie | #372, #391 | To widzi osoba, która dostała link. „Otwórz i zmień” robi jej własną kopię. |
| Lista udostępnionych linków | w robocie | #404 | Nowa podstrona w panelu konta: kopiuj, otwórz albo wyłącz link. Link działa, dopóki go nie wyłączysz. Odczyt danych jest gotowy, ekranu jeszcze nie ma. |
| PDF konspektu, ćwiczenia i tablicy | na stronie | #382, #389 | Prawdziwe pliki z aplikacji: A4, znak z adresem na każdej stronie, tablica po jednym kroku na stronę. |

## Konto, okna i komunikaty

| Ekran | Stan | PR | Ustalenie |
| --- | --- | --- | --- |
| Konto i podstrony | w robocie | #401 | Panel zostaje. Na podstronie znikają dwa przyciski, „‹” z lewej i X z prawej, a zastępuje je „← Konto”. |
| Pomoc | w robocie | #402 | Panel pomocy działa. Przycisk „?” będzie dobrze widoczny, także na iPadzie, a na telefonie jest w menu. |
| Cennik, logowanie i limity | w robocie | #401 | Treść bez zmian. X przechodzi z karty w róg ekranu, jak wszędzie. |
| Komunikaty | w robocie | #402 | Jeden mały komunikat na dole zamiast fajerwerków. Błąd zostaje, aż go zamkniesz. Wersja z przyciskiem, np. „Otwórz”, dojdzie z nowym oknem zapisu. |

## Rondopedia i Throwinpedia

| Ekran | Stan | PR | Ustalenie |
| --- | --- | --- | --- |
| Rondopedia | na stronie | – | Strona główna: szukanie, filtry i rondo tygodnia z przyciskiem „Edytuj w TMC Studio”. |
| Throwinpedia | na stronie | – | Ten sam układ w niebieskim. Zamiast ronda tygodnia jest wybór strefy na boisku. |
| 1. Ćwiczenie w pedii | na stronie | – | Tu zaczyna się droga do tablicy. Zielony przycisk „Edytuj w TMC Studio” otwiera to ćwiczenie w edytorze. |
| 2. To samo ćwiczenie na tablicy | w robocie | #395 | Ćwiczenie jest na boisku, a w lewym górnym rogu stoją drzwi z nazwą strony. Na telefonie są dziś same drzwi bez nazwy, po zmianie powrót będzie w menu. |
| 3. Powrót do pedii | na stronie | #381 | „Wstecz” na samej tablicy najpierw pyta. „Wyjdź” prowadzi na stronę tego ćwiczenia, nie na stronę główną. Przycisk z drzwiami wychodzi dziś bez pytania. To decyzja 1 niżej. |
| Strona główna TMC Studio | na stronie | – | Wejście dla nowych osób, z animacją i przyciskiem do tablicy bez konta. |

## Uwagi Krystiana

Następny numer: 13.

| Nr | Uwaga | Stan | Co dalej |
| --- | --- | --- | --- |
| 5 | Aparat bez napisu, a PDF nie ma dla wybranego kroku animacji. | zaakceptowane | Makieta przyjęta 26.12. Czeka na wdrożenie. |
| 7 | Wyjście do Rondopedii nie pyta, czy na pewno wyjść. | decyzja | Decyzja 1 niżej. |
| 8 | Nie widać „Kopiuj link” w Udostępnij. | zaakceptowane | Link idzie na górę. Czeka na wdrożenie. |
| 9 | X jest za mały i nie zawsze w tym samym miejscu. | w robocie | PR 401. |
| 10 | Styl napisu nie zmienia się po prawym przycisku. | w robocie | Poprawka w PR 405, wejdzie po zielonych testach. |

## Czeka na decyzję Krystiana

1. **Czy przycisk z drzwiami „Rondopedia” ma pytać przed wyjściem?** W przyjętym opisie pyta tylko „wstecz”. W testach brak pytania jest zapisany jako błąd. Rekomendacja: Tak, to samo pytanie w obu miejscach.
2. **Który zielony jest kolorem przycisków w edytorze?** Dziś są dwa obok siebie: „Udostępnij” ma ciemniejszy, a „2D” i pokaz jaśniejszy. Rekomendacja: Ciemniejszy #2EE6A6 wszędzie w aplikacji.
3. **Czy „Drukuj” zostaje w menu na telefonie?** Na komputerze osobnego przycisku nie będzie, bo PDF jest w oknie zapisu. PR 395 ma jeszcze „Drukuj” w menu. Rekomendacja: Zostawić do czasu nowego okna zapisu, potem usunąć.
4. **Czy „Do druku” ma mieć własny przycisk na tablicy?** Makieta filmu ma go pod boiskiem, nowsza makieta zapisu już nie. Rekomendacja: Nie. Wystarczy panel „Boisko”, klawisz W i „Wygląd pliku” przy zapisie.

## Gdzie ustalenia się różniły

| Temat | Wcześniej | Obowiązuje |
| --- | --- | --- |
| Osobny przycisk „Drukuj” na komputerze | Film i druk, 25.12: jest | Zapis i PDF, 26.12: nie ma, PDF jest w oknie zapisu |
| Zamykanie zapisu, pokazu i Udostępnij | Film i druk, 23:48: X | Cofanie, 23:56: „← Tablica” albo „← Pokaz” |
| Kolejność w oknie zapisu | Zasady edytora: najpierw zakres, potem plik | Zapis i PDF: najpierw plik, potem kroki |
| Od jakiej szerokości są dwa przyciski zapisu | Film i druk: od 1280 px | Zapis i PDF: od 1440 px, węziej jeden „Zapisz” |
| Konspekt na telefonie | Zasady edytora: tylko podgląd i PDF | Konspekt: pełne układanie na całym ekranie |
| Najmniejszy napis w pliku | Film i druk: 3,2% krótszego boku | Napisy: 3,6%, przy małych ok. 3,2% |
| Wielkość adresu przy znaku | Film i druk podaje 3,3% | PDF i znak: 3,1%, tak jest w PR 403 |
| Otwieranie stylu napisu | Napisy: panel sam po kliknięciu | PR 396: kolorowa kropka, bo panel zasłaniał dolny pasek |
