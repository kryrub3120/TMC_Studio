# Changelog

All notable changes to TMC Studio will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

- Okno limitu planu Free pisze poprawnie „Utworzone kroki: 10” zamiast „Utworzono 10 kroki”.
- Esc przy pytaniu „Usunąć?” zamyka tylko pytanie, a pasek biblioteki pod boiskiem zostaje otwarty.
- Małe obrazki w bibliotece i w panelu sesji mają nawierzchnię swojej tablicy (np. hala), a nie zawsze zieloną.
- PDF sesji i ćwiczenia pokazuje rysunek ćwiczenia tak, jak go zostawiłeś. Grafikę, z której powstało, bierze tylko wtedy, gdy ćwiczenie jest puste.
- Obrazek projektu w bibliotece pokazuje ostatnią zmianę, także zrobioną tuż przed wyjściem z projektu.
- „Opuść klub” i usunięcie trenera z klubu najpierw pytają, czy na pewno.
- Wspólny plan sesji: wpisy drugiej osoby pojawiają się od razu także wtedy, gdy szybko wypełniasz wiele pól, i po powrocie internetu.
- Wspólny plan sesji: oznaczenie „kto tu pisze” pokazuje się także po szybkim przejściu przez wiele pól.
- „Usuń klub” pyta w tym samym oknie co reszta aplikacji.

## [0.26.0] - 2026-12-31

- Każdy krok animacji może mieć własny czas: „Czas kroku” → „Krok N”. Działa w odtwarzaniu, 2,5D, filmie, GIF-ie i linkach.
- Numer i nazwisko zawodnika są na samej górze jego panelu.
- Miniatury ćwiczeń w sesji i PDF mają tę samą nawierzchnię co tablica (hala, tablica, futsal), a nie zawsze zieloną.
- Wszystkie okna mają jeden wygląd na komputerze, tablecie i telefonie: X zawsze w rogu ekranu, duże przyciski, Esc i „wstecz” zamykają po jednym oknie. Pytania („Usunąć „Rozgrzewka”?”) mówią, czego dotyczą.
- Zastąpienie grafiki przez gościa pyta w oknie aplikacji zamiast w okienku przeglądarki.
- Pytanie o dwie wersje tego samego pola w planie pokazuje obie i na telefonie nie chowa się już pod sesją.
- Cennik nie pokazuje już „Aktualny plan” przy Free komuś, kto ma Pro albo Team.
- „Zapisz film” na stronie głównej otwiera zapis z wybranym formatem, a sama akcja z tej strony nie zajmuje miejsca na tablicy bez konta, dopóki jej nie zmienisz.
- Pro i Team kupuje się w jednym oknie: cena, konto i płatność. Cennik pokazuje to, co dostajesz w każdym planie.
- Bez konta i w planie darmowym animacja ma do 10 kroków; dłuższe istniejące projekty działają jak dotąd.
- Strona główna: przy planie Pro najpierw cena miesięczna, a roczna obok jako tańsza.

- Strona główna pokazuje budowanie 1-4-2-4 od bramki: akcja gra sama na górnym boisku i można w niej ściągnąć dziesiątkę w dół, a pod spodem jest duży film 2,5D z tą samą akcją i nowy film z iPada.
- Nowa strona główna „Boisko na wejściu”: na górze można przeciągnąć zawodnika, obejrzeć akcję (także w 2,5D) i otworzyć ją w edytorze bez konta. Niżej efekty pracy, iPad, plany według tego, kogo trenujesz, autor i pytania.

- Link do sesji i do tablicy: na małym ekranie podpis kroku nie leży już na znaku TMC Studio.
- TMC Admin: przycisk „Usuń szkic” usuwa po potwierdzeniu szkic, którego nie ma na stronie. Ćwiczenie zapisane przez trenera zostaje.
- TMC Admin ostrzega przed publikacją, gdy strzałka nie ma opisu kroku o swoim numerze albo liczba zawodników nie zgadza się z rysunkiem.
- TMC Admin: tłumaczenie ćwiczeń korzysta ze słownika ponad 90 pojęć piłkarskich po angielsku i hiszpańsku.
- TMC Admin: ćwiczenie wpisane po polsku samo tłumaczy się na angielski i hiszpański przy publikacji; teksty można sprawdzić i poprawić w panelu.
- Panel strzałki pokazuje skrót `Shift+N` przy numerowaniu kolejnych strzałek.
- Zmiana zrobiona po zamknięciu karty albo przerwaniu sieci w trakcie zapisu nie tworzy już kopii projektu „(z tego urządzenia)”.
- Cennik jest też w stopce stron publicznych, więc na telefonie można do niego dojść z każdej z nich.
- TMC Admin: całe ćwiczenie (tytuł, opis, kroki, wskazówki i nazwy kroków na rysunku) można wpisać też po angielsku i hiszpańsku. Gotowy język pojawia się na stronie po publikacji.
- Kilka elementów zaznaczonych z Shiftem przesuwa się razem także wtedy, gdy chwycisz piłkę albo napis; zablokowana piłka i napis od razu przestają się przesuwać.
- Zmiany zrobione bez internetu wysyłają się same po powrocie połączenia, także po odświeżeniu lub ponownym otwarciu strony; wcześniej czekały na następną zmianę, choć pasek mógł pokazywać „Zapisano”.
- Ćwiczenie utworzone z grafiki albo z podłączoną grafiką zachowuje kolory, tło i rozmiar napisów z tej grafiki.
- Shift (albo ⌘/Ctrl) i klik dodaje do zaznaczenia kolejny element, także zawodnika; wcześniej poprzednie zaznaczenie znikało.
- Dwa kliknięcia w środek lub koniec strzałki też otwierają jej ustawienia.
- Kolejność ćwiczeń w sesji zmienia Alt i dowolna strzałka, a lista skrótów pokazuje właściwe klawisze (⌥↑/↓). Skrót nie zmienia już przy tym grubości linii na tablicy.
- Komunikat o formacji i nowy napis na tablicy są w języku trenera.
- Zmiana języka na stronie głównej, w cenniku i na innych stronach publicznych zmienia też adres, więc zostaje po odświeżeniu. Nieistniejący adres pod /pl/ i /es/ pokazuje stronę 404 w tym języku.
- Ćwiczenie otwarte z biblioteki (Rondopedia, Throwinpedia, Defensopedia) ma nazwy kroków w języku trenera: po angielsku i hiszpańsku zamiast po polsku; działa też dla ćwiczeń dodanych do planu treningowego.
- Ćwiczenie dodane do otwartej sesji przed chwilą można od razu z niej usunąć: usunięcie się zapisuje i po odświeżeniu nie wraca.
- Zmiana zrobiona w chwili, gdy otwiera się inny projekt, zapisuje się tam, gdzie powstała.
- Strona z linkiem do animacji pokazuje napisy w kolorach i rozmiarze wybranych przez trenera.
- Polska strona główna i podpowiedzi nie mają już angielskich wtrąceń („coaching points”, „Low block”), a karta strony 404 ma tytuł w języku strony.
- Dwa kliknięcia w strzałkę, strefę, piłkę lub sprzęt otwierają panel z ustawieniami elementu.
- Menu folderu i projektu w bibliotece działa z klawiatury i nie zgłasza błędu; Esc i „wstecz” zamykają samo menu.
- Po wylogowaniu biblioteka nie pokazuje już nazw folderów poprzedniego konta.
- Niewysłane zmiany drużyny są zapisane jawnie z jej ID i osobno dla każdej karty; najnowsza zmiana zastępuje poprzednią, prywatna drużyna z innej karty nie trafia już do drużyny klubu, a zmiany z kilku kart łączą się bez przywracania wysłanych. Praca gościa wraca do drużyny konta jako niewysłana zmiana. Drużyna klubu nie jest wysyłana do ustawień konta.
- Drużyna klubu nie jest już nadpisywana prywatną drużyną z ustawień konta ani zamieniana w prywatną po odejściu z klubu.
- Zapis planu klubu nie wiesza już kolejki zapisów: szkic znika, a zapis planu z tablicy i kolejne zapisy dochodzą do końca.
- Podgląd na żywo na tablicy działa: CSP pozwala na połączenie WebSocket z Supabase.
- „Zgłoś błąd” po udanej wysyłce pokazuje podziękowanie. Wcześniej zgłoszenie dochodziło, a strona pisała, że się nie udało.
- „Kontynuuj z Google” znów loguje. Od 28 grudnia Chrome wracał z Google na tablicę bez zalogowania; „wstecz” zaraz po zalogowaniu może znów pokazać stronę Google.
- Na stronie znów działają: zaproszenia do klubu, usuwanie konta, pobieranie danych konta, zapytanie o ofertę klubową i zgłoszenie błędu (adresy `/api/*` trafiały na stronę 404).
- Nowa sesja, ćwiczenie, grafika i animacja nie tworzą już po odświeżeniu kopii poprzedniej tablicy: przerwane tworzenie wraca do poprzedniej tablicy, a nowy projekt zostaje w tej przeglądarce także, gdy chmura nie odpowiedziała.
- W Ustawienia → Konto jest przycisk „Pobierz moje dane”, który zapisuje plik JSON z danymi konta i projektami.
- **Boisko** nie oddala się już poniżej widoku całego boiska (wyjątek: Focus na telefonie, gdzie przyciski leżą na
  boisku).
- **Eksport danych konta** zawiera wersję i godzinę akceptacji regulaminu z zakładania konta.

- Na telefonie nie łamią się już wyrazy w strefach Throwinpedii, w tabeli planów sklepu (Pass) i w dolnym menu bibliotek. W cenniku przy „5 ×” jest kwota, a we wpisie „Strata po aucie” poprawiona literówka.
- Pełny skład mówi teraz wprost o limicie (Free: 11 w składzie; Pro i Team: 35 na drużynę). „+ Zawodnik” i „Wklej listę” pokazują dymek także na iPadzie i telefonie.
- Trener z Passem, który kupuje Team, najpierw widzi ostrzeżenie: co ma teraz, co dokupuje, ile razem płaci i że TMC Studio Pro płaci dwa razy. Obie subskrypcje zostają.
- Po hiszpańsku Pro kosztuje 9 € miesięcznie i 90 € rocznie, a Team 29 € i 290 €. Kto płaci już w innej walucie, płaci w niej dalej, bo Stripe nie pozwala na dwie waluty u jednego klienta. Team miesięczny ma w Stripe nową cenę, bo do użytej nie dało się dodać euro; stara dalej liczy się jako Team.
- Usunięty otwarty projekt od razu znika z boiska (otwiera się inny albo pusta tablica), więc nie zapisuje się po cichu jako nowa kopia i nie blokuje „Przywróć” na planie Free. „Cofnij” też pilnuje limitu.
- Osobny zakup Defensopedii Premium jest przygotowany za jednym przełącznikiem w kodzie, który zostaje wyłączony. Na stronach nadal widać „Wkrótce”.
- Przejście z Premium biblioteki (Rondopedia, Throwinpedia, Defensopedia) na Pass zmienia istniejącą subskrypcję. Pozostałe opłaty, które Pass już obejmuje, przestają się odnawiać.
- Przejście z Pro na Team (i z Pro na Tactics Made Clear Pass) zmienia istniejącą subskrypcję: Stripe pokazuje dopłatę za resztę okresu i klient ją potwierdza. Wcześniej powstawała druga subskrypcja i płacił za obie.
### Link do sesji treningowej
- W panelu sesji przycisk „Link” tworzy stronę do wysłania (`/s/…`): nazwa, dzień, ćwiczenia, minuty, rysunki i animacje. Godzinę z miejscem, notatki i nazwiska włącza trener; składu, sztabu, celów i obciążeń nie ma w linku nigdy.
- Ćwiczenie z Rondopedii, Throwinpedii i Defensopedii ma przycisk do swojej strony zamiast rysunku.
- Linki do sesji są na liście „Udostępnione linki”, w tym samym limicie co animacje. Baza: migracja `20261231150000_shared_sessions`.

- iPhone i iPad: dotknięcie pola z tekstem (np. nazwy tablicy) nie przybliża już strony.
- Po zalogowaniu z okna animacji konto Pro nie dostaje już propozycji kupna Pro, zanim wczyta się plan.
- „Kontynuuj z Google” w oknie animacji nie pozwala na kolejne dotknięcia, gdy strona już przechodzi do Google.
- Konta, które już płaci za Pro (albo ma je z Pass) lub Team, nie da się obciążyć za ten sam albo niższy plan drugi raz; zamiast „Checkout nieudany” jest wyjaśnienie. Przejście z Pro na Team działa jak dotąd.
- Duży telefon w poziomie ma ten sam górny pasek co w pionie, a wąskie okno na komputerze lewe menu z „Dodaj na tablicę”. Wcześniej przyciski na górze nachodziły na siebie i znikała nazwa projektu.
- Zamknięcie okna w trakcie zapisu filmu mówi „Przerwano zapis filmu” i pozwala zacząć jeszcze raz.
- Gość przy wyjściu widzi, że tablica zostaje w tej przeglądarce.
- Zmiana ustawień u gościa nie zgłasza już błędu „Not authenticated”.
- Komunikat na dole staje nad opcjami efektu, a nie na nich.
- Linki do X w ustawieniach prowadzą do @TMCstudio i @K_Rubajczyk.
- „Zapisz” w oknie zapisu czeka, aż obraz będzie gotowy. Wcześniej kliknięcie tuż po otwarciu okna nie robiło nic.
- Test produkcji (smoke) rusza po każdym wdrożeniu i czeka na opublikowanie nowej wersji (`/version.json`).
- Gładzik: szczypanie przybliża dwa razy mocniej (wystarcza jedna ręka), a tablica przerysowuje się raz na klatkę, bez przeliczania całej strony.
- Po zalogowaniu na szerokim ekranie język jest w górnym pasku.
- Język wybrany w aplikacji zostaje po odświeżeniu, także po wejściu z linku z `?lang=`.
- Przejście ze strony publicznej (np. angielskiej „/”) na tablicę nie zmienia już wybranego języka na język tamtej strony.

### Dane konta na wspólnym komputerze
- Naprawione: po wylogowaniu skład i sztab zostawały w przeglądarce i trafiały na następne konto. Teraz zostają przy swoim koncie i wracają po ponownym zalogowaniu. Praca gościa nadal przechodzi na konto, na które się zaloguje.

### Zakładanie konta: regulamin i powitanie
- Przy każdym przycisku, który może założyć konto (okno logowania, także link do logowania, panel konta przy eksporcie i udostępnianiu, strony bibliotek): akceptacja regulaminu, 16 lat i link do polityki prywatności w języku użytkownika.
- Nowe konto (także przez Google) dostaje raz mail „Witamy” z regulaminem w załączniku; na koncie zapisuje się wersja regulaminu i godzina akceptacji (bez migracji bazy).

## [0.25.0] - 2026-12-27

### Stare tabele Team (2026-12-27)
- Baza: usunięte puste tabele pierwszej wersji Team (migracja `20261231100000`).

### Nowe okno logowania i rejestracji (2026-12-27)
- Jedno okno: „Kontynuuj z Google” na górze (jeden klik), pod nim email i hasło. Na telefonie zajmuje cały ekran.
- „Załóż konto” ma dwa pola: email i hasło (co najmniej 8 znaków). Bez imienia i powtarzania hasła.
- Email zostaje w polu przy przejściu między logowaniem, rejestracją i resetem hasła.
- Po wysłaniu linku ekran „Sprawdź skrzynkę”: „Wróć na tablicę”, „Zmień email”, „Wyślij ponownie”.
- Link do logowania bez hasła jest na ekranie „Nie pamiętam hasła”.
- Błędy logowania w języku aplikacji. Przerwane logowanie Google wraca do okna z komunikatem.
- Regulamin i Polityka prywatności pod formularzem. Ekrany resetu hasła i powrotu z logowania mają wygląd okna.
- Logowanie Apple jest przygotowane, ale ukryte (`APPLE_SIGN_IN_ENABLED` w `AuthModal.tsx`).

### Górny pasek (2026-12-27)
- Przyciski **Focus** i **Zaloguj się** mają tę samą wysokość co reszta paska.

### Gładzik i przybliżanie (2026-12-27)
- Przybliżanie dwoma palcami jest płynne: boisko nie drga i nie przeskakuje. Szczypanie przybliża wyraźniej, także w Safari.
- Naprawione: po oddaleniu boisko uciekało w lewy górny róg, a po mocnym przybliżeniu nie dało się dojechać do prawej i dolnej krawędzi.

### Logowanie przez Google (2026-12-27)
- Naprawione: „Kontynuuj z Google” znowu przechodzi do Google. Od 26.12 zamknięcie okna logowania przerywało to przejście.
- Po powrocie z Google przyciskiem „wstecz” można kliknąć logowanie jeszcze raz.

### TMC Admin: klucze w sejfie (2026-12-27)
- Klucze Google, Stripe do zmian i Buffera są czytane z sejfu Supabase (Vault), bo w Netlify nie mieszczą się w limicie 4 KB. Kolejny klucz nie wymaga zmiany w bazie.

### Wiele drużyn naraz (2026-12-27)
- Klub: **Wklej listę drużyn** w Ustawienia → Klub. Jedna nazwa w wierszu; powtórki są pomijane, wchodzą wszystkie drużyny albo żadna.
- Lista drużyn jest zwinięta: jeden wiersz na drużynę, sztab po kliknięciu.
- Naprawione: właściciel Klubu i Teamu widzi nazwiska i e-maile pozostałych trenerów (wcześniej identyfikator i puste pole przy sztabie).

### Usuwanie składów w Klubie (2026-12-27)
- Gdy drużyna Klubu ma więcej niż dwa składy, w Ustawienia → Skład i stroje można usunąć wybrany (z potwierdzeniem). Grafiki się nie zmieniają.
- Po zakupie planu Team przycisk „Utwórz Team” prowadzi od razu do zakładania Teamu (nazwa i pytanie o swoją drużynę).

### Team i Klub (2026-12-27)
- **Team** (do 5 trenerów) i **Klub** (wiele drużyn ze sztabami). Klub nie ma ceny: na cenniku jest zapytanie o wycenę.
- Zaproszenia z rolą i drużyną, nowa rola koordynatora, drużyny i sztaby w Ustawieniach.
- Bazy ćwiczeń Moje i Team albo Moje, Sztab i Klub. Do bazy Klubu trafia kopia bez nazwisk; trener proponuje, koordynator przyjmuje.
- Praca na żywo: jedna sesja na dzień w drużynie, konspekt piszą wszyscy naraz, rysuje jedna osoba z przyciskiem „Przejmij rysowanie”.
- W drużynie Klubu można zapisać dowolną liczbę składów; na boisku są dwa wybrane.
- Lista projektów pobiera tablicę tylko wtedy, gdy się zmieniła.
- Wspólny kosz pokazuje, kto usunął. Po końcu planu wspólne rzeczy są tylko do odczytu.
- Naprawione: lista członków w oknie zespołu nie wczytywała się.

### Drużyna i bezpieczny zapis (2026-12-27)
- Ustawienia → Skład i stroje: **Twoja drużyna** z nazwą i dwoma składami. Skład, sztab bez konta, grupy, miejsce i godzina treningu są zapisane w drużynie na koncie.
- Darmowy plan: skład do **11 zawodników** (było 5).
- Zapis z drugiego urządzenia nie kasuje zmian: konspekt łączy pola i ćwiczenia, a gdy rysunek zmienił się na obu, druga wersja zapisuje się jako kopia.
- Baza gotowa pod Team i Klub (składy, sztaby, prawa, limity); praca klubu zostaje w klubie. Zakup Team przestał używać starych tabel.

### Wydruk sesji, kosz i panel „Dodaj” (2026-12-27)
- Przycisk PDF sesji otwiera okno z układami: Na trening (1 strona), Minimalny, Średni, Pełny. Wydruk ma wszystkie wpisane pola; można go wydrukować czarno-biało.
- Czarno-biały wydruk rozróżnia drużyny: czarna, biała z grubą obwódką, paski, jasnoszara; bramkarz ma drugą obwódkę.
- Usunięty projekt trafia na 7 dni do **kosza** w Bibliotece. Od razu jest „Cofnij”, a link dla zawodników wraca razem z projektem.
- „Dodaj na tablicę” jest na dole lewego paska i znika przy listach. Ikonki w panelu wyglądają jak na boisku, doszedł mały rebounder, płotek ma biało-czerwoną belkę.
- „Wyczyść krok” przy krokach (z pytaniem i Cofnij) oraz „+ Ta grafika” na karcie sesji.

### Google Analytics na stronach (2026-12-27)
- Umami i Plausible zastępuje jedna usługa Google Analytics 4 (`VITE_GA_ID`; bez niej nic się nie ładuje).
- Skrypt Google ładuje się dopiero po „Akceptuję”. Stara zgoda pyta ponownie, stara odmowa zostaje.
- Z adresów znikają parametry (poza `utm_*`), identyfikatory i tokeny. Reklamy i Google Signals wyłączone.
- Nowy tekst banera, polityki cookies i prywatności (PL/EN/ES), wersja dokumentów 2026-12-27.

### TMC Admin: zespół, sprawdzanie ćwiczeń, kanały i statystyki (2026-12-27)
- Jedna osoba może mieć kilka ról; nowa rola „Social media” przygotowuje wpisy, które zatwierdza właściciel.
- Autor wysyła ćwiczenie do sprawdzenia, właściciel odsyła je z uwagą albo publikuje dokładnie tę wersję.
- Social Media: lista naszych kont, wpis z opublikowanego ćwiczenia na kilka kont po polsku, angielsku i hiszpańsku, limity znaków. Ćwiczenie Premium daje tylko tytuł i cel.
- Statystyki i SEO: Search Console, Google Analytics i nowe subskrypcje, pobierane raz na dobę. Bez klucza ekran mówi „Niepodłączone”.
- Płatności: kody rabatowe, zwroty i anulowanie subskrypcji z panelu (potrzebny klucz `STRIPE_ADMIN_WRITE_KEY`; nie sprawdzone jeszcze na trybie testowym Stripe).
- Oferty: PDF z logami i podpisem po polsku, angielsku i hiszpańsku, podgląd i wysyłka przez Postmark do jednej osoby. Wysłanej oferty nie da się zmienić. Wzór „Klub” czeka na funkcje klubowe.
- Social Media: publikacja na Instagram, Facebook i X przez Buffera z zaplanowaną datą, sprawdzenie stanu i zasięgi raz na dobę (potrzebny klucz `BUFFER_API_KEY`; nie sprawdzone na prawdziwym koncie Buffer).

### Telefon, iPad i tablety z Androidem (2026-12-26)
- Palcem łatwiej złapać zawodnika, zaznaczoną grupę przesuwa się razem, a przybliżanie trzyma miejsce pod palcami.
- Na telefonie i tablecie w rogu boiska są dwa kółka: obrót boiska i kłódka obrotu. Zmieniają tylko widok, nie tablicę.
- 2,5D na telefonie i tablecie stoi w miejscu boiska, a paski aplikacji zostają.
- Nowe menu telefonu ze zmianą języka i prostsza droga: sesja → „Narysuj nowe” → z powrotem do sesji.
- Nazwy: **grafika** (samo boisko), **ćwiczenie** (grafika z opisem i czasem), **sesja treningowa** (zbiór ćwiczeń). Po angielsku Graphic, Drill, Session; po hiszpańsku Gráfico, Ejercicio, Sesión.
- iPad i tablety z Androidem mają jeden zestaw pasków, także w Focusie.
- Komputer: nad listą konspektów widać dni z planem, „Dodaj” jest na dole lewego menu.
- Film: „Zapisz do galerii” na iPhonie i iPadzie, na Androidzie zapis prosto do Pobranych.
- Górny pasek bez logowania: ustawienia jako duże kółko, obok widoczny wybór języka, ciemny napis „Zaloguj się”.

### Naprawy z testów na Macu i iPadzie (2026-12-26)
- Poza liniami jest strefa robocza 2,5 m: zawodnik, piłka, sprzęt, strzałka i ruch nie wyjdą dalej. Boisko w plikach stoi zawsze na środku.
- Plik widziany z góry nie ma cieni pod zawodnikami. Zapis „każdy krok osobno” na komputerze to jeden ZIP. PDF mieści 1, 2, 4 albo 8 plansz na stronie.
- Koło zawodnika z włączonym Wzrokiem zostawia otwór na uchwyt obrotu; „Wzrok” jest na pierwszym poziomie, „Kopia” w „Więcej”.
- Na tablecie podpis pisze się w jednej linii nad klawiaturą; kolory i miejsce pod przyciskiem „Wygląd”.
- „Udostępnij” ma dwie zakładki: „Utwórz link” (nic się nie pobiera) i „Zapisz film”. Odbiorca linku widzi samą animację i przycisk „Zrób takie za darmo w TMC Studio”.
- Nowy konspekt pyta o datę (podpowiada pierwszy wolny dzień). Wybrana karta w bibliotece ma czerwony kosz z potwierdzeniem.

### Social Media w panelu (2026-12-26)
- Krótkie linki `tmcstudio.app/r/<kod>` liczą wejścia (bez danych o osobie), plan tygodnia i publikacje w TMC Admin, strona `tmcstudio.app/ig`.
- Zapis, z którego linku przyszło konto, jest przygotowany i wyłączony do potwierdzenia podstawy prawnej.

## [0.24.0] - 2026-12-26

### X i „← Nazwa” w prawym górnym rogu (2026-12-26)

- Pokaz, zapis i udostępnianie: „← Tablica” lub „← Pokaz” w rogu ekranu (48 px). Okno otwarte z tablicy wraca do tablicy.
- Paski, panele i okienka mają ten sam X po prawej; konto ma „← Konto” na podstronach; Focus ma „Focus ×”.
- Panele „Dodaj” i „Boisko” otwierają się z prawej.

### Okno „Save image / PDF” (2026-12-26)
- Aparat i pasek mają napis „Zapisz obraz / PDF” (węziej „Obraz / PDF”). „Export” zniknął; obok jest „Zapisz film”.
- PDF jednego wybranego kroku albo wszystkich, domyślnie „Do druku”, z podglądem kartek. JPG i SVG są w tym samym oknie.
- W „Udostępnij” link stoi na samej górze; ćwiczenie z biblioteki pokazuje tam powód braku linku.

### Udostępnione linki w panelu konta (2026-12-26)
- **Konto → Udostępnione linki** (i „Wszystkie Twoje linki” w Udostępnij): skopiuj, otwórz albo wyłącz każdy link, także z usuniętej lub niezapisanej tablicy.
- Link nie ma terminu ważności. Wyłączenie pyta o potwierdzenie i jest ostateczne.
- Testy bazy potwierdzają, że usunięcie projektu albo konta wyłącza link.

### Drzwi do Rondopedii pytają (2026-12-26)
- Przycisk z drzwiami (także „Wróć do Rondopedii” w menu telefonu) zadaje to samo pytanie co „wstecz”, zanim wyjdzie z tablicy.

### Jeden zielony w edytorze (2026-12-26)
- Przyciski i zaznaczenia w paskach boiska i w pokazie mają ten sam zielony co reszta edytora. Kolory napisów na boisku się nie zmieniają.

### Telefon w pionie: druk i krótsze nazwy (2026-12-26)
- Przy włączonym druku kafelek „Boisko” jest zaznaczony i ma ikonę drukarki.
- Po hiszpańsku przycisk dodawania ruchu to „Mov.”, żeby kroki mieściły się na wąskim ekranie.

### Klub: przekazanie własności działa (2026-12-26)
- „Przekaż własność klubu” kończyło się błędem bazy za każdym razem (migracja `20261226150000`).
- Przed przekazaniem widać, że subskrypcja Team nie przechodzi razem z klubem.

### Zakupy z Wielkiej Brytanii wstrzymane (2026-12-26)
- Do rejestracji VAT w UK nie sprzedajemy klientom z Wielkiej Brytanii i wyspy Man: płatność odmawia z komunikatem, a subskrypcja z brytyjskim adresem jest od razu anulowana (#397).

### Zasady kliknięć (2026-12-26)
- Na komputerze jedno kliknięcie tylko zaznacza, także w Focusie. Panel z prawej otwiera wyłącznie jego uchwyt, więc boisko nie ucieka.
- Na telefonie i iPadzie drugie szybkie dotknięcie nie uruchamia tego, co właśnie się otworzyło.
- Podpis kroku: jedno kliknięcie wybiera krok, dwa otwierają pisanie. Telefon bez zmian.
- Esc i „wstecz” zamykają menu Focusa, opcje kroku, chmurki Wzrok, Obrys i Obszar, rząd „Efekty” na telefonie i kończą pisanie.
- „?” drugi raz zamyka pomoc; „wstecz” nie pokazuje po niej konta.
- Koło zawodnika otwiera się jednym dotknięciem także przy włączonym Wzroku i Rękach (obrót: przeciągnij stożek albo zamknij koło).
- Cofnij i Ponów są widoczne przy Składzie, Formacjach, Widoku, ćwiczeniu i konspekcie. „Widok” zamyka ten sam przycisk.
- Pomoc wraca przyciskiem „← Pomoc” w prawym górnym rogu; okno po zakupie ma X.
- Po ćwiczeniu lub konspekcie wraca ta sama grafika. Drugie „Konspekty” oddaje pasek konspektu. Komunikaty stoją nad biblioteką.

### Koło prawego kliknięcia przy napisie (2026-12-26)
- „Kolor” w kole otwiera wygląd napisu (kolor, tło, wielkość), więc zmianę od razu widać.
- Pasek formatowania nie zasłania już koła.

### Konspekt: cały konspekt, panele, telefon i skróty (2026-12-26)
- „Dodaj ćwiczenie” i „Więcej” to panel na całą wysokość obok boiska; ćwiczenia można szukać po nazwie, celu i numerze oraz zawęzić kategorią i folderem.
- „Cały konspekt” (`Shift+F`) pokazuje listę w miejscu boiska i zastępuje osobną stronę. Na telefonie konspekt jest na cały ekran, na iPadzie w pionie panel jest pod boiskiem.
- Wybór zajętego dnia pyta „Otwórz tamten / Zostaw”, po przeniesieniu konspektu jest „Cofnij”.
- Nazwa konspektu nie zawiera już daty, także z własnego szablonu; data pokazuje się obok i w nazwie pliku.
- Telefon: w menu ☰ pozycja „Dodaj do konspektu” dodaje otwartą tablicę.
- Skróty konspektu na liście skrótów, w palecie `⌘K` i w dymkach; na ćwiczeniu strzałki, `Option`+strzałki, `−`/`+`, `Delete`.

### TMC Studio: większy znak pod boiskiem na obrazkach
- PNG, JPG, GIF i SVG z tablicy mają tło w kolorze boiska aż do brzegu, a znak TMC Studio z adresem stoi pod liniami (pion: po lewej, poziom: po prawej). SVG wcześniej nie miał znaku.
- Znak na obrazkach, filmie i GIF-ie jest większy (postać 5,2%, adres 3,1% krótszego boku), w pełnym kryciu i czytelny na białym boisku.

### Wygląd pliku: Kolor, Do druku, Czarno-białe (2026-12-26)
- Przy włączonym widoku do druku pokaz, film, GIF, obraz i Udostępnij mają białe tło, w 2D i 2,5D (dotąd wychodziły zielone).
- W oknach „Co zapisać?” i „Udostępnij” można wybrać wygląd samego pliku. Tablica się nie zmienia.

### Widoczne „?” (2026-12-26)
- Przycisk pomocy to okrągłe „?” na górnym pasku od tabletu w pionie w górę (dotąd tylko na szerokim ekranie).

### Mały komunikat zamiast konfetti (2026-12-26)
- Komunikaty są na dole nad paskiem, z ✓, i zostają 4 sekundy. Błąd zostaje, aż zamkniesz go X.
- Pierwszy element na boisku nie wyrzuca już konfetti.

### Biblioteka pod boiskiem: otwieranie (2026-12-26)
- Jedno kliknięcie pokazuje projekt na boisku, lista zostaje. Dwa kliknięcia (albo dwa stuknięcia, Enter na pokazanym) otwierają go, chowają listę i przywracają pasek edycji.
- Przełączenie projektu nie gubi nowej, jeszcze niezapisanej tablicy; gdy zapis się nie uda, projekt się nie przełącza.

### Telefon w pionie: górny pasek i menu (2026-12-26)
- Na telefonie u góry jest jeden rząd: menu, nazwa ze stanem zapisu, „Zapisz” i „Udostępnij”. Reszta (Biblioteka, Nowa animacja, Konspekt, Drukuj, Skład, Formacje, Focus, Pomoc, Konto) jest w menu.
- Wstecz, Esc i X zamykają menu oraz otwarty rząd narzędzi.
- Przeciągany palcem zawodnik ma pierścień, a jego numer widać nad palcem.
- Nowa animacja utworzona na telefonie w pionie ma boisko pionowe.

### Napisy po swojemu (2026-12-26)
- Kolor, tło i wielkość napisów trenera: dla wszystkich albo tylko dla jednego.
- „Zapamiętaj dla nowych projektów” i „Przywróć wygląd TMC”. Zapisane projekty i linki się nie zmieniają.
- Panel napisu na boisku otwiera kolorowa kropka w pasku tekstu; przy Podpisie jest w polu wpisywania.

### Wstecz i Esc zamykają wszystkie okna i paski (2026-12-26)
- Wstecz w przeglądarce zamyka teraz także pokaz 2,5D, okno zapisu, konto i jego podstrony, bibliotekę, panele Dodaj i Boisko, paski Skład i Widok, Focus i menu. Jedno naciśnięcie, jeden krok.
- Esc zamyka też panel Dodaj i Boisko, pełną bibliotekę, Focus i ekran ćwiczenia. Najpierw zdejmuje zaznaczenie.
- Na komputerze i iPadzie obok drzwi zawsze widać nazwę Rondopedii itp.

### Nowy układ konspektu i PDF ćwiczenia (2026-12-26)
- Konspekt: jedna data, nazwy na osi czasu, dane w jednym rzędzie, wskazówki w punktach, sprzęt, organizacja i uwagi obok siebie; boisko wypełnia cały obrazek.
- PDF ćwiczenia to pionowe A4 z prawdziwym tekstem i dużym boiskiem.
- „Drukuj” na stronie ćwiczenia i konspektu drukuje ten sam PDF ze znakiem (na telefonie i iPadzie zapisuje plik).

### Okno „Co zapisać?” z wyborem boiska w pliku
- „Co zapisać?” stoi w kolumnie obok podglądu (na telefonie pod nim), tak jak „Udostępnij”.
- „Boisko w pliku: Pionowo / Poziomo” obraca boisko tylko w zapisywanym pliku; tablica zostaje, jak była.
- Pod podglądem: kształt i wielkość pliku w pikselach oraz pauza.

### TMC Studio: nazwa i termin konspektu na pasku (porcja 2)

- Nazwa i data konspektu są stale na dolnym pasku; okienko „Nazwa i termin” z kalendarzem (`Shift+W`), otwiera się też po „Dodaj do konspektu”.
- Domyślna nazwa nowego konspektu nie ma daty. Data wpisana w nazwę przechodzi do kalendarza.
- Wybór wolnego dnia przenosi konspekt na ten dzień. Stan zapisu obok sumy minut, z „Ponów” przy błędzie.

### TMC Studio: listy w lewym menu (nowy konspekt, porcja 1)

- Lewe menu: Biblioteka, Grafiki, Ćwiczenia i Konspekty rozwijają listy pod boiskiem, pierwszy kafelek zakłada nowy.
- Konspekty mają kalendarz; szukanie działa też po dacie i nazwie ćwiczenia.
- Skróty przy otwartej liście: 1, 2, 3, N, K. Shift+T otwiera i zamyka pasek konspektu.

### Telefon: dwa rzędy na dole (2026-12-26)
- Na telefonie kroki, „− / Ruch +” i narzędzia (Cofnij, Ponów, Dodaj, Efekty, Boisko, 2,5D) są w dwóch rzędach pod boiskiem; poziomo w jednym.
- Usunięcie ruchu pyta „Usunąć ruch 2?” (na telefonie). Udostępnij jest w górnym pasku.

### Wstecz nie wyrzuca z TMC Studio (2026-12-25)
- Wstecz w przeglądarce zamyka po kolei to, co ostatnio otwarte (na razie: logowanie, cennik, okno limitu i okno po zakupie).
- Gdy nie ma czego zamknąć, pojawia się pytanie o wyjście (z nazwą Rondopedii itp., jeśli stamtąd przyszedłeś); czeka na zapis ostatniej zmiany, a drugi wstecz wychodzi.
- Powrót do Rondopedii / Throwinpedii / Defensopedii ma ikonę drzwi zamiast strzałki.

### TMC Studio: strona animacji i wyłączanie zgłoszonego linku
- **Link w poście** prowadzi do strony `/a/…` z odtwarzaniem i „Otwórz i zmień”. Można go skopiować i wyłączyć, a w poście pominąć.
- **Na stronę** trafia tylko to, co widać w animacji; nazwiska tylko na życzenie. Ćwiczenia z biblioteki nie mają publicznego linku.
- Baza: migracja `20261223230000_add_shared_animations` (nowa tabela i funkcje).
- **TMC Admin, Użytkownicy:** właściciel i obsługa mogą wyłączyć zgłoszony link, z powodem zapisanym w dzienniku zmian.

### PDF-y ze znakiem TMC Studio (2026-12-26)
- Znak TMC Studio z adresem (link do tmcstudio.app) jest na każdej stronie PDF tablicy, konspektu i ćwiczenia, w każdym planie.
- PDF tablicy to zwykłe A4: jeden krok na stronę, z nazwą, numerem kroku i podpisem; widać bramki, plik jest dużo mniejszy.

### Film i obraz w kształcie boiska
- Film, GIF, obraz i post biorą kształt z widocznego boiska (16:9, 1:1 albo 9:16), nie z okna. Przełącznik „Kształt filmu” zniknął.
- Podgląd w „Co zapisać?” i „Udostępnij” ma dokładnie proporcje pliku.
- Podpis i znak stoją w pasie pod boiskiem. W pionie 2,5D pochyla się słabiej, żeby boisko wypełniło wysokość.
- GIF ma krótszy bok 540 px (było 432) i paletę z kilku momentów animacji.

### Poprawki po testach na komputerze (2026-12-25)
- `V` włącza i wyłącza Wzrok tak samo jak przycisk; „Ręce” i „Wzrok” pokazują skrót w dymku.
- Skróty z Option na Macu działają; `Option+→` pogrubia strzałkę; `Shift+[` i `]` obraca sprzęt o 90°; poprawione nazwy i Spacja w `Cmd+K`; `I` nic nie przełącza w Focusie.
- Nowe napisy i chmurki nie stają jeden na drugim.
- Komunikaty „Zapisz PDF” widać nad pokazem; na karcie treningu i miniaturach nazwiska stoją obok pionków.
- `Ctrl/Cmd+P` w pokazie zapisuje PDF, a druk z menu przeglądarki pomija przyciski. Automatyczna nazwa konspektu idzie za datą; „↔” nie ginie w PDF.
- Esc zamyka menu górnego paska, pasek formatowania tekstu idzie za boiskiem, górny pasek Focusa i plakietka w cenniku nie nachodzą.

### Teksty prawne i zgody (2026-12-25, przed przeglądem prawnika)
- **Nowy regulamin, polityka prywatności, cookies i zwroty** (PL wiążąca, EN, ES), te same dla TMC Studio, sklepu i bibliotek. Bez paska „projekt do weryfikacji”.
- **Płatność:** nowa treść zgody (żądanie rozpoczęcia świadczenia, zapłata proporcjonalna po odstąpieniu) i dopisek o obowiązku zapłaty przy przycisku.
- **Mail z potwierdzeniem umowy** po każdym zakupie (także Pro i Team), z regulaminem w załączniku.
- **Zapis na e-booka:** zgoda wskazuje spółkę i możliwość wycofania (`…-v2`); stopka newslettera ma adres spółki.

### TMC Admin (wewnętrzny): nowy panel
- Logowanie przez Google lub hasło, opcjonalny kod z telefonu i dziennik zmian (#352).
- Nowe menu, Pulpit i Użytkownicy (#355), Płatności i Usługi (#356), Zespół z rolami i zaproszeniami (#357), ręczne Pro i Kluby (#358), zakładanie klubów i zaproszenia (#361).
- Newsletter (#360). Wysyłka jest wyłączona, dopóki nie ma strumienia Broadcast w Postmarku i zmiennej `POSTMARK_BROADCAST_STREAM`.

### Bezpieczeństwo
- Kolumny profilu ustawiane przez serwer może zmieniać tylko serwer (#354).

### TMC Studio: PDF sesji i mój strój (po testach 0.23.0)
- **PDF konspektu to „Karta treningu”** (A4 pionowo): nagłówek z datą, godzinami i herbem klubu, pasek czasu, liczby, cele, ćwiczenia z rysunkiem i godziną rozpoczęcia, kadra, sztab, sprzęt i notatki. Tekst można zaznaczyć i ostro wydrukować, puste pola nie trafiają na kartę.
- **„Zapisz jako mój strój”** w Skład, Strój (i w ustawieniach drużyn): własny komplet jest pod ręką na każdej tablicy.

### TMC Studio: nowy panel udostępniania (po testach 0.23.0)
- **Podgląd** to dokładnie klatka filmu do posta: całe boisko, 16:9, także na telefonie trzymanym pionowo.
- **Jedna kolumna** (obok filmu, a w pionie pod nim): tekst, widok, nazwiska i kroki. Główny przycisk na dole mówi, co zrobi teraz.
- **Konto i Pro** otwierają się w tej samej kolumnie.

### TMC Studio: widok 2,5D i pokaz (po testach 0.23.0)
- **Nazwy zawodników** leżą nad wszystkimi pionkami; gdy ktoś stoi tuż pod spodem, nazwa przechodzi na bok. Ciemna tabliczka z kolorem drużyny, w 2D i 2,5D.
- **Strefy w 2,5D** mają niską ściankę, a zawodnicy stoją w środku.
- **Pokaz:** numery kroków przy suwaku (klik zatrzymuje na kroku) i kropki na suwaku.
- **Zapis:** cały film, ten krok albo wszystkie kroki jako osobne, ponumerowane pliki (obraz, film z ruchem do kroku, GIF).

### TMC Studio: górny pasek, dół i biblioteka (po testach 0.23.0)
- **Górny pasek** po prawej: Szukaj, Eksport, Udostępnij, pomoc, konto i Focus w jednym stylu. Język, motyw i skróty są w panelu pod awatarem (skróty także pod klawiszem `?`).
- **Ławka składu** usunięta. Skład i Formacje są w lewym menu; w Focusie i na węższych ekranach zostają w dolnym pasku, a na telefonie otwiera je menu zawodników.
- **Biblioteka:** kolorowa etykieta Tablica, Animacja, Ćwiczenie lub Konspekt i liczba kroków, minut albo ćwiczeń.
- **Ćwiczenie i konspekt** na szerokim ekranie otwierają się na boisku, ze swoim paskiem; pełny formularz jest w menu karty jako „Szczegóły”.

### TMC Studio: efekty i boisko (po testach 0.23.0)
- **Caption** stoi na środku przy dole boiska (na ekranie i w eksporcie), tam też się go pisze; klik wraca do edycji, prawy klik usuwa.
- **Obrys** usuwa się też prawym kliknięciem w środku; Undo przywraca obrys i podpis.
- **Strefy:** nowe są domyślnie żółte z obrysem (zapisane projekty bez zmian).
- **Focus:** obok ikony udostępniania jest napis „Udostępnij” (od 1280 px).
- Samouczek i dymek o skrótach nie otwierają się same; samouczek uruchamia się z Pomocy.
- Ławka składu została tylko na telefonie; na komputerze i tablecie jest panel „Skład” (przycisk w dolnym pasku działa też na tablecie).
- **Naprawione:** pole na Caption i Text nie otwiera się już poza ekranem; na komputerze pisze się na boisku, a kroki i efekty zostają na miejscu. Wybieranie zawodników do dymka i obrysu działa też w zwykłym widoku na komputerze.
- **Chmurki efektów** na komputerze stoją obok siebie. Każdy obrys ma własny krzyżyk; linię obrysu można kliknąć i usunąć klawiszem Delete.
- **Obszar** ma kształty (prostokąt, koło, korytarz, dowolny) i wyłącznik przyciemnienia.
- **Boisko:** kafelki „Pasy” i „Linie”, a „Do druku” to piąty wygląd boiska i nie zmienia już kolorów pasków. Obrysy są widoczne w druku.
- **Ołówek** przy nazwie animacji. Post na X nie dostaje już ogólnego linku.

## Strony treści (bez numeru wydania Studio)

Zmiany stron treści i wspólne po `v1.0.0` (16.12.2026), przed startem sprzedaży. Zmiany samego TMC Studio są niżej, w wydaniach 0.14.0–0.23.0.

### Added
- **Publikowanie z TMC Admin (wewnętrzny)** — przycisk „Opublikuj” wysyła ćwiczenie prosto na Rondopedię, Throwinpedię lub Defensopedię i sam odświeża stronę; „Zdejmij ze strony” je ukrywa. Zastępuje eksport CSV i JSON. Panel wdraża się sam po scaleniu.
- **Defensopedia, trzecia biblioteka (defensopedia.com)** — ćwiczenia obronne w 10 działach, od rzutu od bramki rywala do roli bramkarza: strona `apps/defenso` po angielsku, polsku i hiszpańsku, plany treningu, druk A4, blog i 10 przykładów. Rondopedia, Throwinpedia, sklep i TMC Studio prowadzą do niej z menu, konta i logowania.
- **Defensopedia Premium i kolekcje** — cennik 19 zł / 190 zł, kolekcje ćwiczeń obronnych i zapis na e-book; zakup osobno pokazuje „Wkrótce”, a dostęp daje na razie Pass.
- **Defensopedia w TMC Admin (wewnętrzny)** — prywatne szkice ćwiczeń obronnych, role i pola wymagane do publikacji.
- **Sprzedaż Premium i Pass w trybie live** — prawdziwe ceny Stripe: Rondopedia i Throwinpedia Premium 19 zł / 190 zł, Tactics Made Clear Pass 49 zł / 490 zł, w PLN, EUR i USD (#85).
- **Nowa identyfikacja „Zryw”** — nowe znaki, kolory i nagłówki na Rondopedii, Throwinpedii, w sklepie i na publicznych stronach TMC Studio, nowa favicona Studio; edytor bez zmian wyglądu (#128, #130, #131, #132, #137, #138).
- **Plan na mecz dla gościa** — Throwinpedia pokazuje plan na mecz bez konta i zachęca do darmowego konta (#166).
- **„Zrób z tego plan treningu” w kolekcji** — kolekcja Rondopedii od razu tworzy plan treningu z jej ćwiczeń (#177).
- **Strony FAQ i e-maile przed startem** — `/faq/` na trzech stronach, powitanie po zakupie mówi o kupionym produkcie, nowy e-mail o anulowaniu subskrypcji (#150).
- **Przykładowe ćwiczenia** — 4 ronda i 4 auty do podglądu stron (oznaczone „Przykład:”, poza wyszukiwarkami), jako natywne diagramy TMC Studio (#149, #154).
- **Panel redakcyjny TMC Admin (wewnętrzny)** — prywatne szkice w chmurze, edytor ćwiczeń i prototyp forum taktycznego z osadzoną tablicą Studio (#273, #275, #279).

### Changed
- **Zapis animacji według planu (TMC Studio)** — gość ogląda animacje, a do zapisu potrzebuje darmowego konta; darmowe konto zapisuje 2D jako MP4 i GIF oraz ogląda 2,5D; Pro zapisuje też wideo i obrazy w 2,5D. Mały znak TMC Studio jest w każdym planie, także na GIF-ach i obrazach PNG/JPG z tablicy. Strona główna, cennik, FAQ i pomoc mówią to samo.
- **Nowa strona główna TMC Studio** — filmy z prawdziwego pokazu 3D (rondo, aut, mecz), nagranie tablicy na iPadzie, skróty klawiszowe do wypróbowania na stronie, wideo dla zawodników i trzy biblioteki z Passem. Filmy odtwarza na nowo `scripts/landing/media.mjs`.
- **TMC Pass obejmuje też Defensopedię** — w tej samej cenie (49 zł / 490 zł), także dla obecnych subskrybentów; zmienione strony, sklep, cennik i FAQ TMC Studio oraz e-mail powitalny.
- **Boiska z kompletem linii** — łuki pól karnych i narożniki na wszystkich diagramach stron, a na połowie boiska linia środkowa z kołem, tak jak w TMC Studio. Pola widzenia leżą pod zawodnikami, więc nie zasłaniają numerów.
- **Mapa Defensopedii filtruje ćwiczenia** — cztery strefy na boisku i sześć sytuacji pod nim; wcześniej na żywej stronie znaczniki zbijały się w jednym rogu, bo zabezpieczenia strony blokowały ich style. Budowanie stron przerywa się teraz, gdy taki styl trafi do HTML.
- Goście widzą opis planu treningu lub planu meczowego i mogą wrócić do niego po zalogowaniu (#212).
- Menu bibliotek prowadzi bezpośrednio do planów. Rondopedia ukrywa link do kolekcji, dopóki żadna nie jest dostępna (#213).
- Sklep otrzymał identyfikację Zryw, a strony rodziny TMC wspólne kolory przycisków Studio (#215).
- **Rondopedia i Throwinpedia łatwiejsze na telefonie** — wyróżnione rondo zgodne z filtrami, szybkie filtry, filtry stref oddzielone od stron stref (#139, #141).
- **Diagramy na stronach** — podanie linią ciągłą, ruch zawodnika przerywaną, jak w TMC Studio (#154).
- **Analityka stron na Umami Cloud** — Rondopedia, Throwinpedia i sklep wysyłają pageview i zdarzenia do Umami Cloud (region EU, darmowy plan) zamiast płatnego Plausible; nadal dopiero po zgodzie, bez cookies, referrera i identyfikatorów; CSP, baner zgody i polityka prywatności zaktualizowane (#186).
- **security.txt bez prywatnego adresu** — kontakt privacy@tacticsmadeclear.store (#189).
- **Otwórz w TMC Studio** — wybrane ćwiczenie otwiera się bezpośrednio w edytorze Studio (#235).
- **Sklep bez wyłączonej sekcji newslettera** — usunięto nieaktywną sekcję ze strony głównej (#242).

### Fixed
- **Wpis na blogu: zmiana języka i „Więcej o autorze”** — przełącznik prowadzi do tłumaczenia wpisu, a link o autorze do strony w sklepie, nie do nieistniejącego adresu.
- Na telefonach baner zgody zajmuje mniej miejsca w Studio, obu bibliotekach i sklepie (#197).
- Większy odstęp między wierszami nagłówków Anton zapobiega nachodzeniu polskich znaków na kolejny wiersz (#201).
- **Tłumaczenia** — brakujące klucze w cenniku i przy tworzeniu klubu, etykiety dostępności i ekran błędu, przełącznik języka ES przy 320 px, okruszki bloga (#143, #146, #155, #180).
- **Hero sklepu** — neutralne podpisy zamiast zmyślonych ćwiczeń (#240).

### Internal
- **Wdrożenie TMC Studio nie buduje już stron z treścią** — błąd w Rondopedii, Throwinpedii, Defensopedii lub sklepie nie zatrzyma wydania Studio (#295).
- Testy obejmują menu projektów, lokalizowane odnośniki FAQ, adresy planów i import do Studio oraz licznik planów (#202, #203, #207).
- Produkcyjny test konta Free sprawdza też zapisanie i usunięcie ronda oraz otwarcie planu meczowego (#206).
- **Testy** — `@tmc/core` (kroki, kolory), pomocniki planu treningu, parsery arkusza, zgodność tekstów EN/PL/ES na stronach, punkt odniesienia identyfikacji i importu gościa, import w ścieżce ze spacją (#113, #127, #156, #178, #179, #181).
- **CI i zależności** — audyt bezpieczeństwa, testy funkcji i kontrola tłumaczeń w CI, Dependabot; duże skoki wersji odłożone na po starcie (C9) (#23, #114).
- **Dokumentacja i agenci** — plan i raport identyfikacji, osobny cykl wersji stron treści, WORKFLOWS, zdalne uruchamianie Codexa i DeepSeeka, kolejka agentów C10 (#125, #126, #133, #135, #136, #148, #185, #193).

## [0.23.0] - 2026-12-23

Nowy edytor: boisko na środku, narzędzia w paskach pod nim.

### Added
- **TMC Studio, udostępnianie** — pasek „Udostępnij” pod animacją: opis posta, film (obraz przy jednym kroku) i przycisk X albo okno aplikacji. Z góry na darmowym koncie, 2,5D w Pro, nazwiska domyślnie ukryte. (#351)
- **TMC Studio, panel konta i ustawień** — kliknięcie awatara otwiera wąski panel po prawej z działami Konto, Klub i sztab, Edytor, Trening i Pomoc; boisko obok zostaje widoczne. Zastępuje okno ustawień, menu konta i ikonę zębatki. Data nowego treningu ma domyślnie „Auto” (do 15:00 dziś, później jutro). Zdjęcie profilowe jest teraz widoczne, a „Boisko” otwiera boisko zamiast profilu.
- **TMC Studio, biblioteka pod boiskiem** — na komputerze i iPadzie projekty są w poziomym pasku pod boiskiem: klik pokazuje projekt, a pasek zostaje otwarty; prawy przycisk, przytrzymanie lub „···” otwiera menu radialne (otwórz, nazwa, folder, powiel, ulubione, usuń). Pełna biblioteka jest pod przyciskiem obok „+ Nowe”. Telefon bez zmian.
- **TMC Studio, droga do Pro** — w pokazie 2,5D pasek pod animacją: co zapisać (film 2,5D, film z góry, GIF, obraz, PDF), poziomo lub pionowo, plan Pro i konto bez zamykania pokazu. Po zalogowaniu, zakupie albo rezygnacji w Stripe wraca ten sam pokaz. W cenniku na telefonie i iPadzie Pro jest pierwszy i gra w nim animacja użytkownika.
- **TMC Studio, konspekt i ćwiczenie pod boiskiem** — zamiast bocznego panelu cienki pasek z miniaturami ćwiczeń i czasem; szczegóły po kliknięciu. Jeden konspekt na dzień jest wspólny dla wszystkich tablic, a data ustawia się sama (do 15:00 dziś, później jutro).
- **TMC Studio, skład i formacje** — na komputerze i iPadzie otwierają się jako pasek koszulek w miejscu dolnego paska, więc boisko nie zmienia rozmiaru. Skład, nazwę i strój drużyny edytujesz w tym samym pasku, a formacja bierze nazwiska ze składu (#344).
- **TMC Studio, przycisk Widok** — zastępuje panel Warstwy; przełączniki „Sprzęt” i „Rysunki” naprawdę chowają elementy (#340).
- **TMC Studio, skróty i Pomoc** — dymki i pasek skrótów zamiast panelu po prawej; nowa Pomoc z wyszukiwarką i odpowiedziami krok po kroku (#346).

### Changed
- **TMC Studio** — Od tabletu w górę edytor ma ten sam dolny pasek co Focus: cofnij, skład i formacje, numerowane kroki, efekty, zoom i Widok. Pasek leży pod boiskiem, stopka z linkami zostaje.
- **TMC Studio** — Przycisk odtwarzania puszcza animację na płaskim boisku (2,5D ma swój przełącznik). Powielanie kroku, pętla, czas i tempo są pod „⋯” przy krokach; kroki przestawia się przeciąganiem i `Alt+←/→`.
- **TMC Studio** — Telefon i samouczek zostają na starym pasku. Zmiana wysokości paska zniknęła, zwijanie zostało.
- **TMC Studio** — Prawy przycisk myszy otwiera to samo koło co dotyk, dla każdego elementu i pustego boiska, także w druku; pionowe menu zniknęło.
- **TMC Studio** — Puste boisko na iPadzie i telefonie: koło z podmenu zamiast kafelków. Przytrzymanie dowolnego elementu otwiera jego koło.
- **TMC Studio** — Kółko myszy i dwa palce na gładziku przybliżają i oddalają do kursora (bez `⌘/Ctrl`), także nad zaznaczonym elementem; po powiększeniu `Shift` + przeciągnięcie zaznacza ramką.
- **TMC Studio** — Tryb do druku (`W`) ma jasne paski, także w Focusie i przy ciemnym motywie; po wyjściu wraca motyw użytkownika.

### Fixed
- **TMC Studio, zaznaczanie** — prawy klik w element z zaznaczonej grupy nie rozbija zaznaczenia.
- **TMC Studio, eksport** — PNG, JPG, GIF, PDF, SVG i miniatura projektu pokazują całe boisko niezależnie od zoomu, przesunięcia i otwartych paneli.
- **TMC Studio, tryb do druku** — to tylko widok i eksport; kolory boiska w projekcie zostają. Nie chowa już pasków, narzędzi Focusa ani przełącznika 2,5D, a bramki są prostym obrysem.
- **TMC Studio, 2,5D** — jedna klatka to obraz bez odtwarzania; widać całe wybrane boisko, a zbliżenie na akcję jest pod przyciskiem.
- **TMC Studio, telefon** — przycisk Focus jest widoczny, a menu eksportu mieści się na ekranie.
- **Zmiana nazwy projektu z biblioteki** — nowa nazwa nie wraca do starej po otwarciu projektu.
- **Powielanie projektu** — niezapisane zmiany na otwartej tablicy są najpierw zapisywane.
- **TMC Studio, cennik i okna zakupu** — cennik przewija się na telefonie, a okna logowania, limitu i po zakupie są po polsku, angielsku i hiszpańsku w kolorach aplikacji (#348).
- **TMC Studio, nazwa projektu** — jest czytelna w nagłówku, na telefonie ma własny wiersz (#362).

## [0.22.0] - 2026-12-23

Widok A: nowy układ edytora na komputerze, ćwiczenie i konspekt obok boiska (#336). Telefon i samouczek bez zmian.

### Added
- **Boczne menu na komputerze** (od 1024 px) — narzędzia, skład, boisko i warstwy po lewej, więcej miejsca na boisko.
- **Ćwiczenie i konspekt obok boiska** — formularze przy tablicy, dodawanie ćwiczeń do konspektu, czas i kolejność, pobieranie PDF z obu.
- **Focus na komputerze** — paski sterowania jak na tablecie, wejście i wyjście klawiszem F, numerowane kroki ze strzałkami. Po odświeżeniu wraca ostatni tryb.

### Changed
- **Pokaz 2,5D na laptopie** — własny pasek sterowania i oś czasu poza boiskiem, „Z góry” zmienia perspektywę, a 2D i Escape wracają do tego samego kroku i zaznaczenia.
- **Kadrowanie 2,5D** — przy ustawieniach od bramki do bramki widać też linie boczne.
- **Skład** — formacje i ławka z lewej, po powrocie z Focusa zostaje wybrana drużyna i zakładka.
- **Panele na mniejszych ekranach** — właściwości i lewy panel nie zwężają boiska jednocześnie.

### Fixed
- **Rysowanie stref i strzałek** — puszczenie myszy nad panelem kończy rysunek w ostatnim punkcie na tablicy, a narzędzie działa od razu po skrócie.
- **Rozmiar boiska** nie skacze przy przełączaniu trybów i podczas rysowania.

## [0.21.0] - 2026-12-22

### Changed
- **Wypukłe strzałki w 2,5D** — podanie, bieg, strzał i drybling mają grubość i cień, jak żetony zawodników, i jaśniejsze kolory. Kolor wybrany przez trenera, zagięcie, numer i grubość zostają. Widok 2D bez zmian.

### Fixed
- **Grot strzałki w 2,5D** — kończy się przed zawodnikiem, zamiast chować się pod nim.
- **Telefon** — długi podpis kroku mieści się w całości, a menu na leżącym telefonie pokazuje wszystkie przyciski naraz.
- **Podgląd podpisu** — stoi po tej stronie, którą wybrał trener.

## [0.20.0] - 2026-12-22

Czwarta runda uwag: wszystko do animacji bez wychodzenia z Focusa.

### Added
- **Przełącznik 2D | 2,5D** — na wierzchu, na komputerze i w Focusie. 2,5D otwiera pokaz, także dla rysunku bez kroków, a 2D wraca na tablicę.
- **Nazwa kroku w Focusie** — ponowne dotknięcie numeru kroku albo podpisu na boisku otwiera pisanie, z podglądem napisu takim jak w pokazie.
- **Nazwa pliku w Focusie** — dotknięcie stanu zapisu pokazuje nazwę do zmiany, wyjaśnia zapis i prowadzi do projektów.
- **Kroki w reżyserii** — strzałki przechodzą między krokami bez zamykania okna, a nazwę kroku zmienia się od razu.
- **Bieg, strzał i drybling w menu na boisku** — obok podania, a do tego bramka i manekin.

### Changed
- **Menu na boisku** — równe przyciski w rzędach według tematu: zawodnicy i piłka, strzałki, zaznaczanie, sprzęt.
- **Obrót boiska w Focusie** — osobny okrągły przycisk przy brzegu ekranu.

### Fixed
- **Biały pas pod tablicą na iPadzie** — miejsce, które iPad czasem zostawia pod stroną, ma teraz kolor tablicy, a w pokazie kolor murawy.
- **Dolny pasek w Focusie na iPadzie** — po angielsku i hiszpańsku mieści się w jednym rzędzie na leżącym iPadzie i nie zasłania boiska.
- **Lista kroków** — nowy krok jest zawsze widoczny w całości, razem z przyciskami kopii i usuwania.

## [0.19.0] - 2026-12-22

Trzecia runda uwag: obracanie, kroki, tempo i sprzęt w 2,5D.

### Added
- **Obracanie zawodnika myszką** — zaznaczony zawodnik ma na komputerze uchwyt, który obraca go dokładnie za kursorem.
- **Obrót boiska co 90°** — jeden przycisk na dolnym pasku, w Focusie i w ustawieniach boiska. Zawodnicy, strzałki, sprzęt i bramka połowy boiska obracają się razem, a cztery obroty wracają do początku.
- **Zawodnik, który nie śledzi piłki** — przy włączonym śledzeniu można wyłączyć jednego lub kilku zawodników (przycisk przy zawodniku albo menu) i włączyć ich z powrotem.
- **Czas kroku od 0,5 do 4 s** — gotowe wartości, także 1,5 s i 2 s, oraz suwak. „Auto” dobiera czas do długości biegu.
- **Szybsze odtwarzanie i przewijanie** — tempo 1,5×, 2× i 3× na tablicy i w pokazie, a w pokazie też suwak i strzałki ← → między krokami. Pliki wideo zachowują zwykłe tempo.

### Changed
- **Sprzęt i napisy w 2,5D** — manekiny, bramki, pachołki, tyczki, płotki, drabinki i obręcze stoją na boisku w perspektywie, a napisy leżą na murawie.
- **Adres tmcstudio.app w znaku** — widoczny przez całą animację, nie tylko na końcu.
- **Podpis pod boiskiem** — na boisku ustawionym pionowo i na telefonie dostaje własne miejsce, więc nie zasłania bramkarza.
- **Usunięcie kroku pyta o zgodę** — krzyżykiem i skrótem X.

### Fixed
- **Śledzenie piłki** — po wyłączeniu zawodnicy zostają zwróceni tak, jak ich widać.
- **Długa lista kroków** — wszystkie kroki są dostępne, z przyciskami przewijania; aktywny krok sam wjeżdża na ekran.
- **Obracanie klawiszem Alt i polem widzenia** — kąt liczy się od zawodnika także wtedy, gdy boisko jest przesunięte lub powiększone.
- **Białe boisko do druku** — bramki w pokazie mają kolor linii, a biały sprzęt jest ciemny.
- **Połowa boiska w poziomie na diagramach** — bramka jest po właściwej stronie.

## [0.18.0] - 2026-12-22

Druga runda uwag z iPada: efekty w jednym ruchu, zapis obrazu i nowy układ przycisków.

### Added
- **Obszar** — wybrany fragment boiska zostaje jasny, a reszta przygasa. Działa osobno w każdym ruchu, na tablicy, w pokazie 2,5D i na wideo.
- **Kilka obrysów naraz** — trener dotyka zawodników i wybiera kolor. Obrys całej drużyny zostaje jako skrót.
- **Teksty na boisku** — napis, dymek, myśl i „Detal” (podświetlony zawodnik z podpisem). Idą za zawodnikiem, a pokaz czeka, aż da się je przeczytać.
- **Zapisz obraz** — dowolny moment pokazu jako PNG 1920 × 1080 (albo w pionie), z góry lub w 2,5D. Gość i Free mają znak TMC Studio, Pro nie. Widok z góry działa też dla wideo.
- **Efekty na komputerze** — przycisk „Efekty” na dolnym pasku otwiera te same narzędzia, które są w Focusie na iPadzie.
- **Wszyscy patrzą na piłkę** — jedno dotknięcie przy piłce obraca ciało i wzrok wszystkich zawodników w jej stronę (#316).
- **Kopia obok kosza** — kopia zawodnika staje obok, z tym samym numerem, kierunkiem i ustawieniami.
- **Nowa animacja jednym dotknięciem** — w zwykłym widoku i w Focusie. Poprzednia zostaje zapisana.

### Changed
- **Wzrok osobno w każdym ruchu** — z przełącznikiem „We wszystkich krokach”.
- **Tor biegu zostaje taki, jak narysowany** — skos, łuk i zygzak nie prostują się. Punkty na torze pozwalają go poprawić, a „Prosto” wraca do prostej.
- **Focus** — dyskretny stan zapisu, zapisani zawodnicy drużyny i nowy, równy układ dolnych przycisków. Pasek nie rozjeżdża się po zamknięciu klawiatury i obrocie ekranu.

### Fixed
- **Dół ekranu bez Focusa** — zoom na pasku, czytelne nazwy kroków i przyciski, które na siebie nie nachodzą. Kolory z przezroczystością działają teraz w całej aplikacji (wcześniej część ikon była czarna).
- **Trójkąt** — wierzchołek zawsze pokazuje przód zawodnika: na tablicy, w pokazie 2,5D, na wideo i na diagramach stron (#317).
- **Ławka składu na dotyku** — czytelne podpisy, większe pola i krzyżyk usuwania, którego nie da się trafić przypadkiem (#318).

## [0.17.0] - 2026-12-22

Animacje, pokaz 2,5D i wideo. Numery 0.14.0–0.17.0 nadano 22.12.2026 wstecz: te zmiany trafiały na produkcję na bieżąco, a stopka pokazywała 0.13.1. Data wydania to dzień, w którym dany etap był na produkcji.

### Added
- **Szybka animacja w Focusie** — pasek z ruchami, podpisem i przełącznikami Ręce, Wzrok oraz Obrys. Przeciągnięcie zawodnika w kolejnym ruchu nagrywa jego bieg, a zmiana formacji przesuwa drużynę najkrótszą drogą zamiast ją podmieniać. Żółte strzałki pokazują biegi (#293, #296).
- **Pokaz 2,5D i wideo** — animacja na cały ekran z perspektywą, podpisami i podaniami w powietrzu, dla meczu, ronda i autu. „Zapisz wideo” tworzy plik MP4 Full HD (poziomy albo pionowy) do wysłania zawodnikom; gość i konto Free mają w rogu znak TMC Studio, Pro bez znaku (#296).
- **Obrót i wzrok w animacji** — obrót zawodnika palcem nagrywa się w ruchu razem z drogą, także przez plecy. Przycisk „Wzrok osobno” pozwala skanować wzrokiem niezależnie od ciała (tablica, pokaz 2,5D i wideo).
- **Boisko jednym dotknięciem w Focusie** — cztery widoki (także trawa bez linii) i obrót pion/poziom w małym okienku. Zmiana widoku zostawia rysunek; pytanie pojawia się tylko, gdy rysunek się nie mieści.
- **Podpis animacji** — po lewej, na środku albo po prawej, w czterech kolorach. Minus przy „Ruch” usuwa ruch prosto z paska.

### Changed
- **Nowa piłka** — klasyczna, na prawdziwej kuli: czarne łaty i cienkie szwy. Ta sama na tablicy, w pokazie 2,5D, na wideo i na diagramach stron, a w animacji toczy się w stronę podania (wcześniej na tablicy i w 2,5D były dwie różne piłki) (#300).

### Fixed
- **Ręce zawodników i płynniejsze odtwarzanie** — nowe „otwarte ramiona” w kolorze koszulki nie zasłaniają numeru (tablica i diagramy na stronach). Podczas animacji ustawienie ciała, pole widzenia, obrót i wielkość elementów zmieniają się płynnie zamiast przeskakiwać przy zmianie kroku (#294).
- **Animacja na iPadzie** — podpis nie pokazuje już podpowiedzi haseł i kart, ekran tablicy nie przesuwa się palcem i nie odsłania białego paska, a pokaz 2,5D w pionie wypełnia ekran jednolitą murawą.
- **Obrót boiska** — sprzęt i zakrzywione strzałki obracają się razem z rysunkiem, a na połowie i w polu karnym ustawienie zostaje przy tej samej bramce.
- **Animacje w TMC Studio** — GIF pokazuje płynny ruch między krokami we właściwym tempie, „Odtwórz” na ostatnim kroku zaczyna od początku, odtwarzanie nie zapisuje ustawień w każdej klatce, a podpowiedzi nie obiecują już spacji (#293).
- **Focus na iPadzie** — przyciski paska Focusa mieszczą się na wąskim ekranie także z hiszpańskimi etykietami, a drugi palec nie przerywa stuknięcia w przycisk; zmiana składu lub formacji zachowuje grupy zawodników (#299).
- **Numery i strony formacji** — zawodnicy dostają numery według pozycji w formacji (bramkarz 1, obrońcy 2–5, pomocnicy 6–8 i 10, skrzydłowi 7 i 11, napastnik 9), a drużyna gości i układ pionowy poprawnie odbijają skrzydła; przy animacji pełnej jedenastki pozycje wynikają z numerów (#302).

### Docs
- **„Co nowego” na stronie** — pięć nowych wydań (0.13.1–0.17.0) po polsku, angielsku i hiszpańsku, tytuły wydań i daty w języku strony. Test pilnuje, żeby każde podbicie wersji miało swój wpis.

## [0.16.0] - 2026-12-21

Tablet i ekran dotykowy oraz drobne poprawki z 20–21.12.

### Added
- **Pass w cenniku i oknie ulepszenia** — karta zachęty na stronie cennika oraz odnośnik do przetłumaczonej strony Pass (#248, #257).

### Changed
- Drugi import gościa zastępuje niezmienione ćwiczenie. Po edycji Studio nadal pyta o potwierdzenie (#214).
- **Podgląd ćwiczenia w TMC Studio w kolorach drużyn z tablicy** (#192).
- **Tablet i tablica dotykowa: menu i gesty** — menu przy zawodniku i menu kołowe, szybkie rysowanie, kosz zaznaczenia obok wyboru, Focus na starcie i blokada Focus na tablecie z dostępnym pustym boiskiem (#253, #269, #272, #276).
- **Tablet i tablica dotykowa: rysik i marker** — obsługa rysika i markera z zachowaniem trybu po obrocie, podpisane kontrolki dotykowe w przyciskach, uchwyt podania nad zawodnikiem i skróty z dala od zoomu (#256, #258, #262, #263, #267).
- **Tablet i tablica dotykowa: obrót i uchwyty** — obrót sprzętu i uchwyty sprzętu, zmiana rozmiaru strefy i elipsy za róg, edycja końców i krzywych strzałek, zachowanie zaznaczenia przy szczypaniu oraz mniej próbek długich pociągnięć (#259, #261, #268, #270, #271).
- **Tablet i tablica dotykowa: historia i edycja** — Focus na starcie, skład i formacje, edycja linii, widoczne akcje kroku, zoom i formatowanie tekstu oraz historia gestami z zaplanowanym autosave po cofnięciu i ponowieniu (#254, #255, #274).
- **Pola dotykowe 44 px w pasku górnym i dolnym** — przyciski TopBar i SmartBottomBar mają na dotyku co najmniej 44 × 44 px, w tym akcje kroków i odtwarzanie (#285, #287).
- **Prawy panel na tablecie** — kontrolki inspectora mają na dotyku pola 44 px, a uchwyt zmiany rozmiaru znika na dotyku (#288).
- **Czcionka Inter ładowana lokalnie** — zamiast Google Fonts (#246).

### Fixed
- **Podgląd autu w edytorze ćwiczenia** — całe pół boiska zamiast wyciętego fragmentu; podpisane strzałki powrotu na telefonie (#172).
- **Okno limitu bez „Guest”** po polsku i hiszpańsku (#188).
- **Menu kontekstowe na telefonie** — „Usuń” nie wypada poza ekran (#187).
- **Baner cookies** — lepszy kontrast i podkreślony odnośnik do polityki prywatności (#260).
- **Cennik PL/ES** — plakietka oszczędności i plan Free (#241).
- **Opis importowanego ćwiczenia** — bez powtórzonego skrótu (#245).
- **Import ćwiczenia z diagramem** — od razu pokazuje edytowalną tablicę (#249).
- **Strony prawne** — makiety Studio i daty w języku strony (#233).

## [0.15.0] - 2026-12-19

Połączenie z bibliotekami ćwiczeń.

### Added
- **Ćwiczenia i plany z bibliotek w edytorze** — „Otwórz w TMC Studio” z Rondopedii i Throwinpedii otwiera ćwiczenie, a plan treningu jako konspekt (#69; opis także w 1.0.0).
- **Demo taktyki 4-3-3 na stronie TMC Studio** — lekka animacja, którą widz sam przewija, bez ładowania edytora (#142).
- **Logowanie linkiem z e-maila w TMC Studio** — konta założone na stronach (bez hasła) logują się także w TMC Studio (#160).
- **Strona pobierania po polsku i hiszpańsku** — gotowa, ale `/download` nadal prowadzi na tablicę do wydania aplikacji (#167, #194).
- **Nowy znak i wygląd publicznych stron TMC Studio** — identyfikacja „Zryw” i nowa favicona, edytor bez zmian (#137, #138).

### Changed
- **TMC Studio otwiera się w języku strony** — parametr `?lang=` z Rondopedii i Throwinpedii, linki ze stopki i sklepu z językiem i UTM, nazwa nowej tablicy w języku trenera (#161, #162, #165).
- **Ćwiczenie otwarte ze strony** — ekran po imporcie bez szybkiego startu (także po odświeżeniu, #191), formularz ćwiczenia mieści się na telefonie, link powrotny prowadzi do karty ćwiczenia, przycisk „Edytuj w TMC Studio” (#163, #164, #170, #172).
- **Premium bez dostępu** — ćwiczenie Premium otwarte bez wykupionego dostępu prowadzi do „Odblokuj w Premium” (#171).

### Fixed
- **Ćwiczenie nie przepada przy limicie projektów** — gość i konto Free nie tracą otwartego ćwiczenia, gdy limit jest pełny; import gościa tworzy projekt tylko raz (#129, #145, #168).
- **Ostatnie zmiany zapisane przy zamknięciu karty** — zapis lokalny przy wyjściu ze strony (#129).
- **Samouczek nie zasłania importu, logowania ani okna limitu** (#159).
- **Mniej przesunięć układu na `/board`** przy pierwszym wejściu (#153).

## [1.0.0] - 2026-12-16

**Strony treści 1.0** — pierwsze wydanie Rondopedii, Throwinpedii i sklepu Tactics Made Clear.
Wersje `apps/rondo`, `apps/auty` i `apps/store` podbite do `1.0.0`; TMC Studio pozostaje na `0.13.1`.
Zakres: scalone PR #25–#100. Poza wydaniem zostaje #85 (ceny LIVE Stripe, merge po teście zakupu);
PR #57–#63 weszły przez #64, a #94 zastąpił #91.

### Added
- **Trzy witryny na wspólnym `packages/site-kit`** — Rondopedia (`rondopedia.com`), Throwinpedia (`throwinpedia.com`) i sklep (`tacticsmadeclear.store`) w PL, EN i ES, prerenderowane do statycznego HTML, z sitemapą, `hreflang`, własnymi obrazami Open Graph, danymi strukturalnymi JSON-LD i osobnymi witrynami Netlify (#25, #27, #32, #34, #49, #97, #99).
- **Biblioteka ćwiczeń w Supabase** — tabele ćwiczeń, tłumaczeń, treści i diagramów z RLS: darmowe ćwiczenia w całości dla gości, Premium tylko z aktywnym dostępem (`entitlements`) (#28, #30, #38, #39).
- **Import treści z arkuszy** — parsery rond i autów, import ćwiczeń i tłumaczeń z CSV, diagramy SVG i obrazy OG, raport braków do statusu „Gotowe” (#35, #40, #41, #100).
- **Strony startowe i katalog** — filtry na Rondopedii, mapa stref na Throwinpedii, karty ronda i autu, kolekcje, blog i artykuły, cenniki i 404 (#42, #43, #44, #55, #67).
- **Konto Tactics Made Clear** — magic link i Google (wspólne konto z TMC Studio), Moje konto, zapisane ćwiczenia, plan treningu ronda (limit 3 planów w wersji darmowej), plan autów na mecz i ściąga sygnałów, druk A4, eksport danych i usunięcie konta (#48, #54, #60, #65, #74, #78).
- **„Otwórz w TMC Studio”** — ćwiczenie otwiera się jako projekt ćwiczenia, plan treningu jako sesja z blokami (`/import/drill/<KOD>`, `/import/plan/<uuid>`) (#69).
- **Premium i Pass przez Stripe** — Rondopedia Premium, Throwinpedia Premium i Tactics Made Clear Pass (z TMC Studio Pro), miesięcznie lub rocznie, w PLN, EUR i USD; checkout, portal klienta, webhook → `entitlements` i tier, paywall i odblokowanie po powrocie z płatności (#29, #33, #36, #56, #79).
- **E-maile Tactics Made Clear** — neutralne szablony Supabase Auth i e-maile Postmark 2–6 (powitanie, koniec próby, nieudana płatność, potwierdzenie zapisu, usunięcie konta) w trzech językach (#70, #71, #72, #75, #76).
- **Lista oczekujących na e-book „50 rond na cały sezon”** — double opt-in, wypis jednym kliknięciem, potwierdzenie dopiero po kliknięciu przycisku (#82, #96).
- **Zgoda, analityka i monitoring** — Plausible dopiero po zgodzie, opcjonalny Sentry bez danych osobowych (#80).
- **Dokumenty prawne sklepu** — pięć dokumentów w PL (wiążące) oraz EN i ES (#50).

### Changed
- **Migracje na produkcję** — wgrywa je workflow „Deploy DB migrations” po merge do `main` (Supabase CLI 3) (#47, #52).
- **Wygląd i dostępność** — parytet wizualny z artboardami, kontrola 360 px, nawigacja klawiaturą i testy axe (#86, #91).

### Fixed
- **Logowanie** — przyciski logowania nie zostają zablokowane po hydratacji, a CSP nie odwołuje się do nieistniejącej domeny `auth.tmcstudio.app` (#51, #62).
- **Blog ES** — ASCII slug i 301 ze starego adresu (#89).
- **Straż Premium** — publiczny klucz anon w CI dla testu „Premium nie w HTML/API” (#92).

### Internal
- **Testy i bramki** — pełne ścieżki użytkownika w PL, EN i ES, straż „Premium nie w HTML/API” na produkcji, smoke test witryn na produkcji, audyt galerii komponentów i parserów, Lighthouse ≥ 95 na stronach startowych, także codziennie na produkcji (#81, #84, #87, #90, #93, #98).
- **Dokumentacja** — plan wdrożenia, zadania C0–C8, `WORKFLOWS.md`, zrzuty designu, statusy zadań, indeks stron treści i README aplikacji (#26, #31, #37, #45, #46, #53, #68, #73, #83, #88, #95).

## [0.14.0] - 2026-09-25

Pewny zapis i praca na krokach animacji.

### Added
- **Kopiowanie i zmiana kolejności kroków** — ikona kopii na kroku, przeciąganie i `Alt+←/→` (#14).
- **Płynne pojawianie się i znikanie** elementów między krokami (#15).

### Fixed
- **Zapis** — bez podwójnych projektów i nadpisywania pierwszego kroku, poprawny znacznik „Zapisano” (#5).
- **Usuwanie kroku** — zostaje edytowany krok i niezapisane zmiany (#14).
- **Usunięcie konta** — naprawdę usuwa konto, pliki i subskrypcję (#22).

## [0.13.1] - 2026-09-10

### Fixed
- **Billing sync hotfix** — Stripe webhooks now read subscription period dates from modern item-level API fields, refresh entitlements after paid invoices, and avoid downgrading a customer while another active subscription still exists.

### Docs
- **Billing recovery runbook** — documented the production diagnosis, safe profile synchronization process, required environment variables, and webhook checks for Stripe/Supabase entitlement drift.

## [0.13.0] - 2026-08-13

### Added
- **Nazwane ustawienia taktyczne** — do 50 presetów składu z nazwą, drużyną, szybkim wyborem pod ławką, skrótami `Option/Alt+1–9` i edycją na boisku.
- **Szybkie akcje presetu** — responsywny popover przy ołówku pozwala wczytać lub edytować wybrane ustawienie bez otwierania pełnych Ustawień.
- **Publiczne „Co nowego”** — wielojęzyczna, indeksowalna historia wydań dostępna po kliknięciu numeru wersji.
- **Zgłaszanie błędów** — publiczny formularz z kontekstem wersji i systemu, dostarczany przez Postmark do supportu TMC Studio.
- **Pomoc workflow trenera** — FAQ i onboarding obejmują presety składu, Grafikę → Ćwiczenie → Konspekt, interwały, PDF oraz zasady powrotu po edycji.

### Changed
- **Powrót do źródła edycji** — zapis lub anulowanie presetu uruchomionego z Ustawień wraca do Składu; edycja uruchomiona z ławki pozostawia trenera na tablicy.
- **Landing sprzedażowy** — publiczny workflow pokazuje teraz także zapisane ustawienia drużyny obok grafik, ćwiczeń i konspektów.
- **Stopki** — numer wersji prowadzi do changelogu, a „Zgłoś błąd” do formularza wspieranego komunikatem o społeczności TMC.

### Fixed
- **Responsywność szybkich akcji składu** — popover mieści się w szerokości kontrolki i układa akcje pionowo na wąskich ekranach.

## [0.12.0] - 2026-08-12

### Added
- **Operacje zbiorcze w bibliotece** — zaznaczanie kafelków przyciskiem, `Cmd/Ctrl` lub `Shift`, zaznaczanie widocznych projektów i potwierdzane usuwanie wielu projektów jednym działaniem.
- **Inteligentne kolekcje projektów** — stałe widoki `Ostatnie projekty` i `Nieposegregowane` ponad strukturą folderów.
- **Domyślna nowa jednostka** — profil trenerski zapisuje przesunięcie daty, wzór nazwy z `{date}`, miejsce, godzinę i dzień mikrocyklu; nowa jednostka domyślnie powstaje na kolejny dzień.
- **Grupy pozycyjne i globalna kadra** — trener definiuje grupy w Ustawieniach, przypisuje zawodników kliknięciem i wczytuje komplet grup do konspektu.
- **Interwały ćwiczeń** — serie, czas pracy i przerwy automatycznie wyliczają całkowity czas ćwiczenia i jednostki.

### Changed
- **Nawigacja ćwiczeń** — powrót z edytora ćwiczenia prowadzi do biblioteki; osobna akcja nadal otwiera tablicę do rysowania.
- **Profil trenerski w chmurze** — kadra, grupy i ustawienia jednostki są synchronizowane z istniejącymi preferencjami konta i scalane bezpiecznie ze starszymi profilami.
- **Kadra do 35 zawodników na drużynę** — wspólny limit Pro/Club Premium wynosi 35 osób dla każdego z czterech zespołów (140 łącznie) i jest egzekwowany przy dodawaniu, imporcie oraz przenoszeniu zawodników.
- **Obsługa kółka myszy na poziomych listach** — ławka składu, kroki animacji, paski narzędzi, zakładki ustawień i poziome kolekcje projektów przewijają się pod kursorem; kółko nad wyborem drużyny przełącza aktywny zespół.
- **Biblioteka ustawień taktycznych** — do 50 nazwanych wariantów pozycji (`Low block`, `Mid block`, pressing itd.) z wczytywaniem, zmianą nazwy i usuwaniem; `Edytuj na boisku` uruchamia jawny tryb z paskiem `Zapisz zmiany / Anuluj` i kopią poprzedniego układu, po zapisie wraca do składu, a każdy preset może dostać własny skrót `Alt+1…9`. Presety wybranej drużyny są też dostępne bezpośrednio z menu jej nazwy na ławce.

### Fixed
- **Trwałe podglądy konspektów** — dodanie ćwiczenia zapisuje migawkę dokumentu, a usuwanie starego ćwiczenia najpierw materializuje brakujące migawki w odwołujących się konspektach.
- **Zmiana języka w aplikacji** — przełącznik na `/board` nie korzysta już z zapamiętanej trasy landingu i nie wyrzuca użytkownika ze środowiska pracy.
- **Dostępność potwierdzeń** — modal potwierdzenia ma semantykę dialogu, nazwę dostępną i poprawny fokus.
- **Import kadry z arkusza** — numery koszulek są zachowywane dokładnie, również gdy się powtarzają; tylko wiersze bez numeru dostają pierwszy wolny numer.

## [0.11.0] - 2026-08-12

### Added
- **Nawigacja workspace i eksport materiałów treningowych** — edytory ćwiczeń i konspektów mają stałe przyciski powrotu do tablicy i biblioteki, dostęp do ustawień/konta, wyraźną edycję nazwy oraz osobne akcje pobrania PDF i drukowania.
- **Profil trenerski** — w Ustawieniach → Drużyny można zapisać nazwę i logo klubu oraz predefiniowany sztab. Dane synchronizują się z preferencjami konta i są używane w konspektach oraz wydruku.
- **Podglądy projektów** — grafiki i ćwiczenia renderują miniaturę bezpośrednio z dokumentu planszy, a konspekty pokazują mozaikę ćwiczeń lub skróconą agendę.
- **Statyczna strona popup callback (`/auth/popup-callback.html`)** — zachowana dla eksperymentalnej powierzchni popup. Pobiera kod PKCE, przekazuje go do okna głównego i nie ładuje React SPA.
- **Prerender publicznych stron** — build generuje 24 indeksowalne dokumenty HTML dla EN/PL/ES, współdzieląc istniejące komponenty React.
- **`tmc-growth` v0.1** — projektowy skill z regułami prawdy produktowej, SEO, contentu, metryk i publikacji oraz wykonywalnym audytem builda.
- **SEO regression coverage** — testy routingu locale i walidator title, description, canonical, hreflang, H1, języka dokumentu, surowej treści, social image, SPA noindex i 404.
- **Pierwszy klaster growth** — 6 stron produktowych i 6 edytowalnych szablonów formacji w EN/PL/ES, z wizualnym podglądem i linkowaniem wewnętrznym.
- **Mierzalne wejścia z contentu** — eventy `content_view` i `content_open_board`; szablony otwierają tablicę z wybraną jedenastką.

### Changed
- **Landing i SEO workflow trenera** — strona główna w EN/PL/ES przedstawia proces Grafika → Ćwiczenie → Konspekt, a schema `SoftwareApplication`, opisy SEO i FAQ uwzględniają bibliotekę treningową oraz dedykowane PDF-y.
- **Biblioteka z zachowanym topbarem** — pełnoekranowy panel zaczyna się pod głównym nagłówkiem, dzięki czemu nie zasłania nawigacji ani konta; dostał też opisany przycisk `Wróć`.
- **Biblioteka projektów** — przebudowana na responsywny widok do 1280 px z ostatnimi projektami u góry, kartami z podglądem, uproszczonym panelem folderów i mobilnym paskiem ostatnich elementów.
- **Tworzenie projektów** — Grafika, Ćwiczenie i Konspekt są teraz zakładkami nawigacji; osobny przycisk `Nowy projekt` tworzy element aktywnego typu.
- **Edytor ćwiczenia i konspekt** — wybór grafiki oraz lista ćwiczeń używają podglądów wizualnych zamiast samych nazw.
- **Google OAuth na webie** — produkcyjnym domyślnym flow jest `web-redirect` (`VITE_AUTH_GOOGLE_SURFACE=redirect`), a nie popup.
- **PKCE callback** — `AuthCallbackPage` wymienia jednorazowy `code` przez `exchangeCodeForSession(code)`. Automatyczny `detectSessionInUrl` działa tylko na trasie resetu hasła.
- **Ładowanie profilu po logowaniu** — `onAuthStateChange` hydratuje profil, preferencje i dane w tle; callback PKCE nie czeka na dodatkowe zapytanie do bazy.
- **Node.js runtime** — lokalne środowisko, CI i Netlify zostały ujednolicone na Node 22 (`.nvmrc`: `22.15.0`).
- **Publiczny routing językowy** — EN pozostaje bez prefiksu, PL używa `/pl/`, ES `/es/`; przełącznik języka zachowuje odpowiadającą stronę.
- **Sitemap i social metadata** — sitemap powstaje z rejestru tras podczas builda, `/download` został usunięty z indeksu, a OG używa PNG 1200×630.
- **Bundle landing page** — `jsPDF` i encoder GIF pozostają lazy chunkami edytora i nie są preloadowane na publicznym wejściu.

### Fixed
- **PDF ćwiczeń i konspektów** — eksport odwzorowuje widoczną treść, grafikę tablicy i polskie znaki, skaluje szeroki układ do A4 landscape oraz nie generuje pustego pliku.
- **Healthcheck środowiska Netlify** — `/api/health` rozpoznaje gwarantowany w runtime kanoniczny `URL`, dzięki czemu produkcja nie jest błędnie oznaczana jako development.
- **Soft 404 i wspólny canonical SPA** — nieznane ścieżki zwracają 404, a każda prerenderowana strona ma własny self-canonical i wzajemny zestaw hreflang.
- **Google OAuth i COOP** — produkcyjny login nie zależy od `popup.closed` ani komunikacji między oknami, co usuwa zrywanie logowania przez politykę Cross-Origin-Opener-Policy.
- **Snap-to-grid w dragu: `snapEnabled` respektowane** — `moveElement()` w `@tmc/core` przyjmuje opcjonalny parametr `snap` (domyślnie `true`). Single drag i multi-drag czytają `useUIStore.snapEnabled`. Gdy snap OFF, elementy poruszają się pixel-freely. Dotyczy zawodników, piłki, stref, tekstu, sprzętu oraz strzałek (endpointy + curve) (`board.ts`, `useCanvasEventsController.ts`).
- **Multi-drag dla grup** — przeciągnięcie dowolnego członka grupy przesuwa wszystkich członków grupy. Działa dla: grup zaznaczonych elementów (selekcja) oraz grup zdefiniowanych w `groups` w store. Strzałki w multi-drag przesuwają też punkt krzywizny (`curveControl`), zachowując kształt łuków (`useCanvasEventsController.ts`, `ArrowNode.tsx`).
- **Renumber arrows z historią** — `renumberAllArrowsWithHistory()` w `elementsSlice` woła `renumberAllArrows()` + `pushHistory()`. Nowa pozycja "Renumber from 1" w menu kontekstowym strzałki (`elementsSlice.ts`, `canvasContextMenu.ts`).
- **i18n: klucz `contextMenu.renumberArrows`** — dodany w `en.ts`, `pl.ts`, `es.ts`.
- **Etykiety tekstowe: nowy wygląd chipa (Wariant B)** — solidne wypełnienie + 2px kontrastowa ramka (`borderColor`/`borderWidth`, domyślnie przyciemniony `backgroundColor`), radius 8, cień elewacji. W print mode wypełnienie i cień znikają, ale ramka zostaje (sanityzowana do czarnej) — chip wygląda tak samo dobrze na ekranie i na wydruku (`TextNode.tsx`, `types.ts`).
- **Multiline editing dla tekstu** — Enter (bez modyfikatora) zapisuje i zamyka edycję (bardziej naturalny flow klawiaturowy); Shift+Enter dodaje nową linię; klik poza polem nadal zapisuje; Escape nadal odrzuca zmiany. Pole edycji auto-rośnie (wysokość i szerokość) wraz z treścią (`useTextEditController.ts`, `BoardEditOverlays.tsx`, nowy `useAutosizeTextarea.ts`).
- **Wyrównanie tekstu** — nowe pole `textAlign` (`left`/`center`/`right`/`justify`, domyślnie `left`). `Alt+←/→` cykluje wyrównanie dla zaznaczonego (nieedytowanego) tekstu; menu kontekstowe dostało 4 pozycje "Align left/center/right/justify". Konva `<Text>` wymaga jawnego `width`, żeby `align` zadziałał — dodano ukryty węzeł pomiarowy w `TextNode.tsx`, żeby auto-fit nie zamroził się po ustawieniu `width`.
- **Jeden model skrótów: rozmiar i kolor** — `Shift+"+"`/`Shift+"-"` zmienia rozmiar zaznaczonego elementu dowolnego typu (gracz/piłka/strefa/tekst skaluje się, sprzęt skaluje się, strzałka/rysunek zmienia grubość linii). `Alt+↑/↓` cykluje kolor dla każdego typu, tekst włącznie — naprawiono martwą gałąź, która wcześniej ignorowała `Alt` dla zaznaczonego tekstu (już udokumentowaną w `docs/COMMANDS_MAP.md`, ale niezaimplementowaną) (`elementsSlice.ts`, `useKeyboardShortcuts.ts`).

- **Bold/italic — Ctrl/Cmd+B, Ctrl/Cmd+I + mini-toolbar** — nowe skróty działają zarówno przy aktywnej edycji tekstu (pisanie w polu, `useTextEditController.ts`) jak i dla zaznaczonego-nieedytowanego tekstu (`useKeyboardShortcuts.ts`, case `b`/`i` — oba klawisze ignorowały wcześniej `Ctrl/Cmd`, więc były wolne). Pływający mini-toolbar nad zaznaczonym tekstem (`TextAlignToolbar.tsx`) dostał przyciski Bold/Italic obok wyrównania.
- **Auto-kontrast tekstu w chipie** — gdy etykieta ma tło (`backgroundColor`), kolor tekstu jest teraz liczony automatycznie (biały/czarny wg jasności tła) zamiast być niezależnie cyklowanym `color` — naprawia przypadki typu czarny/szary tekst na czarnym lub czerwonym tle, które się zlewały (`TextNode.tsx`, `getContrastInk`).
- **Ręczne rozciąganie chipa (word-wrap)** — nowe pole `TextElement.boxWidth`. Boczne uchwyty Transformera (`middle-left`/`middle-right`, plus rogi) rozciągają szerokość chipa zamiast proporcjonalnie skalować tekst; treść zawija się (`wrap: 'word'`) i wysokość dopasowuje się automatycznie do liczby linii. Przekablowane `onResizeText` przez `BoardPage.tsx` → `BoardCanvasSection.tsx` → `CanvasAdapter.tsx` → `CanvasElements.tsx` → `TextNode.tsx`.
- **"Brak tła" jako przystanek w cyklu Shift+Up** — cykl kolorów tła (`Shift+↑`) przechodzi teraz też przez stan "bez tła, sam tekst", nie tylko przez listę kolorów. `Shift+↓` nadal działa jako szybki skrót bezpośrednio do tego stanu.

### Changed
- **Wycofano `Cmd+Alt+=`/`Cmd+Alt+-` i equipment-only `+`/`-`** — zastąpione przez uniwersalny `Shift+"+"`/`Shift+"-"`. Sam `+`/`-` (bez Shift) zawsze zoomuje boisko, bez wyjątków dla sprzętu. Scroll-wheel-resize nad sprzętem nadal używa `scaleSelectedEquipmentBy` (osobny zakres skali 0.25–3x, niezmieniony w tym passie).
- **Tekst: Shift+Enter dodaje linię, Enter zapisuje** — po feedbacku produktowym cofnięto wcześniejszy wariant (Enter=nowa linia/Ctrl+Enter=zapisz) na rzecz bardziej naturalnego flow: Enter zawsze zatwierdza, Shift+Enter zawsze dodaje linię. Escape zostaje "anuluj" bez zmian.

### Fixed
- **LandingPage: typecheck — implicit any** — 3 wystąpienia `String(t('...'))` jawnie rzutują string zamiast domyślnego `any`, odblokowując pełny `pnpm --filter @tmc/web typecheck` (`LandingPage.tsx`).

## [0.10.0] - 2026-06-30

### Added
- **Viewport: Pitch wypełnia ~85-92% obszaru roboczego** — zwiększono `MAX_FIT_UPSCALE` z 2.4 do 2.8, poprawiono auto-center przy zoomFit (Shift+1) i przy pierwszym załadowaniu (`BoardCanvasSection.tsx`).
- **Canvas: Naturalny pan przez drag pustego obszaru** — przeciągnięcie pustego tła/pitcha przy zoom > 1.1 inicjuje panning z progiem 5 px. Cursor: grab/grabbing. Space+drag nadal działa. Konflikt z marquee/selection rozwiązany przez threshold i priorytet narzędzi (`BoardCanvasSection.tsx`).
- **Squad Bench: Default hidden** — nowe dokumenty mają `squadVisible: false` (`serialization.ts`).
- **Squad Bench: Visibility jako persisted user preference** — dodano `squadBenchVisible` do `useUIStore` z localStorage persist, `toggleSquadBenchVisible`/`setSquadBenchVisible` akcje, cloud sync przez `queueSync`. BoardPage i AppShell czytają z UI store, nie z dokumentu (`useUIStore.ts`, `useBoardPageState.ts`, `AppShell.tsx`).
- **Overlay safe areas: FloatingHelpButton absolutne względem canvas** — zmieniono z `fixed bottom-6 right-6` na `absolute bottom-4 left-4`, aby nie nachodził na ZoomWidget i Squad Bench (`FloatingHelpButton.tsx`).

### Fixed
- **CSP: Content Security Policy** — dodano `fonts.googleapis.com` do `style-src`/`style-src-elem`, `fonts.gstatic.com` do `font-src`, `plausible.io` do `connect-src` (`netlify.toml`).
- **Auth: AbortError przy logowaniu email+password** — usunięto race condition między `signIn()` a `onAuthStateChange` listenerem. `signIn` nie woła już `getCurrentUser()`, używa danych z response. Prefetch projects/folders używa `Promise.allSettled()` z obsługą AbortError.
- **Board: Element placement na pozycji kursora** — `handleStageMouseMove` zapisuje `cursorPosition` do store'a, dzięki czemu dodawanie elementów z TopBar/skrotów klawiszowych trafia tam gdzie wskaźnik myszy.
- **TopBar: Tutorial menu nie blokuje języka i innych akcji** — dropdowny wymuszane przez Coach Tour renderują nieinteraktywny backdrop (`pointer-events-none`), więc pełnoekranowa warstwa `z-40` nie przechwytuje kliknięć w `LanguageSwitcher`, konto ani pozostałe akcje (`TopBar.tsx`).
- **TopBar: Dropdowny nie są przycinane przez prawy klaster akcji** — usunięto `overflow-x-auto` z kontenera akcji, ponieważ absolutne menu języka/narzędzi muszą wychodzić poza pasek bez utraty hit-area (`TopBar.tsx`).
- **Canvas: Naturalny pan nie uzbraja się na elementach i overlayach** — panning przez pusty obszar działa tylko dla lewego przycisku myszy, na rzeczywistym `<canvas>`, bez aktywnego narzędzia rysowania i bez trafienia w draggable node Konvy (`BoardCanvasSection.tsx`).
- **Legal pages: Powrót do tablicy** — link "← back" na `/privacy`, `/terms`, `/cookies` używa `navigate(-1)` z fallbackiem do `/app` zamiast stałego `/`.

## [0.9.0] - 2026-06-22

### Added
- **S-AUTH: Reset hasła end-to-end (S1)** — backend `resetPasswordForEmail`, action `sendResetLink` w store, strona `/auth/reset-password` z formularzem nowego hasła, naprawiony forgot mode w AuthModal.
- **S-AUTH: Email confirmation flow (S2)** — `resendConfirmationEmail` w backend, detekcja niepotwierdzonego emaila przy loginie, przycisk resend w AuthModal, i18n w en/pl/es.
- **S-AUTH: Sync debt cleanup (S3)** — usunięto martwą kolumnę `preferences_updated_at` + trigger; beforeunload flush już używa atomic JSONB-merge przez RPC.
- **S-SITE: Pełny redesign LandingPage (S1)** — 11 sekcji w stylu Linear/Vercel: sticky nav + Download link, hero z dużym animowanym demo tablicy (zawodnicy+strzałki+kroki+eksport), linia zaufania pod CTA, pasek wiarygodności z metrykami, How it works z mini-wizualami, 4 pillar cards z outcome-focused copy, 3 naprzemienne feature spotlights (keyboard-first/steps&export/sync everywhere), use cases z CTA per persona, pricing teaser z 3 kartami (Free/Pro/Team) z prawdziwymi limitami, FAQ accordion (6 Q&A — landing.faq.*), final CTA band. Hero H1 `text-5xl→md:text-7xl`, typograficzna skala, spójny rytm sekcji `py-20→md:py-24`, tylko tokeny design systemu.
- **S-SITE: i18n — nowe klucze** `landing.credibility.*`, `landing.spotlight.*`, `landing.faq.*`, `landing.finalCta.*`, `landing.hero.trustLine` w en/pl/es (identyczna struktura).
- **S-SITE: Spójny PublicFooter** w PublicPageShell + LandingPage + PricingPage, usunięto duplikację footer HTML.
- **S-SITE: Sitemap — dodano /download URL**.
- **S-SITE: Design system compliance** — zastąpiono hardcoded `text-slate-950`/`text-slate-500` tokenami `text-text`/`text-muted` we wszystkich legal pages.
- **S-SITE: LegalReviewBanner** (S3) — wizualny znacznik "draft — pending legal review" na wszystkich legal pages.
- **i18n: klucz `legal.draftBanner`** — dodany w en/pl/es.
- **S-BILLING S1**: Spec dla sprintu S-SITE — jak /pricing przekazuje cykl do PricingModal (`thoughts/2026-06-22/1808_spec-s-site-cycle-propagation.md`)
- **S-BILLING S2**: Testy `getCycleFromPriceId` i `PRICE_TO_CYCLE` w billing.security.test.ts (52 testy, wszystkie zielone)

### Fixed
- **S-AUTH: ResetPasswordPage i18n** — wszystkie user-facing stringi przez `useTranslation()` z `@tmc/ui`, 13 nowych kluczy auth.* w en/pl/es.
- **S-AUTH: Recovery flow dokumentacja** — udokumentowano decyzję o bezpośrednim redirect na `/auth/reset-password` (zamiast przez AuthCallbackPage).
- **S-BILLING S1**: Bug rocznego cyklu w PricingModal — priceId yearly nie propagował poprawnie billing_cycle do create-checkout. Dodano `billingCycle` w body requestu, `getCycleFromPriceId()` w `_stripeConfig.ts`, reset `pricingUpgradeCycle` przy zamknięciu modala. (PATCH)
- **S-BILLING S2**: Webhook hardening — dodano 17 testów stripe-webhook: signature verification, idempotencja (duplicate → 200 z `duplicate: true`), checkout.session.completed, customer.subscription.updated, customer.subscription.deleted, rate limiting, unknown event. (PATCH)
- **S-QA: Bramka jakości** — E2E golden path (Playwright) + CI gate.
  - **S1**: 11 testów E2E z twardymi asercjami: export PNG (`waitForEvent('download')` + `.png` filename assertion), pricing modal z yearly price assertion, golden path add player → export.
  - **S1 (LOOP fix)**: Usunięto wszystkie `if (visible)` soft-guardy. Export test używa `page.waitForEvent('download')`. Checkout test twardo asertuje obecność modala i ceny rocznej. Test PADA gdy funkcja zepsuta (zweryfikowane negatywnie).
  - **S2**: CI workflow z E2E job (`pnpm e2e`) blokujący PR przy failu; `--frozen-lockfile` zamiast `--no-frozen-lockfile` we wszystkich jobach.
  - Wszystkie 113 unit testów + 11 E2E green. CI `--frozen-lockfile` zweryfikowany lokalnie.
- **Skrypty:** `pnpm e2e`, `pnpm e2e:ui` w root `package.json`.

## [0.8.0] - 2026-06-22

### Added
- **UX-B: Cloud sync preferencji (B1)** — synchronizacja między urządzeniami przez `profiles.preferences` JSONB.
  - **B1.1**: Rozszerzono `UserPreferences` o `arrowDefaults`, `zoneDefaults`, `gridSize`, `defaultArrowType`, `stepDuration`, `inspector` (wcześniej tylko theme/grid/snap/bottomBar).
  - **B1.2**: `queueSync` — debounced (600ms) upsert do chmury z `setArrowDefaults`, `setZoneDefaults`, `setGridSize`, `setDefaultArrowType`, `setStepDuration`, `resetElementDefaults`.
  - **B1.3**: Pełny load cloud → local w `useAuthStore` po Google login (wszystkie pola, nie tylko podzbiór).
  - **B1.4**: Migracja lokalnych preferencji → cloud przy pierwszym logowaniu (pusta chmura = push lokalnego stanu).
  - **B1.5**: Usunięto martwy komunikat „Cloud sync coming in a future update" — zaktualizowano klucze locale pl/en/es.
  - **B1.6**: Nowa migracja `20260622000000_add_preferences_updated_at.sql` — kolumna `preferences_updated_at` + trigger dla last-write-wins.
- **UX-B: Redesign panelu preferencji (B2)**: grupowanie w karty (`rounded-lg border bg-surface2 p-4`), mniej scrollowania — Appearance, Editor, Element Defaults, Style Defaults w osobnych kartach, arrow defaults w grid 2-kolumnowym.

## [0.7.2] - 2026-06-22

### Added
- **UX-A: Menu konta — nowa struktura (A3)**: "Opcje edytora", "Ustawienia boiska", "Ustawienia drużyny", "Twój profil" zamiast "Konto i płatności". Ustawienia tablicy/zawodników jako podzakładki. (2026-06-20)
- **UX-A: Klucze i18n dla menu PPM (A4)**: Pełny zestaw `contextMenu.*` w pl/en/es — brak surowych kluczy w context menu canvasu. (2026-06-20)
- **UX-A: Sterowana zakładka inspektora (A8)**: `inspectorActiveTab` w `useUIStore`. Dwuklik obiektu przełącza na zakładkę Właściwości. (2026-06-20)

### Fixed
- **UX-A: Gość nie widzi "Wyloguj" (A2)**: Dla `plan === 'guest'` AccountMenu pokazuje tylko przycisk "Zaloguj się" bez dropdownu. (2026-06-20)
- **UX-A: Logowanie Google — brak ręcznego odświeżania (A5)**: AuthModal zamyka się natychmiast po kliknięciu Google, OAuth działa w tle. (2026-06-20)
- **UX-A: Kontrast menu pomocy (A7)**: Naprawione `text-muted/70` → `text-muted` w `HelpSidebar.tsx` i `FaqCategory.tsx` dla WCAG AA. (2026-06-20)
- **UX-A: Dwuklik elementu na canvasie (A8)**: Usunięto `e.cancelBubble` z `PlayerNode.handleDblClick` i `TextNode.handleDblClick` żeby event propagował do stage handlera.
- **UX-A: "Ustaw jako domyślne" (A6)**: Potwierdzono persist `arrowDefaults`/`zoneDefaults` w `useUIStore` — działa i przeżywa reload. (2026-06-20)
- **UX-A: Zapis dla gościa (A1)**: Cmd+S dla gościa pokazuje toast z CTA logowania zamiast zapisu lokalnego. (2026-06-20)

### Changed
- **UX-A: Przebudowa AccountMenu (A3)**: Nowe 6 pozycji menu + obsługa gościa. `AccountMenu` przyjmuje `onOpenSettings` i `onOpenSquadSettings`. (2026-06-20)

## [0.7.0] - 2026-06-18

### Fixed
- **Triage produkcyjny PROBLEMY 0–14 — 16 poprawek przed release** (2026-06-18)
  - **#0**: Netlify production env wskazuje `pgacjczecyfnwsaadyvj`, Supabase CLI zlinkowany, OAuth authorize działa.
  - **#1/#3**: Ustawienia strefy/strzałki jako domyślne — `addZoneAtCursor`/`addArrowAtCursor` aplikują `zoneDefaults`/`arrowDefaults`.
  - **#2a/2b**: Nazwa drużyny z `teamSettings.name`, kolor z `teamSettings.primaryColor`, auto-GK dla #1.
  - **#4**: Kontrolka koloru strzałki w inspektorze + `ArrowDefaults.color`.
  - **#5**: Usunięto animowany podgląd formacji z `EmptyStateOverlay`.
  - **#6**: Brakujące klucze i18n `pitchPanel.*` w pl/en/es.
  - **#7**: Grupowanie skrótów w Ustawieniach, edycja dla Pro/Club Pro, reset do fabrycznych, runtime override.
  - **#8**: Wersja z `package.json` przez `appVersion`, social CTA, feedback, kontakt, linki prawne w "O aplikacji".
  - **#9**: Zakładka FAQ w Ustawieniach z wyszukiwarką i kategoriami.
  - **#10**: CTA "Zgłoś błąd" i "Wyślij feedback" jako linki mailto.
  - **#11**: Placeholder "Zawodnik" w szybkim dodawaniu + dark mode fix.
  - **#12a/12b**: Checkbox GK w szybkim dodawaniu + Ustawienia → Skład; `V` tylko dla zaznaczonych, `Shift+V` = orientacja.
  - **#13**: Czułość rotacji wizji zwiększona (`ORIENTATION_DRAG_SENSITIVITY = 1.35`).
  - **#14**: Watermark "TMC STUDIO" na canvasie dla free/guest, ukryty w trybie print.
  - Pliki: 23 pliki zmodyfikowane (apps/web, packages/ui, packages/board, packages/core).

### Added
- **Edytor: groty strzałek, grubość linii, obrys stref + domyślne style użytkownika** (2026-06-18)
  - Strzałki: wybór grota początkowego/końcowego (strzałka / brak / kreska / punkt), skróty „Podwójny grot" / „Ukryj groty", suwak grubości linii (1–12 px), żywy podgląd. Model: `ArrowElement.startHead?/endHead?`; render w `ArrowNode` — groty jako osobne kształty zorientowane wg stycznej, działają też na krzywych.
  - Strefy: sekcja w inspektorze — styl linii granicznej (ciągła/przerywana/brak), grubość (1–8 px), kolor obrysu (próbki + własny), markery narożne. Model: `ZoneElement.borderWidth?/showCorners?`.
  - Domyślne style użytkownika: `ArrowDefaults` (grubość per typ pass/run/shoot/dribble + groty) i `ZoneDefaults` (obrys/wypełnienie/krycie) w `@tmc/core`; trzymane i persystowane w `useUIStore`. Nowe strzałki/strefy startują z tymi wartościami.
  - „Ustaw jako domyślne" w inspektorze (strzałka i strefa) zapisuje bieżący wygląd jako domyślny; pełny edytor + „Przywróć domyślne" w Ustawienia → Preferencje.
  - i18n: pl/en/es.
  - Pliki: `packages/core/src/types.ts`, `packages/board/src/{ArrowNode,ZoneNode}.tsx`, `packages/ui/src/{RightInspector,SettingsModal,primitives}.tsx`, `apps/web/src/store/{useUIStore,slices/elementsSlice}.ts`, `apps/web/src/app/board/{BoardPage,useBoardPageHandlers}.tsx`, `routes/useBoardPageState.ts`, `orchestrators/ModalOrchestrator.tsx`, `AppShell.tsx`, `locales/{en,pl,es}.ts`.

### Changed
- **Inspektor + dolny pasek + ławka składu — układ i kondensacja** (2026-06-18)
  - Sekcja strzałki skondensowana: grubość + groty start/koniec obok siebie (2 kolumny) + akcje w jednym rzędzie (set-default jako ikona).
  - Domyślna szerokość inspektora 280 → 340 px (`DEFAULT_INSPECTOR_WIDTH` w `RightInspector` i `useUIStore`).
  - Ławka składu: jeden poziomy pasek — przełącznik składu po lewej (większy/wyraźniejszy), zawodnicy w poziomym scrollu, ikony po prawej; ~2× niższa.
  - Ławka i pasek animacji przeniesione do normalnego flow (pełna szerokość); obszar roboczy sam się dokleja, bez rezerwowanej pustej przestrzeni. Pasek animacji można ukryć (zwijanie podpięte do `bottomBarCollapsed` + `onToggleCollapsed`).
  - Pliki: `packages/ui/src/{RightInspector,SquadBench,SmartBottomBar}.tsx`, `apps/web/src/app/board/BoardPage.tsx`, `apps/web/src/store/useUIStore.ts`.

### Fixed
- **i18n: brakujące klucze (surowe „topbar.pitch" itd.)** (2026-06-18)
  - Dodano 14 brakujących kluczy w pl/en/es: `topbar.pitch/pitchTitle`, `pitchPanel.boardView/boardResetTitle/boardResetDesc/boardResetConfirm`, `commands.toast.{groupUngrouped,selectionLockToggled,selectionLocked,selectionUnlocked}`, `common.close/saving`, `tutorial.finish`, `appToast.clubCreated`.
- **PR-4/PR-5: opcje widoczne w inspektorze, ale bez efektu** (2026-06-18)
  - Dowiązano logikę: nowe akcje `updateArrowStyle`/`updateZoneStyle` w store, routing w `handleUpdateElement`, mapowanie `startHead/endHead/border*` w `inspectorElement`.
- **Strefy: niewidoczny obrys / „nie działa" grubość** (2026-06-18)
  - `ZoneNode`: obrys renderowany jako osobny, w pełni kryjący kształt (wcześniej dziedziczył niskie krycie wypełnienia → był niewidoczny, a zmiana grubości pozornie nic nie robiła); domyślny kolor obrysu = przyciemnione wypełnienie. Dynamiczny `strokeWidth`/dash + markery narożne.
- **Inspektor: brak przewijania do końca (ucięty dół, „dziura")** (2026-06-18)
  - `PropsTab`: sztywne `max-h-[calc(100vh-180px)]` → `h-full overflow-y-auto pb-6` — dół sekcji (m.in. przycisk „Ustaw jako domyślne") jest teraz dostępny.
- **Zdublowany / przelewający się widok planszy** (2026-06-18)
  - Po przeniesieniu dolnego paska do normalnego flow wiersz główny dostał `min-h-0`, dzięki czemu kolumna `h-screen` znów mieści się w jednym ekranie (boisko poprawnie się kurczy).

### Added
- **Pricing: shared config + cycle propagation + Team calculator** (2026-06-18)
  - Utworzono `packages/ui/src/pricingConfig.ts` — jedno źródło prawdy dla display prices i Stripe Price IDs (DISPLAY_PRICES, STRIPE_PRICES, SAVE_PERCENT).
  - PricingModal przyjmuje `initialCycle` prop — cykl wybrany na `/pricing` (monthly/yearly) zachowuje się w checkout.
  - `/pricing` → `/app?upgrade=pro&cycle=yearly` → PricingModal otwiera się na yearly, używa yearly priceId.
  - "Save 17%" badge przy yearly toggle w PricingPage i PricingModal.
  - Team kalkulator na `/pricing`: 5×Pro ($45/mo) vs Team ($29/mo) — oszczędność $16/mo ($160/yr).
  - i18n: teamCalc sekcja w en/pl/es.
  - Trial: nie implementowany (decyzja: Free ma dość funkcji by pokazać wartość).

### Changed
- **Tutorial (Coach Tour) — przebudowa: ujawnianie realnych elementów** (2026-06-18)
  - Każdy krok teraz *otwiera i podświetla prawdziwy element UI* zamiast pokazywać atrapę w karcie:
    - Kroki 1/2/4/8 otwierają realne rozwijane menu paska (Zawodnicy / Strzałki / Sprzęt / Eksport) — przez nowy sterowany prop `tutorialMenu` przekazany do `PlayersMenu/ArrowsMenu/EquipmentMenu/ExportMenu`; spotlight celuje w panel menu (`data-tour` na panelach, nie na przyciskach).
    - Krok 3 (Kierunek) zaznacza zawodnika i otwiera Inspektor z sekcją „Zaawansowane" (orientacja / ramiona / stożek widzenia) — sekcja domyślnie rozwinięta.
    - Krok 5 rozwija Ławkę składu, krok 6 podnosi pasek animacji, krok 7 otwiera szufladę Projektów, krok 9 otwiera pływający modal Ustawień.
  - Mechanizm: nowy callback `onStepShow` w `TutorialOverlay` + reveal-actions w `BoardPage.handleTutorialStepShow`; pomiar celu po animacji otwarcia panelu (seria prób repozycjonowania 0–520 ms). Pełnoekranowe panele (szuflada Projektów, modal Ustawień) otwierane tylko na swoim kroku i zamykane przy przejściu/zamknięciu.
  - Usunięto auto-przewijanie kroków → nawigacja ręczna + klawiatura (←/→/Enter/Esc). Atrapa-demo w karcie pokazywana tylko jako fallback, gdy nie ma realnego celu. Dodano pulsujący spotlight; `--z-tutorial` podniesiony 38 → 55 (nad overlayami z-50).
  - Pliki: `packages/ui/src/TutorialOverlay.tsx`, `tutorialSteps.ts`, `TopBar.tsx`, `ProjectsDrawer.tsx`, `SettingsModal.tsx`, `RightInspector.tsx`, `theme/tokens.css`; `apps/web/src/app/board/BoardPage.tsx`, `BoardTopBarSection.tsx`, `routes/useBoardPageState.ts`, `AppShell.tsx`.
- **Jeden tutorial dla wszystkich planów; krok 9 = Ustawienia** (2026-06-18)
  - `getStepsForPlan` dołącza krok 9 dla *każdego* planu (wcześniej tylko `team`). Krok 9: „Zarządzaj swoimi ustawieniami" → otwiera modal Ustawień. `TEAM_STEP` przemianowany na `SETTINGS_STEP` (alias zachowany dla zgodności).
  - Finalny przycisk tutoriala zawsze „Stwórz swoją pierwszą grafikę" (nowy klucz i18n `tutorial.finish`, PL/EN/ES) zamiast „Zacznij trenować".
  - Wyłączono auto-otwieranie osobnego `ClubWelcomeModal` — eliminuje nieprzetłumaczony ekran `club.welcome.*`; club/team dostają to samo jedno przejście tutoriala.
  - Pliki: `packages/ui/src/tutorialSteps.ts`, `locales/{en,pl,es}.ts`, `apps/web/src/app/AppShell.tsx`.

### Added
- **Moduł animacji włączony (dev)** (2026-06-18)
  - `VITE_ANIMATION_ENABLED=true` w `.env.local` — widoczny dolny pasek animacji / oś kroków + skróty (N / L / X, ←/→, Space). Produkcja/Netlify: ustawić tę zmienną w dashboardzie hostingu.
  - Plik: `.env.local`.

### Fixed
- **Dark mode — kontrast „czarnych" napisów** (2026-06-18)
  - Ławka składu: chipy zawodników `bg-surface` → `bg-surface2` (kontrast względem tła ławki); etykiety / liczniki / podpowiedź „Przeciągnij…" `text-muted/60–80` → pełny `text-muted`.
  - Paleta poleceń: niezaznaczone pozycje `text-text/80` → `text-text`.
  - Pliki: `packages/ui/src/SquadBench.tsx`, `CommandPaletteModal.tsx`.
- **Tutorial — pętla aktualizacji Reacta** (2026-06-18)
  - Efekt „reveal" zależny wyłącznie od indeksu kroku (callbacki trzymane w refach) + zabezpieczone settery paneli — usuwa „Maximum update depth exceeded".
  - Plik: `packages/ui/src/TutorialOverlay.tsx`.

## [0.6.1] - 2026-06-17

### Security
- **Supabase DB migracje na produkcję (6 migracji)** (2026-06-17)
  - `20260615000000_add_organizations` — tabele organizacji i członkostwa
  - `20260615000001_org_ownership_transfer` — transfer własności organizacji
  - `20260615000002_simplify_org_roles` — uproszczenie ról (admin/coach → member)
  - `20260615000003_tighten_storage_policies` — uszczelnienie polityk storage (avatars, thumbnails); dodano `DROP POLICY IF EXISTS` dla idempotencji
  - `20260615000004_add_team_tables` — tabele teams/team_members
  - `20260615000005_fix_accept_invitation_ambiguous_column` — fix kolumny w accept_invitation

### Fixed
- **Idempotencja storage policies** (2026-06-17)
  - Dodano `DROP POLICY IF EXISTS` przed `CREATE POLICY` w `20260615000003_tighten_storage_policies.sql` — bezpieczne ponowne uruchomienie migracji.
  - Plik: `supabase/migrations/20260615000003_tighten_storage_policies.sql`

## [0.6.0] - 2026-06-13

### Added
- **Export 100% resolution** (2026-06-13)
  - Dynamiczny `pixelRatio` dla wszystkich formatów exportu: `Math.max(2, Math.ceil(canvasWidth / stageW))` — full canvas resolution niezależnie od zoom viewportu.
  - PNG, PNG-all, JPG, GIF, PDF — wszystkie exportują w pełnej rozdzielczości boiska.
  - Plik: `apps/web/src/hooks/useExportController.ts`.
- **Wyginanie strzałek (łuki) — bend handle** (2026-06-13)
  - Każdą strzałkę (pass / run / shoot / dribble) można wygiąć w gładki łuk. Po zaznaczeniu pojawia się niebieski uchwyt na środku — przeciągnięcie tworzy krzywą (kwadratowa Béziera), dwuklik prostuje.
  - Wykorzystane istniejące pole `ArrowElement.curveControl`; uchwyt reprezentuje wierzchołek łuku (wygodniejszy UX niż surowy punkt kontrolny).
  - Parametr `endpoint` rozszerzony o `'control'` w całym łańcuchu (ArrowNode → ArrowsLayer → BoardCanvas → store). `updateArrowEndpoint` ustawia/czyści `curveControl` (snap do prostej przy zbliżeniu do środka).
  - Pliki: `packages/board/src/ArrowNode.tsx`, `apps/web/src/store/slices/elementsSlice.ts`, sygnatury w `ArrowsLayer`, `BoardCanvas`, `CanvasElements`, `CanvasAdapter`, `BoardCanvasSection`, `useCanvasEventsController`, `useCanvasInteraction`, `CommandRegistry`.
- **Bramkarz — wyróżniony kolor + skrót** (2026-06-13)
  - `applyFormation` oznacza bramkarza formacji (`role === 'GK'`) jako `isGoalkeeper`, więc po Shift+1..6 / 1..6 GK renderuje się w kolorze bramkarskim drużyny.
  - Domyślne `goalkeeperColor` w `DEFAULT_TEAM_SETTINGS` są teraz odrębne i kontrastujące: Team 1 żółty `#fbbf24`, Team 2 pomarańczowy `#f97316`, Team 3 różowy, Team 4 cyan.
  - Nowy skrót **Shift+G**: zaznaczony zawodnik z pola → zostaje bramkarzem; zaznaczony bramkarz / brak zaznaczenia → cykl koloru bramkarza drużyny (`cycleGoalkeeperColor`). Wpis dodany do ściągawki skrótów.
  - Pliki: `packages/core/src/types.ts`, `apps/web/src/store/slices/elementsSlice.ts`, `apps/web/src/hooks/useKeyboardShortcuts.ts`, `packages/ui/src/CheatSheetOverlay.tsx`.

### Changed
- **UI redesign — Faza 1+2: wspólne prymitywy + przebudowa inspektora** (2026-06-13)
  - Nowy plik `packages/ui/src/primitives.tsx`: `Toggle`, `SettingRow`, `Section` (zwijana), `Field` + `inputClass`, `Slider`, `ColorSwatchRow`, `SegmentedControl`. Jedno źródło prawdy na tokenach semantycznych (patrz `docs/DESIGN_SYSTEM.md` §10.8).
  - `RightInspector` — `PropsTab` przebudowany: kontekstowy nagłówek (chip drużyny + numer + pozycja jako tekst, zamiast fałszywych edytowalnych pól X/Y), opcje pogrupowane w zwijane sekcje **Identity / Appearance / Role / Advanced** (Advanced domyślnie zwinięte), wszystkie toggle/slider/pola z prymitywów. Usunięto emoji 🔄 (ikona SVG). Pasek 5 zakładek nie zawija się już do 2 rzędów (flex zamiast grid-cols-3).
  - `SettingsModal` — 4 powielone inline toggle'e (motyw / siatka / snap / squad) zastąpione współdzielonym `Toggle`.
  - Pliki: `packages/ui/src/primitives.tsx`, `packages/ui/src/index.ts`, `packages/ui/src/RightInspector.tsx`, `packages/ui/src/SettingsModal.tsx`, `docs/DESIGN_SYSTEM.md`.
- **UI redesign — Faza 3: konsolidacja IA (inspektor odchudzony, ustawienia z lewą nawigacją)** (2026-06-13)
  - `SettingsModal` przebudowany na **lewy pasek nawigacji** pogrupowany w sekcje **Account** (Profile / Security / Billing), **Editor** (Preferences / Squad) i **Board** (Teams / Pitch). Emoji w zakładkach zastąpione ikonami SVG.
  - Zakładki **Teams** i **Pitch** przeniesione z inspektora do `SettingsModal` (sekcja Board) — renderują `TeamsPanel` / `PitchPanel`. Inspektor zszczuplony z **5 do 3 zakładek** (Props / Layers / Objects).
  - Ustawienia drużyn/boiska/print-mode przepięte przez `ModalOrchestrator` → `AppShell` bezpośrednio ze store'a (`document.teamSettings`, `document.pitchSettings`, `updateTeamSettings`, `updatePitchSettings`, `isPrintMode`, `togglePrintMode`).
  - Pliki: `packages/ui/src/SettingsModal.tsx`, `packages/ui/src/RightInspector.tsx`, `apps/web/src/app/board/BoardPage.tsx`, `apps/web/src/app/orchestrators/ModalOrchestrator.tsx`, `apps/web/src/app/AppShell.tsx`.
- **UI redesign — Faza 4: domknięcie planu** (2026-06-13)
  - **Inspektor 3 → 2 zakładki:** Layers i Objects scalone w jeden panel (widoczność warstw + grupy u góry, przeszukiwalna lista obiektów poniżej). Zostają: Props / Layers.
  - **Tryb motywu Light / Dark / System** — `useUIStore` dostał `themeMode` + `setThemeMode` z rozwiązywaniem `system` przez `matchMedia` i nasłuchem zmian OS. W `SettingsModal` → Preferences renderowany `SegmentedControl` zamiast przełącznika. Przepięte przez `ModalOrchestrator` → `AppShell`.
  - **Wizualny szlif `SettingsModal`** — zahardkodowane klasy (`text-gray-*`, `bg-white/5`, `bg-blue-600`, `bg-gray-700`, `border-white/*`) zamienione na tokeny semantyczne (`text-muted`, `bg-surface2`, `bg-accent`, `border-border`); przyciski na tłach kolorowych zachowują biały tekst. Preferences używają `SettingRow` + `SegmentedControl`.
  - **Multi-select w inspektorze** — zaznaczenie wielu elementów pokazuje wspólne właściwości: suwak krycia (batch) + Show/Hide labels. Nowa akcja store `updateSelectedElements`.
  - Pliki: `packages/ui/src/RightInspector.tsx`, `packages/ui/src/SettingsModal.tsx`, `packages/ui/src/primitives.tsx`, `apps/web/src/store/useUIStore.ts`, `apps/web/src/store/slices/elementsSlice.ts`, `apps/web/src/app/board/BoardPage.tsx`, `apps/web/src/app/orchestrators/ModalOrchestrator.tsx`, `apps/web/src/app/AppShell.tsx`.

- **Layers — kompletne show/hide + Footer social** (2026-06-13)
  - Panel warstw dostał brakujące przełączniki: **Equipment** i **Drawings** (wcześniej zahardkodowane na zawsze-widoczne), a „Labels" doprecyzowano na **Text & Labels**. `LayerVisibility`/`LayerType` rozszerzone w `useUIStore` i inspektorze; `BoardCanvasSection` realnie podpina `equipment`/`drawings` zamiast `true`.
  - **Footer**: dodane ikony **X** i **LinkedIn** + numer wersji obok copyrightu (`Footer` ma teraz prop `version`).
  - Naprawione blokery builda z równolegle edytowanego kodu (feature squad team3/team4): błąd składni JSX w liście squadu w `SettingsModal`, niespójny typ `onAddSquadPlayer` (ujednolicony na `Team` w `SettingsModal`/`ModalOrchestrator`), oraz brakujący w destrukturyzacji prop `onOpenSquadSettings` w `TopBar`.
  - Pliki: `apps/web/src/store/useUIStore.ts`, `packages/ui/src/RightInspector.tsx`, `apps/web/src/app/board/BoardCanvasSection.tsx`, `packages/ui/src/Footer.tsx`, `apps/web/src/app/AppShell.tsx`, `packages/ui/src/SettingsModal.tsx`, `packages/ui/src/TopBar.tsx`, `apps/web/src/app/orchestrators/ModalOrchestrator.tsx`.
  - **Pozostało z planu:** nowe sekcje Settings (Language, Keyboard shortcuts, Editor defaults, Data & privacy, About) oraz i18n PL/EN/ES z przełącznikiem flagi (react-i18next — wymaga instalacji zależności).
- **i18n PL/EN/ES + przełącznik flagi w top barze** (2026-06-13)
  - Zero-zależnościowa warstwa i18n w `@tmc/ui` (`i18n.tsx`) z API wzorowanym 1:1 na **react-i18next** (`useTranslation().t`, `i18n.changeLanguage`) — silnik można później podmienić na react-i18next (pod macOS/Android/desktop) bez ruszania komponentów.
  - Słowniki `packages/ui/src/locales/{en,pl,es}.ts` (kształt JSON, reużywalne między web / React Native / Electron). Wykrywanie języka z przeglądarki + zapamiętywanie w `localStorage`, fallback do EN.
  - `LanguageSwitcher` — dropdown z flagami **SVG** (nie emoji): Polski / English / Español, z aktywnym stanem i obsługą klawiatury. Wpięty w prawy klaster `TopBar`.
  - Przetłumaczone na start: `Footer` (Privacy/Terms/Cookies/Contact + pokaż/ukryj) oraz tytuły w `TopBar` (Focus/Theme/Help). Reszta stringów do uzupełnienia fazami (Settings, Inspector, toasty).
  - `LanguageProvider` owija aplikację w `main.tsx`.
  - Pliki: `packages/ui/src/i18n.tsx`, `packages/ui/src/LanguageSwitcher.tsx`, `packages/ui/src/locales/*.ts`, `packages/ui/src/index.ts`, `packages/ui/src/TopBar.tsx`, `packages/ui/src/Footer.tsx`, `apps/web/src/main.tsx`.
- **Settings — nowa grupa „General" (Language / Shortcuts / About)** (2026-06-13)
  - Lewa nawigacja `SettingsModal` dostała grupę **General**: **Language** (`SegmentedControl` PL/EN/ES spięty z i18n), **Shortcuts** (zwięzła ściągawka skrótów) i **About** (wersja + linki X/LinkedIn/GitHub/Contact). Ikony SVG w nawigacji.
  - Pozostałe propozycje (Editor defaults, Data & privacy import/eksport JSON) odłożone — wymagają nowego stanu w store i hooków serializacji.
  - Plik: `packages/ui/src/SettingsModal.tsx`.
- **Eksport/import planszy (JSON) + rozszerzenie tłumaczeń** (2026-06-13)
  - Store: `exportBoardToFile()` i `importBoardFromFile(file)` w `documentSlice` (na bazie `exportDocument`/`importDocument` z core). Import podmienia bieżącą planszę i resetuje historię. Wpięte przez `ModalOrchestrator` → `AppShell`; w `SettingsModal` sekcja **Data & privacy** (Export/Import).
  - i18n: nowe namespace'y `inspector.*` i `settings.*` w `locales/{en,pl,es}.ts`. Przetłumaczony **RightInspector** — zakładki (Props/Layers), tytuły sekcji (Identity/Appearance/Role/Advanced/Numbering/Sequence), etykiety pól, multi-select, nazwy warstw, wyszukiwarka obiektów — oraz grupy nawigacji w Settings (Account/Editor/Board/General).
  - Pliki: `apps/web/src/store/slices/documentSlice.ts`, `packages/ui/src/RightInspector.tsx`, `packages/ui/src/locales/*.ts`, `apps/web/src/app/orchestrators/ModalOrchestrator.tsx`, `apps/web/src/app/AppShell.tsx`.
- **Tłumaczenia — CheatSheet + Command Palette** (2026-06-13)
  - Namespace'y `cheatsheet.*` i `palette.*` w `locales/{en,pl,es}.ts`. `CheatSheetOverlay`: nagłówek, zakładki, tytuły sekcji i stopka po PL/EN/ES. `CommandPaletteModal`: placeholder wyszukiwania, „brak wyników" i nazwy kategorii.
  - Pliki: `packages/ui/src/CheatSheetOverlay.tsx`, `packages/ui/src/CommandPaletteModal.tsx`, `packages/ui/src/locales/*.ts`.
- **Tłumaczenia — etykiety komend + toasty skrótów** (2026-06-13)
  - `createCommandActions` przyjmuje opcjonalny `t`, więc etykiety akcji w Command Palette korzystają teraz z `commands.*` zamiast stałych angielskich stringów. Dotyczy elementów, edycji, widoku, kroków/playbacku i eksportu.
  - `useKeyboardShortcuts` używa `commands.toast.*` / `commands.confirm.*` dla toastów i potwierdzeń po skrótach klawiszowych: dodawanie elementów/sprzętu, undo/redo, copy/paste, vision/orientation, grid, zapis, print mode, animacja, edycja tekstu, resize/rotation, formacje i czyszczenie planszy.
  - Pliki: `apps/web/src/commands/commandPalette/createCommandActions.ts`, `apps/web/src/app/board/useBoardPageHandlers.ts`, `apps/web/src/hooks/useKeyboardShortcuts.ts`, `packages/ui/src/locales/*.ts`.
- **Tłumaczenia — główne modale i panele pomocy/projektów** (2026-06-13)
  - Dodane namespace'y `emptyState.*`, `auth.*`, `confirm.*`, `limits.*`, `folders.*`, `pricing.*`, `projects.*`, `help.*`, `tutorial.*` w `locales/{en,pl,es}.ts`.
  - Przetłumaczone: `EmptyStateOverlay`, `AuthModal`, `ConfirmModal`, `LimitReachedModal`, `CreateFolderModal`, `FolderOptionsModal`, `PricingModal`, najważniejszy chrome `ProjectsDrawer`, `HelpSidebar` oraz `TutorialOverlay` (teksty kroków, CTA, demo labels, aria-labels).
  - Pliki: `packages/ui/src/{EmptyStateOverlay,AuthModal,ConfirmModal,LimitReachedModal,CreateFolderModal,FolderOptionsModal,PricingModal,ProjectsDrawer,HelpSidebar,TutorialOverlay}.tsx`, `packages/ui/src/locales/*.ts`.
- **Tłumaczenia — dolny chrome, inspektor i panele narzędziowe** (2026-06-13)
  - Dodane namespace'y `bottomSteps.*`, `selection.*`, `teamsPanel.*`, `pitchPanel.*`, `zoom.*`, `offline.*`, `shortcutsHint.*`, `bottomSheet.*`, `smartBottom.*` oraz brakujące klucze `inspector.*`, `palette.*`, `cheatsheet.*`, `commands.add-freehand-draw`.
  - Przetłumaczone: `BottomStepsBar`, `FloatingHelpButton`, `SelectionToolbar`, `TeamsPanel`, `PitchPanel`, `ZoomWidget`, `OfflineBanner`, `ShortcutsHint`, `BottomSheet`, `SmartBottomBar`, `Footer`, `CheatSheetOverlay`, `CommandPaletteModal` i pozostałe widoczne etykiety/aria w `RightInspector`.
  - Pliki: `packages/ui/src/{BottomStepsBar,FloatingHelpButton,SelectionToolbar,TeamsPanel,PitchPanel,ZoomWidget,OfflineBanner,ShortcutsHint,BottomSheet,SmartBottomBar,Footer,CheatSheetOverlay,CommandPaletteModal,RightInspector}.tsx`, `packages/ui/src/locales/*.ts`.
- **Tłumaczenia — toasty aplikacji i store** (2026-06-13)
  - Dodane namespace'y `exportToast.*`, `billingToast.*`, `settingsToast.*`, `projectToast.*`, `appToast.*`, `storeToast.*` oraz nie-hookowy helper `translate()` dla Zustand store / usług poza Reactem.
  - Przetłumaczone toasty eksportu, billing portal, settings/account, projekty/foldery, payment return, login/dev login, limit kroków, menu kontekstowe planszy, zoom/online/offline/save retry oraz prompt zapisu pracy gościa do chmury.
  - Pliki: `apps/web/src/hooks/{useExportController,useBillingController,useSettingsController,useProjectsController}.ts`, `apps/web/src/app/AppShell.tsx`, `apps/web/src/app/routes/useBoardPageState.ts`, `apps/web/src/app/board/useBoardPageHandlers.ts`, `apps/web/src/store/{useUIStore,useAuthStore}.ts`, `packages/ui/src/i18n.tsx`, `packages/ui/src/locales/*.ts`.
- **Tłumaczenia — Settings, TopBar, Squad i legacy UI** (2026-06-13)
  - Rozszerzone namespace'y `topbar.*`, `settings.*`, `squadBench.*` i dodany `legacy.*`.
  - Przetłumaczone: `TopBar` (menu narzędzi, eksport, status zapisu, account menu), `SettingsModal` (profil, security, billing, preferences, squad, language/shortcuts/about/data), `SquadBench` (inline quick add, team switcher, aria/title/hinty) oraz legacy `Toolbar`/`RightPanel`.
  - Po audycie UI zostały tylko brandy/social aria, przykładowe placeholdery auth (`John Doe`, `you@example.com`) i literal `DELETE` w potwierdzeniu usunięcia konta.
  - Pliki: `packages/ui/src/{TopBar,SettingsModal,SquadBench,Toolbar,RightPanel}.tsx`, `packages/ui/src/locales/*.ts`.
- **Tłumaczenia — strony legal** (2026-06-14)
  - Dodany namespace `legal.*` w słownikach PL/EN/ES.
  - Przetłumaczone statyczne strony: Privacy Policy, Terms of Service i Cookie Policy wraz z listami, linkami, opisami usług oraz przyciskiem powrotu.
  - Pliki: `apps/web/src/pages/{PrivacyPolicy,TermsOfService,CookiePolicy}.tsx`, `packages/ui/src/locales/*.ts`.
- **Tłumaczenia — domknięcie audytu UI** (2026-06-14)
  - Placeholdery w `AuthModal` oraz aria-labels linków social w `Footer` przepięte na słowniki PL/EN/ES.
  - Po audycie hardcoded copy pozostały tylko brandy/nazwy usług i literal `DELETE` w potwierdzeniu usunięcia konta.
  - Pliki: `packages/ui/src/{AuthModal,Footer}.tsx`, `packages/ui/src/locales/*.ts`.
- **Settings — Editor defaults** (2026-06-14)
  - Preferences dostały sekcję **Editor defaults**: domyślny typ strzałki dla ogólnych akcji „Add Arrow" oraz domyślny czas kroku animacji.
  - Ustawienia są persistowane w `useUIStore`; domyślna strzałka działa w pustym stanie planszy, SmartBottomBar i menu kontekstowym.
  - Pliki: `apps/web/src/store/useUIStore.ts`, `apps/web/src/app/AppShell.tsx`, `apps/web/src/app/routes/useBoardPageState.ts`, `apps/web/src/app/board/{BoardPage,useBoardPageHandlers}.tsx`, `packages/ui/src/SettingsModal.tsx`, `packages/ui/src/locales/*.ts`.
- **Command Palette — Grid/Snap actions** (2026-06-14)
  - `toggle-grid` i `toggle-snap` w Command Palette wykonują teraz realne akcje zamiast pokazywać komunikat „coming soon".
  - Naprawiony odwrócony toast w Settings po przełączeniu widoczności siatki.
  - Pliki: `apps/web/src/commands/commandPalette/createCommandActions.ts`, `apps/web/src/app/board/useBoardPageHandlers.ts`, `apps/web/src/app/AppShell.tsx`, `packages/ui/src/locales/*.ts`.
- **Settings — Grid density** (2026-06-14)
  - Preferences dostały suwak gęstości siatki 5–40 px. Wartość jest persistowana w `useUIStore`, steruje renderem siatki boiska i snapowaniem nowych oraz przesuwanych elementów.
  - Pliki: `apps/web/src/store/useUIStore.ts`, `apps/web/src/app/routes/useBoardPageState.ts`, `apps/web/src/store/slices/elementsSlice.ts`, `apps/web/src/app/{AppShell,orchestrators/ModalOrchestrator}.tsx`, `packages/ui/src/SettingsModal.tsx`, `packages/ui/src/locales/*.ts`.
- **Command effects — add/update/group parity** (2026-06-14)
  - `board/effect.ts` obsługuje teraz parametry pozycji/rozmiaru/tekstu dla dodawania strzałek, stref, tekstu i sprzętu oraz realne `groupSelected`/`ungroupSelected` bez ostrzeżeń „not implemented".
  - Główne `createCommandRegistry()` podpina `animation.play/pause/stop` oraz `edit.cut/copy/paste` do istniejących store actions zamiast placeholderów.
  - Usunięty nieaktualny TODO Quick Edit z legacy hooka interakcji; inline edit numeru zawodnika pozostaje podpięty przez `BoardPage` i `BoardOverlays`.
  - Pliki: `apps/web/src/commands/{registry,types}.ts`, `apps/web/src/commands/board/effect.ts`, `apps/web/src/hooks/useCanvasInteraction.ts`.
- **Tłumaczenia — auth store error states** (2026-06-14)
  - Stałe angielskie komunikaty błędów w `useAuthStore` zamienione na sentinel-klucze (`auth.errorInitFailed`, `auth.errorOfflineMode`); `AuthModal` tłumaczy je przy renderze, dynamiczne błędy Supabase przechodzą bez zmian.
  - Pliki: `apps/web/src/store/useAuthStore.ts`, `packages/ui/src/AuthModal.tsx`, `packages/ui/src/locales/*.ts`.
- **Polityka i18n — agenci + docs** (2026-06-14)
  - Skodyfikowana reguła „każdy user-facing tekst w 3 językach (en/pl/es)" jako binding Hard Rule w `docs/SYSTEM_ARCHITECTURE.md` §11 Tier 1; operacyjna checklista + komendy w skillu `ui-delivery`.
  - Odwołania dodane w agentach MasterAutopilot (zasady nadrzędne, DoD, MasterVerifier), Implementer i Delivery oraz w skillu `docs-update`.
  - Pliki: `docs/SYSTEM_ARCHITECTURE.md`, `.github/skills/{ui-delivery,docs-update}/SKILL.md`, `.github/agents/{master-autopilot,implementer,delivery}.md`.
- **Squad Bench redesign — visual polish + 4 teams + quick-add + usuwanie** (2026-06-13)
  - **Export 100% resolution fix**: Dynamiczny `pixelRatio` dla wszystkich formatów (PNG, JPG, PDF, GIF) — `Math.max(2, Math.ceil(canvasWidth / stageW))`. Full board resolution niezależnie od zoomu.
  - **Squad Bench redesign**: Circle glyph zamiast team shapes (identycznie jak na boisku), `DEFAULT_TEAM_SETTINGS` jako SSOT kolorów, `animate-fade-in` z kaskadowym `animation-delay`, hover glow (`shadow-[0_0_10px_rgba(46,230,166,0.25)]`), badge count per team section, `max-w-[85px]` zamiast 60px (naprawione obcinanie imion).
  - **1 team visible + team switcher**: Zamiast 4 drużyn naraz — dropdown z kolorowym badge + nazwą + count, kropki do szybkiego skoku.
  - **Inline quick-add**: Kliknięcie pustego slota `+` otwiera formularz (name + number), Enter zatwierdza, Escape anuluje. Bez nawigacji do Settings.
  - **Usuwanie zawodnika**: Czerwony X w kółku na hover (top-right corner) w Squad Bench.
  - **4 teams**: Settings → Squad select z Team 1/2/3/4, kolorowe badge dla team3/team4.
  - **Free/Premium limity**: Free max 5 (reszta locked + kłódka), Premium 25/team.
  - **isDirty fix**: Wszystkie akcje squad wołają `get().markDirty()` zamiast ręcznego `set({ isDirty: true })` — autozapis (i localStorage persistence) działa poprawnie.
  - **TopBar CTA**: PlayersMenu → "Preset your squad — Easy drag & drop onto the pitch".
  - **Unifikacja typu**: `SquadPlayerItem` + `SquadPlayerSettings` → jeden `SquadPlayer` z `@tmc/core`.
  - Pliki: `packages/ui/src/SquadBench.tsx`, `packages/ui/src/SettingsModal.tsx`, `packages/ui/src/TopBar.tsx`, `packages/ui/src/index.ts`, `apps/web/src/app/board/BoardPage.tsx`, `apps/web/src/app/board/BoardTopBarSection.tsx`, `apps/web/src/hooks/useExportController.ts`, `apps/web/src/store/slices/documentSlice.ts`.
- **Docs update — Squad Bench w FEATURE_SPEC + DESIGN_SYSTEM** (2026-06-13)
  - `docs/FEATURE_SPEC.md` — nowa sekcja §1.9 Squad Bench + ToC update.
  - `docs/DESIGN_SYSTEM.md` — SquadBench w tabeli Navigation & Layout.
  - Pliki: `docs/FEATURE_SPEC.md`, `docs/DESIGN_SYSTEM.md`.

## [0.5.0] - 2026-06-13

### Added
- **Squad Bench — predefined player roster (Pro/Club Premium)** (2026-06-13)
  - Nowe typy `SquadPlayer`, `DEFAULT_SQUAD` w `packages/core/src/types.ts`
  - `createSquadPlayer()`, `generateSquadId()` w `packages/core/src/board.ts`
  - Pola `squad` i `squadVisible` w `BoardDocument` — serializacja/wczytywanie
  - Store: `addSquadPlayer`, `removeSquadPlayer`, `updateSquadPlayer`, `setSquad`, `setSquadVisible`, `toggleSquadVisible` w `documentSlice.ts`
  - `addPlayerFromSquad(team, name, number)` w `elementsSlice.ts` — tworzy zawodnika z label + numer
  - `SquadBench` — komponent pod boiskiem z zawodnikami home/away, przeciąganie na płytę, gear icon → settings, hide/show toggle
  - Settings → Squad — edytor rosteru: dodawanie (name, number, team), lista z usuwaniem, toggle "Show on board", blokada dla Free z CTA upgrade
  - Drag & drop z SquadBench na canvas — drop handler w BoardPage
  - Premium gating — squad widoczny tylko dla Pro/Club Premium
  - **Fix widoczności:** SquadBench zawsze renderowany, 3 stany: empty (CTA do Settings), lista zablokowana dla Free, lista aktywna dla Pro. Domyślnie `squadVisible: true`
  - Zmodyfikowane pliki: `packages/core/src/types.ts`, `packages/core/src/board.ts`, `packages/core/src/serialization.ts`, `apps/web/src/store/slices/documentSlice.ts`, `apps/web/src/store/slices/elementsSlice.ts`, `apps/web/src/app/routes/useBoardPageState.ts`, `apps/web/src/app/board/BoardPage.tsx`, `apps/web/src/app/AppShell.tsx`, `apps/web/src/app/orchestrators/ModalOrchestrator.tsx`, `packages/ui/src/SettingsModal.tsx`, `packages/ui/src/SquadBench.tsx`, `packages/ui/src/index.ts`
  - **Progress bar w SmartBottomBar** — mini pasek postępu nad step counterem, płynna animacja podczas playbacku
- **Testy useAnimationPlayback** — 11 testów dla easing + logiki playbacku (loop, pause, next step)
- **Cone family — 3 warianty** (Disc marker, Cone, Tall cone)
  - `cone.tsx`: flat (dome/marker), standard (classic cone), tall (slalom) — każdy z base plate, reflective stripes
  - `MiniEquipmentGlyph`: unikalne SVG glyphs dla każdego wariantu w TopBar
  - `EQUIPMENT_ITEMS` w TopBar: Disc marker (Alt+K), Cone (K), Tall cone
  - `useKeyboardShortcuts`: Alt+K → flat disc marker (wzór Z/Shift+Z/Alt+Z)
  - `hitBounds.ts`: per-variant bounds (flat: apex y=-14, standard: apex y=-44, tall: apex y=-62)
  - Skrót `ToolShortcut` ukryty gdy pusty (brak shortcut dla tall cone)
- **Export dropdown w TopBar** (2026-06-13)
  - Pojedynczy przycisk Export zastąpiony rozwijanym menu: PNG (⌘E), PNG all steps (⇧⌘E), JPG, PDF⭐ (⇧⌘P), GIF⭐ (⇧⌘G)
  - Export JPG: biała płachta, quality 0.92 (darmowy)
  - PDF i GIF oznaczone gwiazdką Pro, zablokowane dla Guest/Free → PricingModal
  - Nowy kontrakt `onExport(format)` zamiast `onExport()`
  - `exportJPG()` w exportUtils + ExportService + useExportController
- **SmartBottomBar** (2026-06-13)
  - Nowy kontekstualny bottom bar z 3 trybami: empty (quick actions), editing (undo/redo), animation (playback + step chips)
  - Undo/Redo zawsze widoczne w bottom barze
  - Bottom bar nie znika gdy animacja wyłączona
  - Zero zbędnych linków (github, stopka)
- **First Impression UX** (2026-06-13)
  - Animated Formation Preview w EmptyStateOverlay — animowana formacja 4-3-3 w tle
  - Celebration Confetti — subtelny efekt confetti przy pierwszym dodaniu elementu
  - `@keyframes confettiDrop` w index.css
- **Sprint F: Coach Tour onboarding + tutorial restart polish** (2026-06-12)
  - Prosty 5-step tooltip zastąpiony 6-krokowym **Coach Tour** dla first experience: shortcuts, Inspector/PPM, orientacja/vision, sprzęt treningowy, export, Pro/more options.
  - Tutorial ma spotlight na realnych elementach UI, animowaną strzałkę, target label, progress, keycaps, mini-demo dla każdego kroku oraz Back/Next/Skip.
  - `replayTutorial()` z Help Sidebar wymusza ponowne pokazanie tutoriala nawet na domyślnej tablicy z gotową formacją.
  - Usunięto warunek `elements.length === 0`; pierwszy onboarding działa dla nowego gościa na realnym startowym stanie boardu.
  - Dodano stabilne kotwice `data-tour` w TopBar i RightInspector (`shortcuts`, `inspector`, `export`, `premium`).
  - Zweryfikowano: `packages/ui` typecheck, `apps/web` typecheck, `apps/web` vitest (99/99), manual desktop + mobile viewport w przeglądarce.
- **Sprint A: Quick wins UX + podpisy zawodników + Enter→edit** (2026-06-10)
  - **aria-label** na przyciskach Zoom In, Zoom Out, Fit w `ZoomWidget.tsx`
  - **Toasty undo/redo**: "Cofnięto" (Ctrl+Z) i "Przywrócono" (Ctrl+Shift+Z)
  - **Kursory wg narzędzia**: crosshair dla draw tools, text dla text tool
  - **Podpisy zawodników**: domyślnie brak podpisu, `showLabel===true` = podpis pod zawodnikiem w pill z tłem i cieniem. Numer osobno na ciele. Dynamiczna szerokość pilla (długie nazwiska bez ucinania)
  - **Enter→focus label**: Enter na zaznaczonym zawodniku focusuje pole "Player Label" w RightInspector
  - **Enter/Escape w inpucie label**: Enter→blur (zatwierdzenie), Escape→blur
  - **Etykiety UI**: "Player Label" (zamiast "Position Label"), "Show Label Below" (zamiast "Show Label Inside"), `aria-label="Player label"` na inpucie
  - Zmodyfikowane pliki: `packages/ui/src/ZoomWidget.tsx`, `apps/web/src/hooks/useKeyboardShortcuts.ts`, `apps/web/src/app/board/BoardCanvasSection.tsx`, `packages/board/src/PlayerNode.tsx`, `packages/ui/src/RightInspector.tsx`, `apps/web/src/app/routes/useBoardPageState.ts`, `apps/web/src/app/board/BoardPage.tsx`
  - Raporty: `thoughts/2026-06-10/1800_delivery_sprintA-implementation.md`, `thoughts/2026-06-10/1815_delivery_sprintA-player-labels-polish.md`, `thoughts/2026-06-10/1830_delivery_sprintA-enter-edit-label.md`
- **Inspector UX: arrow controls + duplikacja fix + przycisk toggle** (2026-06-10)
  - **Arrow Numbering** w PropsTab: Show number toggle, Number input, Auto-number arrows toggle, Renumber arrows button
  - Kontrolki delegują do `toggleArrowNumber`, `setArrowNumber`, `toggleAutoNumbering`, `renumberAllArrows`
  - **Fix duplikacji**: breakpoint `lg` (1024-1280px) miał osobny floating overlay — teraz wszystkie breakpointy <xl używają FAB + BottomSheet
  - **Przycisk toggle**: floating akcentowy przycisk na xl gdy sidebar zamknięty (+ aria-label)
  - Zmodyfikowane pliki: `packages/ui/src/RightInspector.tsx`, `apps/web/src/app/routes/useBoardPageState.ts`, `apps/web/src/app/board/useBoardPageHandlers.ts`, `apps/web/src/app/board/BoardPage.tsx`
  - Pełna dokumentacja: `thoughts/2026-06-10/1826_delivery_inspector-ux-fix.md`
- **Sprint C: renumberAllArrows — numeracja strzałek bez dziur + undo** (2026-06-10)
  - `renumberAllArrows()` w elementsSlice — przypisuje numery 1..N w kolejności insertion, NIE woła pushHistory
  - `deleteSelected` — usuwa, renumber (jeśli usunięto numerowaną strzałkę), JEDEN pushHistory
  - `toggleAutoNumbering` — naprawiony: dodano pushHistory + warunek `if (wasOff) renumberAllArrows()`
  - Fix błędu #1 z planu: warunek `!current && !newVal` → `if (wasOff)`
  - Fix błędu #3 z planu: podwójny pushHistory — renumberAllArrows nie woła pushHistory
  - 25 testów (14 jednostkowych + 11 integracyjnych na realnym store) — wszystkie ✅
  - Zmodyfikowane pliki: `apps/web/src/store/slices/elementsSlice.ts`, `apps/web/src/store/slices/documentSlice.ts`, `apps/web/src/store/slices/__tests__/arrowRenumber.test.ts`, `apps/web/src/store/slices/__tests__/arrowRenumber.integration.test.ts`
  - Pełna dokumentacja: `thoughts/2026-06-10/1705_delivery_sprint-C-arrow-renumber-undo.md`, `thoughts/2026-06-10/1725_delivery_sprint-C-verification-fix.md`
- **Konfiguracja vitest + test setup** (2026-06-10)
  - `vitest` dodany do devDependencies web app
  - `vite.config.ts`: test config (environment: node, setupFiles)
  - `src/test-setup.ts`: mocki localStorage, logger, supabase
  - Skrypt `pnpm --filter @tmc/web test` działa
  - Zmodyfikowane pliki: `apps/web/vite.config.ts`, `apps/web/src/test-setup.ts`, `apps/web/package.json`
  - Plain `+`/`=` → zoomIn, plain `-` → zoomOut
  - Działają tylko gdy nie zaznaczono sprzętu (sprzęt ma priorytet scale)
  - Respektują `viewportLocked` — gdy zablokowane, skróty nie działają
  - CheatSheet zaktualizowany: Zoom In (+), Zoom Out (-) w zakładce View
- **Auto-scale-down na resize okna** (2026-06-09)
  - ResizeObserver z prostym porównaniem `curZoom > newFitZoom`
  - Przy overflow: setZoom do fitZoom + wycentrowanie pana
  - Działa nawet gdy viewportLocked (boiska nie może uciąć resize)
- **Poprawiona struktura DOM flex (min-w-0, absolute inset-0)** (2026-06-09)
  - `BoardPage.tsx`: canvas wrapper `min-w-0 min-h-0 overflow-hidden` — pozwala flex childowi faktycznie się kurczyć
  - `BoardCanvasSection.tsx`: containerRef `absolute inset-0 overflow-hidden` — odseparowuje Konvę od layoutu
  - `CanvasShell.tsx`: usunięto `aspect-[4/3]`, zastąpiono `w-full h-full`
- **System numeracji strzałek (PR-ARROW-NUMBER)** (2026-06-09)
  - Nowe opcjonalne pola `number` i `showNumber` w `ArrowElement` (`packages/core`)
  - Tryb **Auto-Numbering Mode** (`Shift+N`) — każda nowa strzałka przez drag dostaje kolejny numer
  - **One-shot auto-number** (`Shift+A` / `Shift+R`) — aktywuje narzędzie + flagę, numer nadawany post-draw
  - **Smart Sequencing** — `→` (ArrowRight) na zaznaczonej strzałce przełącza numer z auto-inkrementacją
  - **Discard threshold 20px** — krótkie kliknięcia nie marnują numeru sekwencji
  - Globalny stan `isAutoNumbering` w `documentSlice`, flaga `nextArrowShouldBeNumbered` w `drawingSlice`
  - Menu kontekstowe: przełącznik "Auto-numeracja: ON/OFF", "Dodaj/Edytuj numer" → Smart Sequencing
  - Renderowanie numerka na środku strzałki (okrąg + biały tekst, `ArrowNode.tsx`)
  - Skróty w `CheatSheetOverlay` + pełna dokumentacja w `FEATURE_SPEC.md` (sekcja 1.4.6)
  - Zmodyfikowane pliki: `packages/core/src/types.ts`, `packages/core/src/board.ts`, `packages/board/src/ArrowNode.tsx`, `packages/ui/src/CheatSheetOverlay.tsx`, `apps/web/src/store/slices/drawingSlice.ts`, `apps/web/src/store/slices/elementsSlice.ts`, `apps/web/src/store/slices/documentSlice.ts`, `apps/web/src/hooks/useKeyboardShortcuts.ts`, `apps/web/src/utils/canvasContextMenu.ts`, `apps/web/src/app/board/useBoardPageHandlers.ts`, `apps/web/src/app/board/BoardPage.tsx`, `apps/web/src/app/routes/useBoardPageState.ts`, `docs/FEATURE_SPEC.md`

### Changed
- **Fix outdated komentarz w entitlements.ts** — gating jest już zintegrowany (PR-MON-EXPORT, PROJECT-LIMITS, STEP-LIMITS)
- **SettingsModal → design tokeny** — `bg-surface`, `text-text`, `text-muted`, `bg-accent`, `border-border` zamiast hardcoded kolorów
- **Refaktor `createPlayer`** — options-based, brak numeru dla pojedynczego zawodnika (2026-06-09)
  - `createPlayer` zmienione na `options`-based (`CreatePlayerOptions`) — `number` stał się opcjonalny
  - Domyślnie `number: undefined` → zawodnik tworzony skrótem **P** nie ma numeru
  - `isGoalkeeper: false` domyślnie, z backward-compat w renderze (stare projekty → `number === 1`)
  - Nowa sekcja `playerDefaults` w `BoardDocument` z flagą `autoNumber` (domyślnie `false`)
  - **Formacje** (`applyFormation`) zawsze nadają numery 1-11 z definicji — niezależnie od `autoNumber`
  - Nowe akcje w `documentSlice`: `updatePlayerDefaults()`, `getPlayerDefaults()`
  - Priorytetowa detekcja GK w `PlayerNode.tsx`: `flag !== undefined ? flag : number === 1`
  - Zmodyfikowane pliki: `packages/core/src/board.ts`, `packages/core/src/types.ts`, `packages/core/src/serialization.ts`, `packages/board/src/PlayerNode.tsx`, `apps/web/src/store/slices/elementsSlice.ts`, `apps/web/src/store/slices/documentSlice.ts`, `apps/web/src/store/slices/__tests__/vision.logic.test.ts`, `docs/PLAYER_CREATION_AND_PREFS_AUDIT.md`
- **Aktualizacja domyślnych stylów wizualnych elementów** (2026-06-09)
  - **Text:** fontSize zmienione z 18 → 22, dodany domyślny backgroundColor `#ef4444` (czerwony)
  - **Arrow:** pass → `#1a1a1a` (ciemnoszary), run → `#f97316` (pomarańczowy), shoot → `#ef4444` (bez zmian, poprawiono dokumentację)
  - **Equipment:** ladder → `#eab308` (żółty), hurdle → `#4a4a4a` (ciemnoszary), goal → `#ffffff` (bez zmian)
  - Zmodyfikowane pliki: `packages/core/src/board.ts`, `packages/board/src/ArrowNode.tsx`, `packages/board/src/EquipmentNode.tsx` (komentarz), `docs/FEATURE_SPEC.md`
- **Refaktor Ball: SSOT kolorów piłki** (2026-06-09)
  - Rozszerzono typ `BallElement` o pola `color`, `strokeColor`, `strokeWidth`
  - Fabryka `createBall()` ustawia teraz domyślne wartości wizualne (`#ffffff`, `#1a1a1a`, `2`)
  - `BallNode.tsx` czyta kolory z elementu zamiast hardcoded w JSX — pełna personalizacja przez Inspector
  - Zmodyfikowane pliki: `packages/core/src/types.ts`, `packages/core/src/board.ts`, `packages/board/src/BallNode.tsx`
- **Refaktor Drawing: fabryka `createDrawing()`** (2026-06-09)
  - Utworzono `createDrawing(type, points)` w `packages/core/src/board.ts` — spójna fabryka z `DRAWING_DEFAULTS`
  - Zastąpiono inline'ową konstrukcję w `elementsSlice.ts` wywołaniem fabryki
  - Zmodyfikowane pliki: `packages/core/src/board.ts`, `apps/web/src/store/slices/elementsSlice.ts`
- **Print Friendly (W): full B/W sanitization** (2026-06-09)
  - **ArrowNode.tsx**: dodano `isPrintMode` do propsów. W trybie druku wszystkie strzałki renderują się na czarno (`#000000`), shoot ma 1.5× grubszą linię dla rozróżnienia
  - **TextNode.tsx**: `sanitizeTextColor()` zamienia TERAZ wszystkie kolory na czarny (nie tylko white). `backgroundColor` i shadow są wyłączone w print mode
  - **EquipmentNode.tsx**: `sanitizeForPrint()` zamienia WSZYSTKIE kolory na czarny (nie tylko white/yellow) — czysty B/W output
  - Propagacja `isPrintMode` → `ArrowNode` przez `CanvasElements.tsx` i `ArrowsLayer.tsx`
  - Zmodyfikowane pliki: `packages/board/src/ArrowNode.tsx`, `packages/board/src/TextNode.tsx`, `packages/board/src/EquipmentNode.tsx`, `apps/web/src/app/board/canvas/CanvasElements.tsx`, `apps/web/src/components/Canvas/layers/ArrowsLayer.tsx`

### Changed (Internal)
- **Audyt wydajności `useBoardPageState`** (2026-06-09)
  - **Etap 1 — Reaktywność stanu pochodnego:** `selectedElement`, `canUndo`/`canRedo`, `stepsData` przepisane na reaktywne selektory + `useMemo` zamiast wywoływania getterów w renderze. `playerOrientationSettings` stabilnie zmemoizowane z surowego `document.playerOrientationSettings`.
  - **Etap 2 — Stabilizacja pętli animacji:** `getCurrentStepIndex`/`getStepsCount` owinięte w `useCallback([])` w `useBoardPageEffects.ts`, eliminując restart RAF przy każdym renderze.
  - **Etap 3 — Twardy guard `ANIMATION_ENABLED`:** `useAnimationPlayback` nie startuje pętli ani nie wywołuje `setAnimationProgress`, gdy flaga `VITE_ANIMATION_ENABLED` jest wyłączona.
  - **Etap 4 — Higiena:** `exhaustive-deps` w efekcie post-mount inspector; mechanizm abort w `exportAllSteps`; usunięte 8 martwych handlerów z `useBoardPageState` (duplikatów z `useBoardPageHandlers`); usunięty alias `effectiveZoom`; poprawione rzutowanie typu `InspectorElement` dla arrow.
  - Zmodyfikowane pliki: `useBoardPageState.ts`, `useBoardPageEffects.ts`, `useAnimationPlayback.ts`, `useExportController.ts`, `useBoardPageHandlers.ts`.

### Added
- **ALT+Drag Player Rotation** (2026-02-21)
  - Rotate players by holding ALT and dragging with mouse
  - Works from both player body and vision cone area
  - Default snap: 5° (coarse adjustments), SHIFT+ALT: 1° (fine precision)
  - **Multi-selection support**: When multiple players selected, ALT+drag rotates all by same delta
  - Single history entry per gesture for clean undo/redo
  - Crosshair cursor for visual feedback
  - Works with all player shapes (circle/triangle/square/diamond)
  - Maintains relative orientations between players during group rotation

## [0.2.2] - 2026-02-20

### Fixed
- **Player Vision System** - Vision now correctly defaults to OFF via normalization (`undefined` → `false` opt-in). Global and per-player vision settings work deterministically. Vision is not zoom-gated (always visible when enabled).
- **Shift+V Keyboard Shortcut** - Deterministic all-players toggle: if ANY player has vision OFF → turn all ON, otherwise turn all OFF. Toast shows player count.
- **Player Orientation** - Fixed portrait flip transform bug: players now default to `orientation: 0` (north), preventing NaN issues. Orientation transforms correctly on landscape/portrait rotation.
- **Player Arms Rendering** - Arms now render ABOVE body (not behind), making them visible on all player shapes including circles (previously hidden by circle fill).
- **Player Number Rotation** - Numbers always stay readable with 180° flip when player is upside-down.
- **Arrow Colors** - Pass/Run arrows now white (#ffffff), Shoot arrows red (#ef4444).
- **Shot Arrow Rendering** - Professional arrowhead with proper unit vector geometry, fill-only rendering (no stroke), shafts stop cleanly at base, larger dimensions (18×12px), smooth caps and consistent hitbox.
- **Zone Default Color** - Changed from green (#22c55e) to red (#ef4444).

### Added
- Comprehensive unit tests for vision toggle logic and orientation transforms
- Release documentation: `docs/releases/0.2.2-vision-orientation-arrows.md`

### Added
- **PR-L5-MINI: Offline/Online UX** (2026-02-09)
  - Online/offline detection using window events
  - TopBar save status indicator showing: Offline (red) / Saving... (blue) / Saved (green) / Unsaved (orange)
  - Non-blocking offline banner at top of screen
  - Smart cloud save that skips attempts when offline
  - Rate-limited save failure toasts (max once per 5 seconds)

### Improved
- **H3: ConfirmModal Component** (2026-02-09)
  - Replaced all `window.confirm()` calls with custom modal component
  - Full keyboard navigation: ESC (cancel), ENTER (confirm), Tab (focus trap)
  - Smart focus management: danger actions focus Cancel by default (safer)
  - Double-click protection with loading states
  - Focus returns to previous element after close
  - Mobile-friendly and accessible
  - Concrete copy with specific consequences (no generic "Are you sure?")

## [0.2.1] - 2026-02-04

### Changed
- **Mannequin PTU-style redesign** - Training mannequin redesigned with "Pro Training Unit" aesthetics:
  - Trapezoidal torso with equipment-like feel
  - 4 thin leg rods instead of solid block
  - Elliptical head shape
  - Base plate at ground level (rotation pivot)
  - New variant: `wall_3` (3 mannequins in a row)
- **Mannequin default color** - Changed from blue (#1e40af) to yellow (#fbbf24)
- **Print mode color handling** - Yellow equipment (mannequin/ladder) auto-converts to black for better paper visibility. Custom colors are preserved in both modes.

### Added
- Equipment variant `wall_3` for mannequin (3 mannequins with shared base)

## [0.2.0] - 2026-01-31

### Fixed
- **Zone orientation rotation bug** - Fixed coordinate transformation during pitch orientation toggle. Zones and other elements now maintain correct positions when switching between landscape/portrait modes. The issue was caused by incorrectly subtracting padding twice from inner pitch dimensions.
- **Formation presets in portrait mode** - Formation presets (1-6 shortcuts) now correctly position players when pitch is in portrait orientation. Goals appear at top/bottom instead of incorrectly at left/right.

### Changed
- Updated `getAbsolutePositions()` in formations.ts to accept orientation parameter
- Updated `applyFormation()` in elementsSlice.ts to use current pitch orientation
- Improved coordinate transformation logic in documentSlice.ts

## [0.1.0] - 2026-01-27

### Added
- Initial release of TMC Studio tactical board
- Player, ball, arrow, zone, text, equipment elements
- Multi-step animation system with playback
- Formation presets (4-3-3, 4-4-2, 4-4-2 diamond, 4-2-3-1, 3-5-2, 5-3-2)
- Pitch orientation toggle (landscape/portrait)
- Pitch themes (grass, indoor, chalk, futsal, custom)
- Layer visibility controls
- Keyboard shortcuts for all actions
- Export to PNG, PDF, GIF
- Cloud sync with Supabase
- Free and Pro tiers with Stripe integration
- Dark/light theme support

[Unreleased]: https://github.com/kryrub3120/TMC_Studio/compare/8bbb006...HEAD
[0.20.0]: https://github.com/kryrub3120/TMC_Studio/compare/d782e67...HEAD
[0.19.0]: https://github.com/kryrub3120/TMC_Studio/compare/4d1a22b...d782e67
[0.18.0]: https://github.com/kryrub3120/TMC_Studio/compare/8bbb006...4d1a22b
[0.17.0]: https://github.com/kryrub3120/TMC_Studio/compare/f72bf99...8bbb006
[0.16.0]: https://github.com/kryrub3120/TMC_Studio/compare/0913408...f72bf99
[0.15.0]: https://github.com/kryrub3120/TMC_Studio/compare/541cafe...0913408
[0.14.0]: https://github.com/kryrub3120/TMC_Studio/compare/d63f6b8...541cafe
[1.0.0]: https://github.com/kryrub3120/TMC_Studio/compare/v0.13.1...v1.0.0
[0.13.1]: https://github.com/kryrub3120/TMC_Studio/compare/v0.13.0...v0.13.1
[0.13.0]: https://github.com/kryrub3120/TMC_Studio/compare/v0.11.0...v0.13.0
[0.11.0]: https://github.com/kryrub3120/TMC_Studio/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/kryrub3120/TMC_Studio/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/kryrub3120/TMC_Studio/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/kryrub3120/TMC_Studio/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/kryrub3120/TMC_Studio/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/kryrub3120/TMC_Studio/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/kryrub3120/TMC_Studio/releases/tag/v0.5.0
[0.2.2]: https://github.com/kryrub3120/TMC_Studio/releases/tag/v0.2.2
[0.2.1]: https://github.com/kryrub3120/TMC_Studio/releases/tag/v0.2.1
[0.2.0]: https://github.com/kryrub3120/TMC_Studio/releases/tag/v0.2.0
[0.1.0]: https://github.com/kryrub3120/TMC_Studio/releases/tag/v0.1.0
