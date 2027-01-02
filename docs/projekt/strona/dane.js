// Jedyne miejsce z danymi projektu: ekrany, uwagi, decyzje. Strona (index.html) rysuje się z tego pliku.
// stan: 'strona' = na tmcstudio.app, 'robota' = zaakceptowane, wdrażane albo czeka w kolejce, 'propozycja' = czeka na akceptację Krystiana.
// dzis / cel: pliki z img/ bez .webp. Końcówka -pc, -ipad, -tel mówi, jakie to urządzenie. cel = makieta.
window.PROJEKT = {
  stanNa: '2 stycznia 2027',
  repo: 'https://github.com/kryrub3120/TMC_Studio/pull/',
  grupy: [
    { id: 'start', nazwa: 'Pierwsze wejście', opis: 'Nowy trener od razu widzi ruch na boisku i w kilkanaście sekund kończy pierwszą animację. Kto ma już projekty, tego nie ogląda.', ekrany: [
      { id: 'start-animacja', nazwa: 'Animacja na start', stan: 'propozycja', pr: [], opis: 'Zamiast dwóch nieruchomych jedenastek jest akcja w trzech krokach, która raz odtwarza się sama i zatrzymuje przed strzałem. Trener dokańcza ją: dodaje ruch, przeciąga piłkę do bramki, odtwarza. Obrazy „Docelowo” się ruszają i pokazują całość.', brak: 'Nagrane na działającej aplikacji. Pasek z podpowiedzią i żółte wskazanie to makieta, nie ma ich jeszcze w kodzie.', dzis: ['start-pc', 'start-ipad', 'start-tel'], cel: ['c-start-pc', 'c-start-tel'] },
      { id: 'start-ruch', nazwa: 'Wprowadzenie 1 z 3: dodaj ruch', stan: 'propozycja', pr: [], opis: 'Jedno zdanie na dolnym pasku, w miejscu efektów i narzędzi, a żółta obwódka pokazuje przycisk. Boisko zostaje całe i się nie przesuwa. X kończy wprowadzenie na zawsze.', cel: ['c-wprowadzenie-ruch-pc', 'c-wprowadzenie-ruch-tel'] },
      { id: 'start-pilka', nazwa: 'Wprowadzenie 2 z 3: przeciągnij piłkę', stan: 'propozycja', pr: [], opis: 'Następne zdanie pojawia się samo, gdy trener doda ruch. Na boisku widać tylko, co złapać i dokąd przeciągnąć.', cel: ['c-wprowadzenie-pilka-pc', 'c-wprowadzenie-pilka-ipad', 'c-wprowadzenie-pilka-tel'] },
      { id: 'start-odtworz', nazwa: 'Wprowadzenie 3 z 3: odtwórz', stan: 'propozycja', pr: [], opis: 'Trener odtwarza całą akcję razem ze swoim golem.', cel: ['c-wprowadzenie-odtworz-pc', 'c-wprowadzenie-odtworz-tel'] },
      { id: 'start-koniec', nazwa: 'Po golu: 2,5D albo własna tablica', stan: 'propozycja', pr: [], opis: '„Zobacz w 2,5D” pokazuje jego animację tak, jak zobaczą ją zawodnicy. „Zacznij własną” otwiera zwykłą tablicę z dwiema jedenastkami, taką jak dziś.', cel: ['c-wprowadzenie-koniec-pc', 'c-wprowadzenie-koniec-tel'] }
    ] },
    { id: 'tablica', nazwa: 'Tablica', opis: 'Boisko jest najważniejsze. Lewe menu, górny pasek i dół mają zawsze to samo miejsce.', ekrany: [
      { id: 'tablica-2d', nazwa: 'Tablica 2D', stan: 'robota', pr: [395], opis: 'Zostaje układ, zmienia się górny pasek. Na komputerze „Eksport” zastąpią dwa przyciski: „Obraz / PDF” i „Film”. Telefon dostaje jeden rząd z menu i boisko od krawędzi do krawędzi.', brak: 'Przyciski zapisu na komputerze nie mają jeszcze PR.', dzis: ['tablica-pc', 'tablica-ipad', 'tablica-tel'], cel: ['c-tablica-pc', 'c-tablica-tel'], makieta: 'NbJ3hGJRMwdhL2ZYR58okZ' },
      { id: 'telefon-menu', nazwa: 'Menu na telefonie', stan: 'robota', pr: [395], opis: 'Trzy kreski otwierają wszystko, co na komputerze jest z boku i u góry. „Wróć do Rondopedii” ma ikonę drzwi i widzi je tylko ten, kto stamtąd przyszedł.', brak: '„Dodaj do konspektu” dojdzie razem z konspektem na telefonie.', cel: ['c-menu-tel'], makieta: 'ML5En2qKtGupPeSBjkzoyi' },
      { id: 'kroki', nazwa: 'Kroki animacji', stan: 'strona', pr: [383], opis: '„Ruch +” dodaje krok, „−” usuwa go po pytaniu. Na telefonie kroki mają własny rząd nad narzędziami.', dzis: ['kroki-pc', 'kroki-ipad', 'kroki-tel'] },
      { id: 'panele', nazwa: 'Dodaj i Boisko', stan: 'robota', pr: [401], opis: 'Panele przechodzą z lewej na prawą stronę, żeby X był tam, gdzie wszędzie. Na telefonie zastępują rząd narzędzi i to już działa.', dzis: ['boisko-pc', 'dodaj-ipad', 'dodaj-tel'], cel: ['c-boisko-pc'], makieta: 'LNyw3yJmF53LGL7G6xX95V' },
      { id: 'kolo', nazwa: 'Koło pod prawym przyciskiem', stan: 'strona', opis: 'To samo koło na każdym urządzeniu: prawy przycisk na komputerze, dotknięcie na iPadzie i telefonie.', dzis: ['kolo-pc', 'kolo-ipad', 'kolo-tel'] },
      { id: 'telefon-reszta', nazwa: 'Telefon: koło przy krawędzi i jasny motyw', stan: 'robota', pr: [], opis: 'Koło odsuwa się od brzegu, żeby żadna pozycja nie była ucięta. W jasnym motywie jasne są paski, boisko zostaje zielone.', brak: 'Nie ma jeszcze PR. Wejdzie po górnym pasku telefonu.', cel: ['c-kolo-tel', 'c-jasny-tel'], makieta: 'ML5En2qKtGupPeSBjkzoyi' },
      { id: 'napisy', nazwa: 'Napisy i ich kolory', stan: 'strona', pr: [387, 396, 405], opis: 'Kolor, tło i wielkość dla wszystkich napisów albo tylko dla jednego. Panel otwiera kolorowa kropka w pasku tekstu.', brak: 'Prawy klik ma też zmieniać styl napisu: poprawka jest w PR 405 i czeka na scalenie.', dzis: ['napisy-pc', 'napisy-ipad', 'napisy-tel'], makieta: 'E6PUHEjtej3Q8YSEQuL4LQ' },
      { id: 'druk', nazwa: 'Boisko do druku', stan: 'strona', opis: 'Białe boisko i czarne linie, a paski aplikacji zostają bez zmian. Włącza je klawisz W albo panel „Boisko”.', dzis: ['druk-pc', 'druk-ipad', 'druk-tel'] },
      { id: 'focus', nazwa: 'Focus', stan: 'robota', pr: [401], opis: 'Ten sam edytor bez belek. Aparat dostaje napis „Obraz / PDF”, a wyjście to zawsze pastylka „Focus ×” w prawym górnym rogu.', brak: 'Napis przy aparacie nie ma jeszcze PR. Na makiecie jest jeszcze stare „Exit Focus”, obowiązuje „Focus ×”.', dzis: ['focus-pc', 'focus-ipad'], cel: ['c-focus-pc', 'c-focus-ipad'], makieta: 'NbJ3hGJRMwdhL2ZYR58okZ' },
      { id: 'sklad', nazwa: 'Skład i formacje', stan: 'robota', pr: [401], opis: 'Pasek pod boiskiem z drużynami, strojem i zawodnikami. Układ zostaje, X przechodzi na górę paska.', dzis: ['sklad-pc', 'sklad-ipad'] }
    ] },
    { id: 'trening', nazwa: 'Biblioteka i trening', opis: 'Listy, ćwiczenie i konspekt otwierają się przy boisku, nie na osobnej stronie.', ekrany: [
      { id: 'biblioteka', nazwa: 'Biblioteka', stan: 'strona', pr: [386], opis: 'Wszystkie projekty pod boiskiem, typ widać na miniaturze. Kliknięcie od razu otwiera projekt.', dzis: ['biblioteka-pc', 'biblioteka-ipad'] },
      { id: 'konspekty', nazwa: 'Lista konspektów i kalendarz', stan: 'robota', pr: [386, 400], opis: 'Na komputerze i iPadzie działa: dzień z konspektem otwiera go, pusty zakłada nowy. Na telefonie lista ma zająć cały ekran.', dzis: ['konspekty-pc', 'konspekty-ipad'], cel: ['c-lista-tel'], makieta: 'TLyr55NDSshWe1fgdAdb5g' },
      { id: 'cwiczenie', nazwa: 'Pasek ćwiczenia', stan: 'strona', opis: 'Czas, liczba zawodników, „Dodaj do konspektu” i PDF pod boiskiem.', dzis: ['cwiczenie-pc', 'cwiczenie-ipad'] },
      { id: 'konspekt', nazwa: 'Konspekt: nazwa i termin', stan: 'robota', pr: [386, 400], opis: 'Nazwa, data, suma minut i stan zapisu są stale na dole. Na telefonie nazwa i termin dostaną cały ekran.', dzis: ['termin-pc', 'konspekt-ipad'], cel: ['c-termin-tel'], makieta: 'TLyr55NDSshWe1fgdAdb5g' },
      { id: 'dodaj-cwiczenie', nazwa: 'Dodaj ćwiczenie', stan: 'robota', pr: [400], opis: 'Małe okienko zmienia się w panel z prawej. Szuka po nazwie, kategorii i folderze, a boisko zostaje całe widoczne.', dzis: ['dodajcw-pc', 'dodajcw-ipad'], cel: ['c-dodajcw-pc', 'c-dodajcw-ipad', 'c-dodajcw-tel'], makieta: 'TLyr55NDSshWe1fgdAdb5g' },
      { id: 'wiecej', nazwa: 'Więcej o treningu', stan: 'robota', pr: [400], opis: 'Panel na całą wysokość, bez przewijania na laptopie. iPad w pionie ma go pod boiskiem.', dzis: ['wiecej-pc', 'wiecej-ipad'], cel: ['c-wiecej-pc', 'c-wiecej-ipad', 'c-wiecej-tel'], makieta: 'TLyr55NDSshWe1fgdAdb5g' },
      { id: 'caly-konspekt', nazwa: 'Cały konspekt', stan: 'robota', pr: [400], opis: 'Lista ćwiczeń staje w miejscu boiska, a dolny pasek i panel zostają na swoich miejscach. Zastępuje dzisiejszą osobną stronę.', cel: ['c-caly-pc', 'c-caly-tel'], makieta: 'TLyr55NDSshWe1fgdAdb5g' },
      { id: 'sesja-panel', nazwa: 'Sesja: plan z prawej, ćwiczenia się przełączają', stan: 'strona', pr: [441], opis: 'Plan stoi z prawej, a kliknięte ćwiczenie od razu pojawia się na boisku i można je poprawiać. Przy każdym jest godzina, o której się zaczyna. Kliknięty zawodnik pokazuje swoje ustawienia w tym samym miejscu, więc boisko się nie przesuwa, a „← Sesja” wraca do planu.', dzis: ['sesja-pc'], cel: ['c-sesja-pc', 'c-sesja-zawodnik-pc', 'c-sesja-poziom-ipad', 'c-sesja-ipad'] },
      { id: 'sesja-zwin', nazwa: 'Sesja: zwinięty plan i jasny wygląd', stan: 'strona', pr: [441], opis: 'Podwójna strzałka zwija plan do numerów. Boisko jest większe, a ćwiczenia dalej przełącza jeden klik. Na małym laptopie plan zwija się sam, gdy otwierasz „Dodaj na tablicę”.', cel: ['c-sesja-zwin-pc', 'c-sesja-jasny-pc'] },
      { id: 'sesja-telefon', nazwa: 'Sesja na telefonie', stan: 'strona', pr: [441], opis: 'Dotknięcie otwiera ćwiczenie: rysunek, „Odtwórz”, czas, notatka i usuwanie, a na dole „Poprzednie” i „Następne”. „Edytuj rysunek” przenosi na tablicę, skąd „← Sesja” wraca do tego samego ćwiczenia. W poziomie lista i rysunek stoją obok siebie.', cel: ['c-sesja-tel', 'c-sesja2-tel', 'c-sesja3-tel', 'c-sesja-poziom-tel'] },
      { id: 'sesja-stany', nazwa: 'Sesja: pusta, bez internetu, skasowane ćwiczenie', stan: 'strona', pr: [441], opis: 'Pusta sesja mówi, co zrobić najpierw. Gdy zapis się nie uda, widać to od razu i jest „Ponów”. Ćwiczenie skasowane z biblioteki zostaje w sesji jako kopia, którą można zapisać z powrotem.', cel: ['c-sesja-stany-pc'] },
      { id: 'sesja-usun', nazwa: 'Sesja: usuwanie ćwiczenia', stan: 'strona', pr: [441], opis: 'Zamiast małego „×” jest czerwony przycisk „Usuń z sesji” na całą szerokość. Nie pyta, bo przez 10 sekund jest duże „Cofnij”, a ćwiczenie zostaje w bibliotece.', cel: ['c-sesja-usun-pc'] }
    ] },
    { id: 'pliki', nazwa: 'Pokaz, zapis i udostępnianie', opis: 'Podgląd wygląda jak plik. Kształt pliku idzie za boiskiem, a znak TMC Studio jest na każdym.', ekrany: [
      { id: 'pokaz', nazwa: 'Pokaz 2,5D', stan: 'robota', pr: [401], opis: 'Pokaz zostaje bez zmian, a zamiast X pojawia się „← Tablica” w prawym górnym rogu. Na telefonie „Zapisz” i „Udostępnij” schodzą na dół.', brak: 'Dolny rząd na telefonie nie jest częścią PR 395.', dzis: ['pokaz-pc', 'pokaz-ipad', 'pokaz-tel'], cel: ['c-25d-tel'], makieta: 'LNyw3yJmF53LGL7G6xX95V' },
      { id: 'zapis', nazwa: 'Co zapisać?', stan: 'robota', pr: [], opis: 'Najpierw wybierasz plik, potem kroki. Sześć rodzajów jest zawsze w tej samej kolejności, a PDF działa też dla jednego kroku.', brak: 'Zaakceptowane dziś. PR jeszcze nie ma, wchodzi po PR 402.', dzis: ['zapis-pc', 'zapis-ipad', 'zapis-tel'], cel: ['c-zapis-pc', 'c-zapis2-pc', 'c-zapis-tel'], makieta: 'NbJ3hGJRMwdhL2ZYR58okZ' },
      { id: 'wyglad', nazwa: 'Wygląd pliku', stan: 'robota', pr: [402], opis: 'Kolor, Do druku albo Czarno-białe. Zmienia tylko plik, nigdy tablicę.', cel: ['c-wyglad-pc', 'c-wyglad2-pc'], makieta: 'DqJ4XM8JSrXbKZj8NbH5pW' },
      { id: 'kadr', nazwa: 'Kształt pliku i znak pod boiskiem', stan: 'robota', pr: [380, 403], opis: 'Film, GIF i obraz mają już kształt boiska. Większy znak i pas pod boiskiem na PNG, JPG, GIF i SVG czekają na scalenie.', cel: ['c-kadr-pc'], makieta: '6kxA4tuXynRHBvjEpVEEkx' },
      { id: 'udostepnij', nazwa: 'Udostępnij', stan: 'robota', pr: [], opis: '„Kopiuj link” przechodzi na samą górę. Ćwiczenie z Rondopedii pokazuje w tym miejscu, dlaczego linku nie ma.', brak: 'Zaakceptowane dziś, PR jeszcze nie ma.', dzis: ['udostepnij-pc', 'udostepnij-ipad', 'udostepnij-tel'], cel: ['c-share-pc', 'c-share2-pc', 'c-share-tel'], makieta: 'NbJ3hGJRMwdhL2ZYR58okZ' },
      { id: 'link', nazwa: 'Strona animacji z linku', stan: 'strona', pr: [372, 391], opis: 'To widzi osoba, która dostała link. „Otwórz i zmień” robi jej własną kopię.', dzis: ['link-pc', 'link-ipad', 'link-tel'] },
      { id: 'link-sesji', nazwa: 'Link do sesji', stan: 'strona', pr: [447], opis: 'Przycisk w planie sesji tworzy stronę do wysłania, np. na WhatsAppie. Widać na niej rysunki, nazwy i minuty. Godzinę z miejscem, notatki i nazwiska włączasz sam, a składu, sztabu i celów nie ma tam nigdy.', cel: ['c-linksesji-pc', 'c-linksesji-tel'] },
      { id: 'link-cwiczenia', nazwa: 'Link do ćwiczenia', stan: 'robota', pr: [], opis: 'Własne ćwiczenie ma link już dziś, w „Udostępnij”. Ćwiczenie z Rondopedii pokazuje teraz tylko kłódkę, a dostanie „Kopiuj link do Rondopedii”.', dzis: ['udostepnij-pc'], cel: ['c-linkcw-pc'] },
      { id: 'linki', nazwa: 'Lista udostępnionych linków', stan: 'robota', pr: [404], opis: 'Nowa podstrona w panelu konta: kopiuj, otwórz albo wyłącz link. Link działa, dopóki go nie wyłączysz.', brak: 'Ekran jest gotowy w PR 404 i czeka na scalenie.', cel: ['c-linki-pc', 'c-linki2-pc', 'c-linki-ipad', 'c-linki-tel'], makieta: 'NbJ3hGJRMwdhL2ZYR58okZ' },
      { id: 'pdf', nazwa: 'PDF konspektu, ćwiczenia i tablicy', stan: 'strona', pr: [382, 389], opis: 'Prawdziwe pliki z aplikacji: A4, znak z adresem na każdej stronie, tablica po jednym kroku na stronę.', dzis: ['pdf-konspekt', 'pdf-cwiczenie', 'pdf-tablica'], makieta: '6kxA4tuXynRHBvjEpVEEkx' }
    ] },
    { id: 'konto', nazwa: 'Konto, okna i komunikaty', opis: 'Okna są nad boiskiem, więc zamyka je X. Podstrona ma w tym samym miejscu strzałkę z nazwą.', ekrany: [
      { id: 'panel-konta', nazwa: 'Konto i podstrony', stan: 'robota', pr: [401], opis: 'Panel zostaje. Na podstronie znikają dwa przyciski, „‹” z lewej i X z prawej, a zastępuje je „← Konto”.', dzis: ['konto-pc', 'podstrona-ipad', 'konto-tel'], cel: ['c-podstrona-pc'], makieta: 'LNyw3yJmF53LGL7G6xX95V' },
      { id: 'pomoc', nazwa: 'Pomoc', stan: 'robota', pr: [402], opis: 'Panel pomocy działa. Przycisk „?” będzie dobrze widoczny, także na iPadzie, a na telefonie jest w menu.', dzis: ['pomoc-pc'] },
      { id: 'cennik', nazwa: 'Cennik i limity', stan: 'robota', pr: [401], opis: 'Treść bez zmian. X przechodzi z karty w róg ekranu, jak wszędzie.', dzis: ['cennik-pc', 'cennik-ipad', 'cennik-tel'], cel: ['c-cennik-pc'], makieta: 'LNyw3yJmF53LGL7G6xX95V' },
      { id: 'komunikaty', nazwa: 'Komunikaty', stan: 'robota', pr: [402], opis: 'Jeden mały komunikat na dole zamiast fajerwerków. Błąd zostaje, aż go zamkniesz.', brak: 'Wersja z przyciskiem, np. „Otwórz”, dojdzie z nowym oknem zapisu.', cel: ['c-komunikat-pc'], makieta: 'DqJ4XM8JSrXbKZj8NbH5pW' },
      { id: 'logowanie', nazwa: 'Logowanie i rejestracja', stan: 'robota', pr: [], opis: 'Jedno okno: Google na górze (jeden klik), pod nim mail i hasło. „Załóż konto” ma dwa pola. Po wysłaniu linku „Sprawdź skrzynkę”. Apple jest w kodzie, ale ukryte do stycznia.', brak: 'Czeka na scalenie i sprawdzenie na tmcstudio.app.', dzis: ['logowanie-pc', 'logowanie-ipad', 'logowanie-tel'], makieta: 'EnyZj2g99px3tWazrkrses' }
    ] },
    { id: 'okna', nazwa: 'Okna w jednym stylu', opis: 'Wzorem jest okno logowania, które już działa. Każde okno ma te same rogi, tytuł, przyciski i ten sam zielony, a X stoi zawsze w rogu ekranu. Na stronie od 31 grudnia 2026. Obrazy „Dziś” pokazują wygląd sprzed zmiany.', ekrany: [
      { id: 'okno-usun', nazwa: 'Usuwanie i inne pytania', stan: 'strona', pr: [500], opis: 'Czerwony przycisk kasuje, obok zawsze „Anuluj”. Pytanie jest w tytule, więc nie trzeba czytać opisu.', brak: 'Wcześniej okno miało własny fioletowy kolor, inny niż reszta aplikacji.', dzis: ['okno-usun-pc', 'okno-usun-tel'], cel: ['c-okno-usun-pc', 'c-okno-usun-tel'] },
      { id: 'okno-zmiana', nazwa: 'Pytanie bez kasowania', stan: 'strona', pr: [500], opis: 'Główny przycisk jest zielony jak wszędzie. Wcześniej tylko tutaj był niebieski.', dzis: ['okno-zmiana-pc', 'okno-zmiana-tel'], cel: ['c-okno-zmiana-pc', 'c-okno-zmiana-tel'] },
      { id: 'okno-jasny', nazwa: 'To samo pytanie w jasnym motywie', stan: 'strona', pr: [500], opis: 'Okno jest jasne razem z aplikacją. Wcześniej zostawało ciemne.', dzis: ['okno-jasny-pc'], cel: ['c-okno-jasny-pc'] },
      { id: 'okno-link', nazwa: 'Wyłączenie linku', stan: 'strona', pr: [500], opis: 'To samo pytanie w panelu konta i w sesji. Wcześniej w sesji wyglądało inaczej.', dzis: ['okno-link-pc', 'okno-link-tel'], cel: ['c-okno-link-pc', 'c-okno-link-tel'] },
      { id: 'okno-wyjscie', nazwa: 'Wyjście z TMC Studio', stan: 'strona', pr: [500], opis: 'Zmienia się tylko wygląd. „Zostań” dalej jest pierwsze i zielone, ale napis na nim jest czytelny.', dzis: ['okno-wyjscie-pc', 'okno-wyjscie-tel'], cel: ['c-okno-wyjscie-pc', 'c-okno-wyjscie-tel'] },
      { id: 'okno-dwie', nazwa: 'Dwóch trenerów zmieniło to samo pole', stan: 'strona', pr: [500], opis: '„Zostaw obie” jest na górze, bo nic wtedy nie ginie.', brak: 'Na telefonie to okno chowało się wcześniej pod sesją i nie było go widać. Naprawione.', dzis: ['okno-dwie-pc', 'okno-dwie-tel'], cel: ['c-okno-dwie-pc', 'c-okno-dwie-tel'] },
      { id: 'okno-zastap', nazwa: 'Gość: zastąpienie obecnej grafiki', stan: 'strona', pr: [500], opis: 'Takie samo pytanie jak wszędzie. Wcześniej pytało o to szare okienko przeglądarki.', brak: 'Okienka przeglądarki nie da się pokazać na zrzucie.', cel: ['c-okno-zastap-pc', 'c-okno-zastap-tel'] },
      { id: 'okno-folder', nazwa: 'Nowy folder i opcje folderu', stan: 'strona', pr: [500], opis: 'X w rogu, duże pole i kolory jako kółka. Oba okna wyglądają tak samo.', brak: 'Na telefonie nie ma dziś przycisku nowego folderu, więc tam to okno się nie otwiera.', dzis: ['okno-folder-pc'], cel: ['c-okno-folder-pc'] },
      { id: 'okno-porzadek', nazwa: 'Folder i tagi projektu', stan: 'strona', pr: [500], opis: 'Na telefonie okno stoi u góry, żeby klawiatura go nie zasłoniła.', dzis: ['okno-porzadek-pc', 'okno-porzadek-tel'], cel: ['c-okno-porzadek-pc', 'c-okno-porzadek-tel'] },
      { id: 'okno-dzien', nazwa: 'Nowa sesja: który dzień', stan: 'strona', pr: [500], opis: 'X przechodzi z okna w róg ekranu, a dni w kalendarzu się nie zmieniają.', dzis: ['okno-dzien-pc', 'okno-dzien-tel'], cel: ['c-okno-dzien-pc', 'c-okno-dzien-tel'] },
      { id: 'okno-start', nazwa: 'Szybki start ćwiczenia', stan: 'strona', pr: [500], opis: 'Zaokrąglone rogi i duży przycisk na całą szerokość. Zostaje jeden tytuł zamiast dwóch.', dzis: ['okno-start-pc', 'okno-start-tel'], cel: ['c-okno-start-pc', 'c-okno-start-tel'] },
      { id: 'okno-samouczek', nazwa: 'Jak działa biblioteka', stan: 'strona', pr: [500], opis: 'Zamiast „Zamknij tutorial” jest X w rogu, jak wszędzie.', dzis: ['okno-samouczek-pc', 'okno-samouczek-tel'], cel: ['c-okno-samouczek-pc', 'c-okno-samouczek-tel'] },
      { id: 'okno-szukaj', nazwa: 'Szukanie poleceń', stan: 'strona', pr: [500], opis: 'Lista bez zmian. Dochodzi X, bo na iPadzie i telefonie nie było widać, jak zamknąć to okno.', brak: 'Na telefonie znikają skróty klawiszy, bo nie ma tam klawiatury.', dzis: ['okno-szukaj-pc', 'okno-szukaj-tel'], cel: ['c-okno-szukaj-pc', 'c-okno-szukaj-tel'] },
      { id: 'okno-pdf', nazwa: 'PDF sesji', stan: 'strona', pr: [500], opis: 'Na komputerze X przechodzi z okna w róg ekranu. Na telefonie zmieniają się tylko przyciski.', dzis: ['okno-pdf-pc', 'okno-pdf-tel'], cel: ['c-okno-pdf-pc', 'c-okno-pdf-tel'] },
      { id: 'okno-limit', nazwa: 'Limit konta', stan: 'strona', pr: [500], opis: 'Treść jest krótsza i wyrównana do lewej, jak w logowaniu.', dzis: ['okno-limit-pc', 'okno-limit-tel'], cel: ['c-okno-limit-pc', 'c-okno-limit-tel'] },
      { id: 'okno-zakup', nazwa: 'Po zakupie', stan: 'strona', pr: [500], opis: 'Ten sam układ co limit: tytuł, lista, jeden zielony przycisk.', dzis: ['okno-zakup-pc', 'okno-zakup-tel'], cel: ['c-okno-zakup-pc', 'c-okno-zakup-tel'] },
      { id: 'okno-cennik', nazwa: 'Cennik', stan: 'strona', pr: [500], opis: 'Na telefonie zajmuje cały ekran, więc X nie zasłania już tytułu. Ceny i plany bez zmian.', dzis: ['okno-cennik-pc', 'okno-cennik-tel'], cel: ['c-okno-cennik-pc', 'c-okno-cennik-tel'] },
      { id: 'okno-pass', nazwa: 'Pass i Team razem', stan: 'strona', pr: [500], opis: 'Zmieniają się tylko rogi, tytuł i wysokość przycisków.', dzis: ['okno-pass-pc', 'okno-pass-tel'], cel: ['c-okno-pass-pc', 'c-okno-pass-tel'] },
      { id: 'okno-aktualizacja', nazwa: 'Nowa wersja programu na komputer', stan: 'strona', pr: [500], opis: 'Zostaje w rogu ekranu, bo nie przerywa pracy. Dostaje polski i hiszpański, wcześniej było tylko po angielsku.', dzis: ['okno-aktualizacja-pc'], cel: ['c-okno-aktualizacja-pc'] }
    ] },
    { id: 'pedie', nazwa: 'Rondopedia i Throwinpedia', opis: 'Każda strona ma swój kolor, ale tę samą czcionkę tytułów, ten sam układ i ten sam zielony przycisk do TMC Studio.', ekrany: [
      { id: 'rondopedia', nazwa: 'Rondopedia', stan: 'strona', opis: 'Strona główna: szukanie, filtry i rondo tygodnia z przyciskiem „Edytuj w TMC Studio”.', dzis: ['rondo-home-pc', 'rondo-home-ipad', 'rondo-home-tel'] },
      { id: 'throwinpedia', nazwa: 'Throwinpedia', stan: 'strona', opis: 'Ten sam układ w niebieskim. Zamiast ronda tygodnia jest wybór strefy na boisku.', dzis: ['auty-home-pc', 'auty-home-ipad', 'auty-home-tel'] },
      { id: 'pedia-cwiczenie', nazwa: '1. Ćwiczenie w pedii', stan: 'strona', opis: 'Tu zaczyna się droga do tablicy. Zielony przycisk „Edytuj w TMC Studio” otwiera to ćwiczenie w edytorze.', dzis: ['rondo-cwiczenie-pc', 'auty-cwiczenie-ipad', 'rondo-cwiczenie-tel'] },
      { id: 'pedia-tablica', nazwa: '2. To samo ćwiczenie na tablicy', stan: 'robota', pr: [395], opis: 'Ćwiczenie jest na boisku, a w lewym górnym rogu stoją drzwi z nazwą strony. Na telefonie są dziś same drzwi bez nazwy, po zmianie powrót będzie w menu.', dzis: ['drzwi-pc', 'drzwi-ipad', 'drzwi-tel'], cel: ['c-menu-tel'] },
      { id: 'pedia-powrot', nazwa: '3. Powrót do pedii', stan: 'strona', pr: [381], opis: '„Wstecz” na samej tablicy najpierw pyta. „Wyjdź” prowadzi na stronę tego ćwiczenia, nie na stronę główną.', brak: 'Przycisk z drzwiami wychodzi dziś bez pytania. Ma pytać tak samo, PR jeszcze nie ma.', dzis: ['wyjscie-pc', 'wyjscie-ipad', 'wyjscie-tel'] },
      { id: 'strona-glowna', nazwa: 'Strona główna TMC Studio', stan: 'strona', opis: 'Wejście dla nowych osób, z animacją i przyciskiem do tablicy bez konta.', dzis: ['strona-pc', 'strona-ipad', 'strona-tel'] }
    ] },
    { id: 'strona-wybor', nazwa: 'Nowa strona główna', opis: 'Krystian wybrał B 31.12. Tu widać tylko górę strony. <a href="https://claude.ai/artifact/TYGBBj4BjCCxSRUjEfqiL5">Całe strony, z działającym boiskiem i filmami</a> są osobno, razem z wersjami, które odpadły.', ekrany: [
      { id: 'strona-b', nazwa: 'B. Boisko na wejściu', stan: 'strona', pr: [494, 495], makieta: 'TYGBBj4BjCCxSRUjEfqiL5', opis: 'Odwiedzający przesuwa zawodnika i od razu widzi gola. Dopiero potem strona pyta, czy zapisać film.', cel: ['c-strona-b-pc', 'c-strona-b-tel'] },
      { id: 'strona-e', nazwa: 'E. Krótka, na później pod reklamy', stan: 'propozycja', pr: [], makieta: 'TYGBBj4BjCCxSRUjEfqiL5', opis: 'Kartka ze strzałkami obok filmu. Kilka ekranów, najlepsza pod reklamy i rolki.', cel: ['c-strona-e-pc', 'c-strona-e-tel'] }
    ] },
    { id: 'admin', nazwa: 'Panel administratora', opis: 'Widzi go tylko właściciel i zespół. Na razie jest tu tylko nowy dział „Social Media”.', ekrany: [
      { id: 'social', nazwa: 'Social Media: plan i wyniki', stan: 'robota', pr: [], opis: 'Tydzień publikacji, lista rzeczy do zrobienia i odpowiedź na jedno pytanie: która publikacja dała nowe konta. Bez podłączania Instagrama.', brak: 'Liczby na makiecie są zmyślone. Dziś aplikacja nie zapisuje, skąd przyszło konto.', cel: ['c-social-pc', 'c-social-tel'] },
      { id: 'social-nowa', nazwa: 'Social Media: nowa publikacja', stan: 'robota', pr: [], opis: 'Bierzesz animację z TMC Studio, dopisujesz opis i dostajesz film, tekst i link do wrzucenia. Publikujesz sam.', brak: 'Podpowiedzi opisu można dodać później, bo to osobny koszt AI.', cel: ['c-social-nowa-pc', 'c-social-nowa-tel'] },
      { id: 'social-start', nazwa: 'Social Media: odpowiedź na „START”', stan: 'propozycja', opis: 'Komentarz „START” wysyła prywatną wiadomość z linkiem, a pytania czekają na człowieka.', brak: 'Odłożone, nic nie musisz robić. Wymaga weryfikacji firmy i zgody Mety, a na próbę wystarczy darmowa funkcja w Meta Business Suite.', cel: ['c-social-start-pc', 'c-social-start-tel'] }
    ] }
  ],
  uwagi: [
    { nr: 5, tekst: 'Aparat bez napisu, a PDF nie ma dla wybranego kroku animacji.', stan: 'zaakceptowane', gdzie: 'zapis', co: 'Makieta przyjęta 26.12. Czeka na wdrożenie.' },
    { nr: 7, tekst: 'Wyjście do Rondopedii nie pyta, czy na pewno wyjść.', stan: 'zaakceptowane', gdzie: 'pedia-powrot', co: 'Drzwi mają pytać tak samo jak „wstecz”. Czeka na wdrożenie.' },
    { nr: 8, tekst: 'Nie widać „Kopiuj link” w Udostępnij.', stan: 'zaakceptowane', gdzie: 'udostepnij', co: 'Link idzie na górę. Czeka na wdrożenie.' },
    { nr: 9, tekst: 'X jest za mały i nie zawsze w tym samym miejscu.', stan: 'w robocie', gdzie: 'panele', co: 'PR 401.' },
    { nr: 10, tekst: 'Styl napisu nie zmienia się po prawym przycisku.', stan: 'w robocie', gdzie: 'napisy', co: 'Poprawka w PR 405, wejdzie po zielonych testach.' },
    { nr: 13, tekst: 'Na komputerze konspekty są schowane i nie widać, na które dni są zrobione.', stan: 'w robocie', gdzie: 'konspekty', co: 'Wariant A: dni nad listą „Moje konspekty”, „Dodaj” na dole lewego menu. PR 418.' },
    { nr: 14, tekst: 'iPad i tablet z Androidem mają dwa menu i inne przyciski niż komputer.', stan: 'w robocie', gdzie: 'tablica-2d', co: 'Jeden zestaw pasków. Rozmiary tabletów z Androidem: 1280×712, 800×1192, 960×512 (8 cali w pionie, 600×872, ma układ telefonu). PR 418.' },
    { nr: 15, tekst: 'Telefon poziomo nie obraca boiska i nie da się tego ustawić.', stan: 'w robocie', gdzie: 'tablica-2d', co: 'Dwa kółka w rogu boiska: obrót i kłódka. Zmienia tylko widok. PR 418.' },
    { nr: 16, tekst: 'W 2,5D przyciski są krzywe i zasłaniają boisko.', stan: 'w robocie', gdzie: 'pokaz', co: 'Wariant A: paski aplikacji zostają, 2,5D stoi w miejscu boiska. PR 418.' },
    { nr: 17, tekst: 'Menu na telefonie i droga do konspektu są niejasne, nie ma łatwej zmiany języka.', stan: 'w robocie', gdzie: 'telefon-menu', co: 'Nowe menu z językami, „Narysuj nowe”, „Ta tablica” i powrót do konspektu. PR 418.' },
    { nr: 18, tekst: 'Na Androidzie film nie zapisuje się prosto do plików telefonu.', stan: 'w robocie', gdzie: 'zapis', co: '„Zapisz do galerii” na iPhonie i iPadzie, na Androidzie zapis prosto do Pobranych. PR 418.' },
    { nr: 19, tekst: 'Trudno złapać zawodnika palcem, grupy nie da się przesunąć, przybliżenie przesuwa boisko w lewo.', stan: 'w robocie', gdzie: 'tablica-2d', co: 'Większe pole dotyku, przesuwanie grupy, przybliżanie w miejscu palców. PR 418.' },
    { nr: 20, tekst: 'Sesję przegląda się nieintuicyjnie, a przycisk usuwania ćwiczenia jest malutki.', stan: 'zaakceptowane', gdzie: 'sesja-panel', co: 'Makieta poprawiona 27.12 po Twoim „lecimy”. Kod robi osobny wątek.' },
    { nr: 21, tekst: 'Nie da się zrobić linku do ćwiczenia ani do sesji.', stan: 'zaakceptowane', gdzie: 'link-sesji', co: 'Link do ćwiczenia razem z nowym panelem. Link do sesji jako drugi krok, bo wymaga zmiany w bazie i osobnego „tak”.' }
  ],
  nastepnyNr: 22,
  decyzje: [
    { nr: 1, przyjal: 'koordynator', pytanie: 'Czy przycisk z drzwiami „Rondopedia” ma pytać przed wyjściem?', dlaczego: 'W przyjętym opisie pyta tylko „wstecz”. W testach brak pytania jest zapisany jako błąd.', polecam: 'Tak, to samo pytanie w obu miejscach.' },
    { nr: 2, przyjal: 'koordynator', pytanie: 'Który zielony jest kolorem przycisków w edytorze?', dlaczego: 'Dziś są dwa obok siebie: „Udostępnij” ma ciemniejszy, a „2D” i pokaz jaśniejszy.', polecam: 'Ciemniejszy #2EE6A6 wszędzie w aplikacji.', kolory: ['#2EE6A6', '#75EFD0'] },
    { nr: 3, przyjal: 'koordynator', pytanie: 'Czy „Drukuj” zostaje w menu na telefonie?', dlaczego: 'Na komputerze osobnego przycisku nie będzie, bo PDF jest w oknie zapisu. PR 395 ma jeszcze „Drukuj” w menu.', polecam: 'Zostawić do czasu nowego okna zapisu, potem usunąć.' },
    { nr: 4, przyjal: 'koordynator', pytanie: 'Czy „Do druku” ma mieć własny przycisk na tablicy?', dlaczego: 'Makieta filmu ma go pod boiskiem, nowsza makieta zapisu już nie.', polecam: 'Nie. Wystarczy panel „Boisko”, klawisz W i „Wygląd pliku” przy zapisie.' }
  ],
  klikniecia: {
    stan: 'robota',
    przyjete: 'Przyjęte przez Krystiana 26 grudnia o 15:27, razem z całą listą. Najpierw uciekające boisko i podwójne dotknięcia, potem Esc, wstecz i reszta.',
    strona: 'WbV1WybkXD66U1ZvxG2enX',
    // [zasada, stan]
    zasady: [
      ['Jedno kliknięcie albo dotknięcie wybiera. Nic się nie przesuwa ani nie zasłania. Dotknięcie zawodnika otwiera koło.', 'robota'],
      ['Dwa kliknięcia otwierają do pracy: projekt, numer, treść napisu, podpis kroku.', 'robota'],
      ['Prawy przycisk i przytrzymanie robią to samo: otwierają koło.', 'robota'],
      ['Ten sam przycisk drugi raz zamyka to, co otworzył.', 'robota'],
      ['Esc, X i „wstecz” robią to samo i cofają jeden krok.', 'robota'],
      ['Pasek edycji wraca, gdy zaczynasz edycję. „Cofnij” i „Ponów” są widoczne przy każdym pasku na dole.', 'robota'],
      ['Świeżo otwarte okno przez 0,35 s nie reaguje na dotknięcia, żeby drugie stuknięcie nic nie uruchomiło.', 'robota']
    ],
    // [miejsce, dziś, ma być, jak bardzo przeszkadza, kto naprawia]
    miejsca: [
      ["Laptop, element na boisku", "1 kliknięcie otwiera panel z prawej, boisko maleje i ucieka o 130–210 px. Dwuklik gubi zaznaczenie zamiast otworzyć numer lub napis.", "1 zaznacza, boisko stoi. 2 otwierają numer lub napis.", "Bardzo", "W kolejce"],
      ["Biblioteka na dole", "Po 2 kliknięciach zostaje i zajmuje miejsce paska edycji.", "1 pokazuje projekt, 2 otwierają i chowają bibliotekę.", "Bardzo", "Wątek o bibliotece"],
      ["Telefon: „Dodaj”, „Boisko”. iPad: „2,5D”", "Drugie szybkie stuknięcie dodaje piłkę, otwiera „Widok” albo „Udostępnij”. Po PR 395 i 401 „2,5D” otwiera tak okno zapisu, także na telefonie.", "Drugie stuknięcie nic nie robi.", "Bardzo", "W kolejce"],
      ["Skład, Formacje, Widok, ćwiczenie, konspekt", "Pasek na dole zabiera cały pasek edycji, razem z Cofnij i Ponów.", "Cofnij i Ponów zostają widoczne.", "Średnio", "W kolejce"],
      ["Pisanie podpisu kroku lub nazwy projektu", "Wstecz pyta, czy wyjść z aplikacji.", "Wstecz kończy pisanie.", "Średnio", "W kolejce"],
      ["Focus: „Boisko”, „Nazwa i zapis”, „Reżyseria”", "Wstecz pyta o wyjście. Esc nie zamyka dwóch pierwszych.", "Esc i wstecz zamykają menu.", "Średnio", "W kolejce"],
      ["Menu „···” przy krokach", "Esc go nie zamyka.", "Esc zamyka.", "Średnio", "W kolejce"],
      ["Chmurki Wzrok, Obrys, Obszar", "Esc ich nie zamyka. Na Wzroku wstecz pyta o wyjście.", "Esc i wstecz zamykają chmurkę, efekt zostaje.", "Średnio", "W kolejce"],
      ["Focus na laptopie", "1 kliknięcie w zawodnika otwiera koło, a w zwykłym widoku tylko zaznacza. 2 otwierają koło i pole numeru naraz.", "Tak samo jak w zwykłym widoku.", "Średnio", "W kolejce"],
      ["iPad, zawodnik", "Przy włączonym Wzroku koło wymaga 2 dotknięć, bez Wzroku jednego.", "Zawsze jedno dotknięcie.", "Średnio", "W kolejce"],
      ["Biblioteka: grafika a ćwiczenie i konspekt", "1 kliknięcie w grafikę zostawia bibliotekę, w ćwiczenie lub konspekt ją zamyka.", "Wszystkie karty tak samo.", "Średnio", "Do dopilnowania w wątku o bibliotece"],
      ["iPad pionowo, powrót z ćwiczenia", "Wstecz otwiera inny projekt niż ten sprzed ćwiczenia (na koncie testowym).", "Wraca do tego samego projektu.", "Średnio", "W kolejce"],
      ["Otwarty konspekt, 2 razy „Konspekty” w menu", "Pierwszy raz pokazuje listę, drugi chowa listę razem z paskiem konspektu.", "Drugi raz wraca pasek konspektu.", "Mało", "W kolejce"],
      ["Aktywny krok", "Na laptopie i iPadzie 1 kliknięcie od razu otwiera pisanie podpisu.", "1 wybiera krok, 2 otwierają podpis. Telefon bez zmian: pokazuje opcje kroku.", "Mało", "W kolejce"],
      ["„?” na górnym pasku", "Drugi raz nie zamyka. Wstecz prowadzi do Konta, choć panel konta nie był otwarty.", "Drugi raz zamyka, wstecz wraca na tablicę.", "Mało", "W kolejce"],
      ["„Widok”", "Jego pasek zakrywa przycisk, więc nie da się go wyłączyć tym samym kliknięciem.", "Drugi raz zamyka, jak Skład i Formacje.", "Mało", "W kolejce"],
      ["Komunikat „Projekt wczytany”", "Zakrywa karty w bibliotece.", "Stoi nad paskiem biblioteki.", "Mało", "W kolejce"],
      ["Udostępnij i zapis otwarte z tablicy", "Esc i wstecz lądują w pokazie 2,5D.", "Wracają na tablicę.", "Średnio", "PR 401, sprawdzone"],
      ["Telefon: rzędy „Dodaj”, „Boisko”, opcje kroku", "Esc nie działa, wstecz pyta o wyjście.", "Zamykają rząd.", "Średnio", "PR 395, sprawdzone"],
      ["Telefon: rząd „Efekty”", "Esc nie działa, wstecz pyta o wyjście. PR 395 tego nie obejmuje.", "Zamykają rząd.", "Średnio", "W kolejce"]
    ]
  },
  sprzecznosci: [
    ['Osobny przycisk „Drukuj” na komputerze', 'Film i druk, 25.12: jest', 'Zapis i PDF, 26.12: nie ma, PDF jest w oknie zapisu'],
    ['Zamykanie zapisu, pokazu i Udostępnij', 'Film i druk, 23:48: X', 'Cofanie, 23:56: „← Tablica” albo „← Pokaz”'],
    ['Kolejność w oknie zapisu', 'Zasady edytora: najpierw zakres, potem plik', 'Zapis i PDF: najpierw plik, potem kroki'],
    ['Od jakiej szerokości są dwa przyciski zapisu', 'Film i druk: od 1280 px', 'Zapis i PDF: od 1440 px, węziej jeden „Zapisz”'],
    ['Konspekt na telefonie', 'Zasady edytora: tylko podgląd i PDF', 'Konspekt: pełne układanie na całym ekranie'],
    ['Najmniejszy napis w pliku', 'Film i druk: 3,2% krótszego boku', 'Napisy: 3,6%, przy małych ok. 3,2%'],
    ['Wielkość adresu przy znaku', 'Film i druk podaje 3,3%', 'PDF i znak: 3,1%, tak jest w PR 403'],
    ['Otwieranie stylu napisu', 'Napisy: panel sam po kliknięciu', 'PR 396: kolorowa kropka, bo panel zasłaniał dolny pasek']
  ]
};
