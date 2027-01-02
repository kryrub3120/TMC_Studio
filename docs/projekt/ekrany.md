# Ekrany, uwagi i decyzje

> Plik robi `node docs/projekt/generuj.mjs` z `strona/dane.js`. Nie zmieniaj go ręcznie.

Stan na 2 stycznia 2027.

## Pierwsze wejście

| Ekran | Stan | PR | Ustalenie |
| --- | --- | --- | --- |
| Animacja na start | propozycja | – | Zamiast dwóch nieruchomych jedenastek jest akcja w trzech krokach, która raz odtwarza się sama i zatrzymuje przed strzałem. Trener dokańcza ją: dodaje ruch, przeciąga piłkę do bramki, odtwarza. Obrazy „Docelowo” się ruszają i pokazują całość. Nagrane na działającej aplikacji. Pasek z podpowiedzią i żółte wskazanie to makieta, nie ma ich jeszcze w kodzie. |
| Wprowadzenie 1 z 3: dodaj ruch | propozycja | – | Jedno zdanie na dolnym pasku, w miejscu efektów i narzędzi, a żółta obwódka pokazuje przycisk. Boisko zostaje całe i się nie przesuwa. X kończy wprowadzenie na zawsze. |
| Wprowadzenie 2 z 3: przeciągnij piłkę | propozycja | – | Następne zdanie pojawia się samo, gdy trener doda ruch. Na boisku widać tylko, co złapać i dokąd przeciągnąć. |
| Wprowadzenie 3 z 3: odtwórz | propozycja | – | Trener odtwarza całą akcję razem ze swoim golem. |
| Po golu: 2,5D albo własna tablica | propozycja | – | „Zobacz w 2,5D” pokazuje jego animację tak, jak zobaczą ją zawodnicy. „Zacznij własną” otwiera zwykłą tablicę z dwiema jedenastkami, taką jak dziś. |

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
| Sesja: plan z prawej, ćwiczenia się przełączają | na stronie | #441 | Plan stoi z prawej, a kliknięte ćwiczenie od razu pojawia się na boisku i można je poprawiać. Przy każdym jest godzina, o której się zaczyna. Kliknięty zawodnik pokazuje swoje ustawienia w tym samym miejscu, więc boisko się nie przesuwa, a „← Sesja” wraca do planu. |
| Sesja: zwinięty plan i jasny wygląd | na stronie | #441 | Podwójna strzałka zwija plan do numerów. Boisko jest większe, a ćwiczenia dalej przełącza jeden klik. Na małym laptopie plan zwija się sam, gdy otwierasz „Dodaj na tablicę”. |
| Sesja na telefonie | na stronie | #441 | Dotknięcie otwiera ćwiczenie: rysunek, „Odtwórz”, czas, notatka i usuwanie, a na dole „Poprzednie” i „Następne”. „Edytuj rysunek” przenosi na tablicę, skąd „← Sesja” wraca do tego samego ćwiczenia. W poziomie lista i rysunek stoją obok siebie. |
| Sesja: pusta, bez internetu, skasowane ćwiczenie | na stronie | #441 | Pusta sesja mówi, co zrobić najpierw. Gdy zapis się nie uda, widać to od razu i jest „Ponów”. Ćwiczenie skasowane z biblioteki zostaje w sesji jako kopia, którą można zapisać z powrotem. |
| Sesja: usuwanie ćwiczenia | na stronie | #441 | Zamiast małego „×” jest czerwony przycisk „Usuń z sesji” na całą szerokość. Nie pyta, bo przez 10 sekund jest duże „Cofnij”, a ćwiczenie zostaje w bibliotece. |

## Pokaz, zapis i udostępnianie

| Ekran | Stan | PR | Ustalenie |
| --- | --- | --- | --- |
| Pokaz 2,5D | w robocie | #401 | Pokaz zostaje bez zmian, a zamiast X pojawia się „← Tablica” w prawym górnym rogu. Na telefonie „Zapisz” i „Udostępnij” schodzą na dół. Dolny rząd na telefonie nie jest częścią PR 395. |
| Co zapisać? | w robocie | – | Najpierw wybierasz plik, potem kroki. Sześć rodzajów jest zawsze w tej samej kolejności, a PDF działa też dla jednego kroku. Zaakceptowane dziś. PR jeszcze nie ma, wchodzi po PR 402. |
| Wygląd pliku | w robocie | #402 | Kolor, Do druku albo Czarno-białe. Zmienia tylko plik, nigdy tablicę. |
| Kształt pliku i znak pod boiskiem | w robocie | #380, #403 | Film, GIF i obraz mają już kształt boiska. Większy znak i pas pod boiskiem na PNG, JPG, GIF i SVG czekają na scalenie. |
| Udostępnij | w robocie | – | „Kopiuj link” przechodzi na samą górę. Ćwiczenie z Rondopedii pokazuje w tym miejscu, dlaczego linku nie ma. Zaakceptowane dziś, PR jeszcze nie ma. |
| Strona animacji z linku | na stronie | #372, #391 | To widzi osoba, która dostała link. „Otwórz i zmień” robi jej własną kopię. |
| Link do sesji | na stronie | #447 | Przycisk w planie sesji tworzy stronę do wysłania, np. na WhatsAppie. Widać na niej rysunki, nazwy i minuty. Godzinę z miejscem, notatki i nazwiska włączasz sam, a składu, sztabu i celów nie ma tam nigdy. |
| Link do ćwiczenia | w robocie | – | Własne ćwiczenie ma link już dziś, w „Udostępnij”. Ćwiczenie z Rondopedii pokazuje teraz tylko kłódkę, a dostanie „Kopiuj link do Rondopedii”. |
| Lista udostępnionych linków | w robocie | #404 | Nowa podstrona w panelu konta: kopiuj, otwórz albo wyłącz link. Link działa, dopóki go nie wyłączysz. Ekran jest gotowy w PR 404 i czeka na scalenie. |
| PDF konspektu, ćwiczenia i tablicy | na stronie | #382, #389 | Prawdziwe pliki z aplikacji: A4, znak z adresem na każdej stronie, tablica po jednym kroku na stronę. |

## Konto, okna i komunikaty

| Ekran | Stan | PR | Ustalenie |
| --- | --- | --- | --- |
| Konto i podstrony | w robocie | #401 | Panel zostaje. Na podstronie znikają dwa przyciski, „‹” z lewej i X z prawej, a zastępuje je „← Konto”. |
| Pomoc | w robocie | #402 | Panel pomocy działa. Przycisk „?” będzie dobrze widoczny, także na iPadzie, a na telefonie jest w menu. |
| Cennik i limity | w robocie | #401 | Treść bez zmian. X przechodzi z karty w róg ekranu, jak wszędzie. |
| Komunikaty | w robocie | #402 | Jeden mały komunikat na dole zamiast fajerwerków. Błąd zostaje, aż go zamkniesz. Wersja z przyciskiem, np. „Otwórz”, dojdzie z nowym oknem zapisu. |
| Logowanie i rejestracja | w robocie | – | Jedno okno: Google na górze (jeden klik), pod nim mail i hasło. „Załóż konto” ma dwa pola. Po wysłaniu linku „Sprawdź skrzynkę”. Apple jest w kodzie, ale ukryte do stycznia. Czeka na scalenie i sprawdzenie na tmcstudio.app. |

## Okna w jednym stylu

| Ekran | Stan | PR | Ustalenie |
| --- | --- | --- | --- |
| Usuwanie i inne pytania | na stronie | #500 | Czerwony przycisk kasuje, obok zawsze „Anuluj”. Pytanie jest w tytule, więc nie trzeba czytać opisu. Wcześniej okno miało własny fioletowy kolor, inny niż reszta aplikacji. |
| Pytanie bez kasowania | na stronie | #500 | Główny przycisk jest zielony jak wszędzie. Wcześniej tylko tutaj był niebieski. |
| To samo pytanie w jasnym motywie | na stronie | #500 | Okno jest jasne razem z aplikacją. Wcześniej zostawało ciemne. |
| Wyłączenie linku | na stronie | #500 | To samo pytanie w panelu konta i w sesji. Wcześniej w sesji wyglądało inaczej. |
| Wyjście z TMC Studio | na stronie | #500 | Zmienia się tylko wygląd. „Zostań” dalej jest pierwsze i zielone, ale napis na nim jest czytelny. |
| Dwóch trenerów zmieniło to samo pole | na stronie | #500 | „Zostaw obie” jest na górze, bo nic wtedy nie ginie. Na telefonie to okno chowało się wcześniej pod sesją i nie było go widać. Naprawione. |
| Gość: zastąpienie obecnej grafiki | na stronie | #500 | Takie samo pytanie jak wszędzie. Wcześniej pytało o to szare okienko przeglądarki. Okienka przeglądarki nie da się pokazać na zrzucie. |
| Nowy folder i opcje folderu | na stronie | #500 | X w rogu, duże pole i kolory jako kółka. Oba okna wyglądają tak samo. Na telefonie nie ma dziś przycisku nowego folderu, więc tam to okno się nie otwiera. |
| Folder i tagi projektu | na stronie | #500 | Na telefonie okno stoi u góry, żeby klawiatura go nie zasłoniła. |
| Nowa sesja: który dzień | na stronie | #500 | X przechodzi z okna w róg ekranu, a dni w kalendarzu się nie zmieniają. |
| Szybki start ćwiczenia | na stronie | #500 | Zaokrąglone rogi i duży przycisk na całą szerokość. Zostaje jeden tytuł zamiast dwóch. |
| Jak działa biblioteka | na stronie | #500 | Zamiast „Zamknij tutorial” jest X w rogu, jak wszędzie. |
| Szukanie poleceń | na stronie | #500 | Lista bez zmian. Dochodzi X, bo na iPadzie i telefonie nie było widać, jak zamknąć to okno. Na telefonie znikają skróty klawiszy, bo nie ma tam klawiatury. |
| PDF sesji | na stronie | #500 | Na komputerze X przechodzi z okna w róg ekranu. Na telefonie zmieniają się tylko przyciski. |
| Limit konta | na stronie | #500 | Treść jest krótsza i wyrównana do lewej, jak w logowaniu. |
| Po zakupie | na stronie | #500 | Ten sam układ co limit: tytuł, lista, jeden zielony przycisk. |
| Cennik | na stronie | #500 | Na telefonie zajmuje cały ekran, więc X nie zasłania już tytułu. Ceny i plany bez zmian. |
| Pass i Team razem | na stronie | #500 | Zmieniają się tylko rogi, tytuł i wysokość przycisków. |
| Nowa wersja programu na komputer | na stronie | #500 | Zostaje w rogu ekranu, bo nie przerywa pracy. Dostaje polski i hiszpański, wcześniej było tylko po angielsku. |

## Rondopedia i Throwinpedia

| Ekran | Stan | PR | Ustalenie |
| --- | --- | --- | --- |
| Rondopedia | na stronie | – | Strona główna: szukanie, filtry i rondo tygodnia z przyciskiem „Edytuj w TMC Studio”. |
| Throwinpedia | na stronie | – | Ten sam układ w niebieskim. Zamiast ronda tygodnia jest wybór strefy na boisku. |
| 1. Ćwiczenie w pedii | na stronie | – | Tu zaczyna się droga do tablicy. Zielony przycisk „Edytuj w TMC Studio” otwiera to ćwiczenie w edytorze. |
| 2. To samo ćwiczenie na tablicy | w robocie | #395 | Ćwiczenie jest na boisku, a w lewym górnym rogu stoją drzwi z nazwą strony. Na telefonie są dziś same drzwi bez nazwy, po zmianie powrót będzie w menu. |
| 3. Powrót do pedii | na stronie | #381 | „Wstecz” na samej tablicy najpierw pyta. „Wyjdź” prowadzi na stronę tego ćwiczenia, nie na stronę główną. Przycisk z drzwiami wychodzi dziś bez pytania. Ma pytać tak samo, PR jeszcze nie ma. |
| Strona główna TMC Studio | na stronie | – | Wejście dla nowych osób, z animacją i przyciskiem do tablicy bez konta. |

## Nowa strona główna

| Ekran | Stan | PR | Ustalenie |
| --- | --- | --- | --- |
| B. Boisko na wejściu | na stronie | #494, #495 | Odwiedzający przesuwa zawodnika i od razu widzi gola. Dopiero potem strona pyta, czy zapisać film. |
| E. Krótka, na później pod reklamy | propozycja | – | Kartka ze strzałkami obok filmu. Kilka ekranów, najlepsza pod reklamy i rolki. |

## Panel administratora

| Ekran | Stan | PR | Ustalenie |
| --- | --- | --- | --- |
| Social Media: plan i wyniki | w robocie | – | Tydzień publikacji, lista rzeczy do zrobienia i odpowiedź na jedno pytanie: która publikacja dała nowe konta. Bez podłączania Instagrama. Liczby na makiecie są zmyślone. Dziś aplikacja nie zapisuje, skąd przyszło konto. |
| Social Media: nowa publikacja | w robocie | – | Bierzesz animację z TMC Studio, dopisujesz opis i dostajesz film, tekst i link do wrzucenia. Publikujesz sam. Podpowiedzi opisu można dodać później, bo to osobny koszt AI. |
| Social Media: odpowiedź na „START” | propozycja | – | Komentarz „START” wysyła prywatną wiadomość z linkiem, a pytania czekają na człowieka. Odłożone, nic nie musisz robić. Wymaga weryfikacji firmy i zgody Mety, a na próbę wystarczy darmowa funkcja w Meta Business Suite. |

## Zasady kliknięć

Strona z przykładami: https://claude.ai/artifact/WbV1WybkXD66U1ZvxG2enX. Miejsca w kodzie: [opis](opisy/klikniecia.md).

Przyjęte przez Krystiana 26 grudnia o 15:27, razem z całą listą. Najpierw uciekające boisko i podwójne dotknięcia, potem Esc, wstecz i reszta.

1. Jedno kliknięcie albo dotknięcie wybiera. Nic się nie przesuwa ani nie zasłania. Dotknięcie zawodnika otwiera koło. (przyjęte, w robocie)
2. Dwa kliknięcia otwierają do pracy: projekt, numer, treść napisu, podpis kroku. (przyjęte, w robocie)
3. Prawy przycisk i przytrzymanie robią to samo: otwierają koło. (przyjęte, w robocie)
4. Ten sam przycisk drugi raz zamyka to, co otworzył. (przyjęte, w robocie)
5. Esc, X i „wstecz” robią to samo i cofają jeden krok. (przyjęte, w robocie)
6. Pasek edycji wraca, gdy zaczynasz edycję. „Cofnij” i „Ponów” są widoczne przy każdym pasku na dole. (przyjęte, w robocie)
7. Świeżo otwarte okno przez 0,35 s nie reaguje na dotknięcia, żeby drugie stuknięcie nic nie uruchomiło. (przyjęte, w robocie)

| Miejsce | Dziś | Ma być | Przeszkadza | Kto naprawia |
| --- | --- | --- | --- | --- |
| Laptop, element na boisku | 1 kliknięcie otwiera panel z prawej, boisko maleje i ucieka o 130–210 px. Dwuklik gubi zaznaczenie zamiast otworzyć numer lub napis. | 1 zaznacza, boisko stoi. 2 otwierają numer lub napis. | Bardzo | W kolejce |
| Biblioteka na dole | Po 2 kliknięciach zostaje i zajmuje miejsce paska edycji. | 1 pokazuje projekt, 2 otwierają i chowają bibliotekę. | Bardzo | Wątek o bibliotece |
| Telefon: „Dodaj”, „Boisko”. iPad: „2,5D” | Drugie szybkie stuknięcie dodaje piłkę, otwiera „Widok” albo „Udostępnij”. Po PR 395 i 401 „2,5D” otwiera tak okno zapisu, także na telefonie. | Drugie stuknięcie nic nie robi. | Bardzo | W kolejce |
| Skład, Formacje, Widok, ćwiczenie, konspekt | Pasek na dole zabiera cały pasek edycji, razem z Cofnij i Ponów. | Cofnij i Ponów zostają widoczne. | Średnio | W kolejce |
| Pisanie podpisu kroku lub nazwy projektu | Wstecz pyta, czy wyjść z aplikacji. | Wstecz kończy pisanie. | Średnio | W kolejce |
| Focus: „Boisko”, „Nazwa i zapis”, „Reżyseria” | Wstecz pyta o wyjście. Esc nie zamyka dwóch pierwszych. | Esc i wstecz zamykają menu. | Średnio | W kolejce |
| Menu „···” przy krokach | Esc go nie zamyka. | Esc zamyka. | Średnio | W kolejce |
| Chmurki Wzrok, Obrys, Obszar | Esc ich nie zamyka. Na Wzroku wstecz pyta o wyjście. | Esc i wstecz zamykają chmurkę, efekt zostaje. | Średnio | W kolejce |
| Focus na laptopie | 1 kliknięcie w zawodnika otwiera koło, a w zwykłym widoku tylko zaznacza. 2 otwierają koło i pole numeru naraz. | Tak samo jak w zwykłym widoku. | Średnio | W kolejce |
| iPad, zawodnik | Przy włączonym Wzroku koło wymaga 2 dotknięć, bez Wzroku jednego. | Zawsze jedno dotknięcie. | Średnio | W kolejce |
| Biblioteka: grafika a ćwiczenie i konspekt | 1 kliknięcie w grafikę zostawia bibliotekę, w ćwiczenie lub konspekt ją zamyka. | Wszystkie karty tak samo. | Średnio | Do dopilnowania w wątku o bibliotece |
| iPad pionowo, powrót z ćwiczenia | Wstecz otwiera inny projekt niż ten sprzed ćwiczenia (na koncie testowym). | Wraca do tego samego projektu. | Średnio | W kolejce |
| Otwarty konspekt, 2 razy „Konspekty” w menu | Pierwszy raz pokazuje listę, drugi chowa listę razem z paskiem konspektu. | Drugi raz wraca pasek konspektu. | Mało | W kolejce |
| Aktywny krok | Na laptopie i iPadzie 1 kliknięcie od razu otwiera pisanie podpisu. | 1 wybiera krok, 2 otwierają podpis. Telefon bez zmian: pokazuje opcje kroku. | Mało | W kolejce |
| „?” na górnym pasku | Drugi raz nie zamyka. Wstecz prowadzi do Konta, choć panel konta nie był otwarty. | Drugi raz zamyka, wstecz wraca na tablicę. | Mało | W kolejce |
| „Widok” | Jego pasek zakrywa przycisk, więc nie da się go wyłączyć tym samym kliknięciem. | Drugi raz zamyka, jak Skład i Formacje. | Mało | W kolejce |
| Komunikat „Projekt wczytany” | Zakrywa karty w bibliotece. | Stoi nad paskiem biblioteki. | Mało | W kolejce |
| Udostępnij i zapis otwarte z tablicy | Esc i wstecz lądują w pokazie 2,5D. | Wracają na tablicę. | Średnio | PR 401, sprawdzone |
| Telefon: rzędy „Dodaj”, „Boisko”, opcje kroku | Esc nie działa, wstecz pyta o wyjście. | Zamykają rząd. | Średnio | PR 395, sprawdzone |
| Telefon: rząd „Efekty” | Esc nie działa, wstecz pyta o wyjście. PR 395 tego nie obejmuje. | Zamykają rząd. | Średnio | W kolejce |

## Uwagi Krystiana

Następny numer: 22.

| Nr | Uwaga | Stan | Co dalej |
| --- | --- | --- | --- |
| 5 | Aparat bez napisu, a PDF nie ma dla wybranego kroku animacji. | zaakceptowane | Makieta przyjęta 26.12. Czeka na wdrożenie. |
| 7 | Wyjście do Rondopedii nie pyta, czy na pewno wyjść. | zaakceptowane | Drzwi mają pytać tak samo jak „wstecz”. Czeka na wdrożenie. |
| 8 | Nie widać „Kopiuj link” w Udostępnij. | zaakceptowane | Link idzie na górę. Czeka na wdrożenie. |
| 9 | X jest za mały i nie zawsze w tym samym miejscu. | w robocie | PR 401. |
| 10 | Styl napisu nie zmienia się po prawym przycisku. | w robocie | Poprawka w PR 405, wejdzie po zielonych testach. |
| 13 | Na komputerze konspekty są schowane i nie widać, na które dni są zrobione. | w robocie | Wariant A: dni nad listą „Moje konspekty”, „Dodaj” na dole lewego menu. PR 418. |
| 14 | iPad i tablet z Androidem mają dwa menu i inne przyciski niż komputer. | w robocie | Jeden zestaw pasków. Rozmiary tabletów z Androidem: 1280×712, 800×1192, 960×512 (8 cali w pionie, 600×872, ma układ telefonu). PR 418. |
| 15 | Telefon poziomo nie obraca boiska i nie da się tego ustawić. | w robocie | Dwa kółka w rogu boiska: obrót i kłódka. Zmienia tylko widok. PR 418. |
| 16 | W 2,5D przyciski są krzywe i zasłaniają boisko. | w robocie | Wariant A: paski aplikacji zostają, 2,5D stoi w miejscu boiska. PR 418. |
| 17 | Menu na telefonie i droga do konspektu są niejasne, nie ma łatwej zmiany języka. | w robocie | Nowe menu z językami, „Narysuj nowe”, „Ta tablica” i powrót do konspektu. PR 418. |
| 18 | Na Androidzie film nie zapisuje się prosto do plików telefonu. | w robocie | „Zapisz do galerii” na iPhonie i iPadzie, na Androidzie zapis prosto do Pobranych. PR 418. |
| 19 | Trudno złapać zawodnika palcem, grupy nie da się przesunąć, przybliżenie przesuwa boisko w lewo. | w robocie | Większe pole dotyku, przesuwanie grupy, przybliżanie w miejscu palców. PR 418. |
| 20 | Sesję przegląda się nieintuicyjnie, a przycisk usuwania ćwiczenia jest malutki. | zaakceptowane | Makieta poprawiona 27.12 po Twoim „lecimy”. Kod robi osobny wątek. |
| 21 | Nie da się zrobić linku do ćwiczenia ani do sesji. | zaakceptowane | Link do ćwiczenia razem z nowym panelem. Link do sesji jako drugi krok, bo wymaga zmiany w bazie i osobnego „tak”. |

## Czeka na decyzję Krystiana

Teraz nic.

## Przyjęte przez koordynatora, łatwo zmienić

To wybór koordynatora (26.12), nie odpowiedź Krystiana.

- **1. Czy przycisk z drzwiami „Rondopedia” ma pytać przed wyjściem?** W przyjętym opisie pyta tylko „wstecz”. W testach brak pytania jest zapisany jako błąd. Przyjęte: Tak, to samo pytanie w obu miejscach.
- **2. Który zielony jest kolorem przycisków w edytorze?** Dziś są dwa obok siebie: „Udostępnij” ma ciemniejszy, a „2D” i pokaz jaśniejszy. Przyjęte: Ciemniejszy #2EE6A6 wszędzie w aplikacji.
- **3. Czy „Drukuj” zostaje w menu na telefonie?** Na komputerze osobnego przycisku nie będzie, bo PDF jest w oknie zapisu. PR 395 ma jeszcze „Drukuj” w menu. Przyjęte: Zostawić do czasu nowego okna zapisu, potem usunąć.
- **4. Czy „Do druku” ma mieć własny przycisk na tablicy?** Makieta filmu ma go pod boiskiem, nowsza makieta zapisu już nie. Przyjęte: Nie. Wystarczy panel „Boisko”, klawisz W i „Wygląd pliku” przy zapisie.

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
