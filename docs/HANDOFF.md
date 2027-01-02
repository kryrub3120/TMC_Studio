# Przekazanie pracy — zacznij tutaj

Dla każdego, kto przejmuje pracę: Claude (konto A lub B), Codex, inny agent.
To **jedyne miejsce z bieżącym stanem**. Czytaj w całości.
Konto A = projekt „PROJEKT INTEGRACJA”; konto B = drugie konto Claude Krystiana. Jedno konto nie widzi pamięci,
plików ani linków drugiego: wszystko, co ma przejść dalej, musi być w tym repo.
Historia 25–28.12 i powody decyzji: [`docs/projekt/HISTORIA.md`](projekt/HISTORIA.md).

## 1. Start (przed jakąkolwiek zmianą)

1. `git fetch origin`, potem otwarte PR-y
   (`gh api 'repos/kryrub3120/tmc_studio/pulls?state=open&per_page=50'`). W opisie każdego czytaj „Stan i następny krok”.
2. Ten plik **z `origin/main`**. Jeśli otwarty jest PR zmieniający `docs/HANDOFF.md`, jego wersja jest nowsza.
3. `AGENTS.md`, `CLAUDE.md`, `docs/EDITOR_RULES.md`, `docs/agents/LESSONS.md`.
   Wygląd i stan każdego ekranu: [`docs/projekt/README.md`](projekt/README.md). Nowa makieta trafia tam, nie na osobną stronę.
4. Odpisz Krystianowi po polsku, krótko: co do scalenia, co w toku, co robisz dalej, czego potrzebujesz.

## 2. Zasady pracy na zmianę

- **Chirurgiczne zmiany** (Krystian, 26.12): zasady w [`AGENTS.md` §3a](../AGENTS.md). Obowiązują każdego agenta.

- **Hasło „przejmij koordynację”** (albo „przejmuj koordynację”): jesteś koordynatorem. Wpisz się w §3.
  Bez tego hasła robisz tylko zadanie, które dostałeś.
- **Temat zajęty** to taki, który ma otwarty PR albo świeżą gałąź. Nie zaczynaj go drugi raz. Przejmujesz tylko,
  gdy Krystian przełączył się na Ciebie; jeśli ostatni commit ma mniej niż 2 godziny, najpierw go zapytaj.
- **Przejęcie cudzej gałęzi:** pracuj dalej na niej. Jeśli możesz pisać tylko na własną, zacznij od `git merge` tamtej,
  otwórz nowy PR i napisz w nim, który zastępuje. Stary zamknij.
- **Zajmij temat od razu:** gałąź i **szkic PR** po pierwszym commicie, w opisie „Stan i następny krok”.
- **Wypychaj często**, także niedokończone (po każdym kroku, najrzadziej co pół godziny). Limit może skończyć się
  w każdej chwili, a to, co nie jest na GitHubie, dla następnego nie istnieje. Gdy nie możesz wypchnąć
  (np. sandbox Codexa), powiedz to Krystianowi.
- **Po każdym kroku** dopisz w opisie swojego PR: co zrobione, co zostało, czego nie sprawdzono.
- **Makiety i pliki** potrzebne do wykonania wrzucaj od razu do PR-u, do `docs/handoff/makiety/<temat>/`
  (źródła albo PDF). Krystian nie przekleja ich między kontami. Link `claude.ai/artifact/…` działa tylko na koncie,
  które go utworzyło.
- **Repo jest publiczne:** żadnych haseł, kluczy, prywatnych adresów, danych użytkowników ani treści Premium.
  Także w opisach PR i komentarzach.

### Kto zmienia ten plik (żeby nie było konfliktów)

Tylko **koordynator**, w osobnym małym PR `docs(handoff): …` (nigdy razem z kodem), najwyżej jeden otwarty naraz.
Przed edycją `git merge origin/main`. PR-y z funkcjami tego pliku nie dotykają: ich stan żyje w opisie PR.
Aktualizuj po scaleniu, po nowej decyzji Krystiana i przed końcem sesji. Nieaktualne usuwaj, nie dopisuj historii
(historia jest w `CHANGELOG.md` i w gicie).

## 3. Kto koordynuje

**Od 28.12.2026, 16:37, całość koordynuje sesja Claude Code „Koordynator TMC 2” na Macu Krystiana (konto B).**
Zastąpiła projekt „INTEGRATOR TMC 2”. Kto przejmuje („przejmij koordynację”), wpisuje się
tutaj.

**Od 31.12.2026, 00:30, na prośbę Krystiana kodowanie idzie też z projektu „INTEGRATOR TMC 2”.** Temat zajmuj szkicem
PR (§2). Kolejność Krystiana (31.12): najpierw cały kod, potem testy, potem strona główna i filmy. Testów nie proponuj,
dopóki jest coś do kodowania.

### Praca z OpenCode (od 28.12)

Koordynator projektuje, zleca i odbiera; OpenCode koduje i testuje. Zasady i format zleceń leżą na Macu Krystiana,
w katalogu nad repo: `PROTOKOL_PETLI.md`, `PROTOKOL_TESTOW.md`, wyniki w `wyniki-implementacji/`
i `wyniki-testu-tmcstudio/REJESTR.md`.

- Zlecenie to blok w czacie koordynatora: „Zlecenie testowe” z linią `KONTO:` albo „Zlecenie implementacyjne” z linią
  `ID: IMP-…`, na końcu „Koniec zlecenia”. Skrypt co minutę przekazuje je do OpenCode. Zwykły tekst nic nie uruchamia.
- Jedno zadanie naraz i jedno konto Claude naraz.
- OpenCode robi najwyżej lokalny commit. Koordynator czyta cały diff i powtarza testy; wypchnięcie, PR i scalenie
  po „tak” Krystiana.

### Tester (OpenCode)

Testy robi OpenCode. Zlecenie z czatu koordynatora rusza samo, więc wstawiaj tylko gotowe i bezpieczne zadania. Jak pisać mu zadania, co robić z wynikami i gotowe teksty
zadań bez wyniku: [`docs/agents/TESTER.md`](agents/TESTER.md). **Testy dziel na konta: najpierw wszystko na Pro,
potem Free, potem Team; bez logowania osobno. Nigdy dwa konta równolegle:
jedna grupa naraz, następna po wyniku; test dwóch kont naraz tylko na końcu, po uzgodnieniu** (Krystian, 28.12). Przeczytaj, zanim zlecisz albo przyjmiesz test.

### Zaraz po przejęciu: „Stan projektu”

**Po każdym scaleniu i po każdym wyniku testu zaktualizuj stronę „Stan projektu” i ZAWSZE pokaż Krystianowi link
z krótkim podsumowaniem** (jego prośba, 28.12). Źródło i kroki:
[`docs/projekt/stan-projektu`](projekt/stan-projektu/JAK-AKTUALIZOWAC.md). Link z innego konta nie zadziała:
opublikuj stronę z repo pod własnym linkiem, wpisz go tam i dalej używaj tego jednego.

## 4. Stan po 31.12.2026, 14:15

- **Okna w jednym stylu (#500, „tak” Krystiana 31.12) są na stronie.** Wspólne `Dialog` i `Question` w `packages/ui`: nowe okno
  buduj z nich, a pytanie ma rolę `alertdialog`. Wzór, rozmiary i makiety: `docs/projekt/opisy/okna.md`.
  **Do testu:** prawdziwy iPhone i iPad.
- **Animacja na start i wprowadzenie: po starcie sprzedaży** (Krystian, 31.12). Nie kodować teraz.
- **Wydanie 0.26.0 (#501) jest na stronie (31.12).** Runda 9 OpenCode na Macu: bez logowania C1–C8 ok, Free B0–B7 ok,
  Pro 8 z 10 ok. Dwa błędy z Pro (Esc przy pytaniu zamykał pasek biblioteki; zielone miniatury i PDF sesji przy hali) poprawił **#504** (na stronie od 31.12, main `f09d7b4`).
  **Reguła:** ćwiczenie pokazuje własny rysunek, a grafikę źródłową tylko, gdy samo jest puste (`hasDrawing` w `packages/core`).
  Runda 10 (powtórka po #504): Pro 7/7 i Free 4/4 ok. Runda 11 (Team, dwa konta): 9 z 10 ok, w tym K3–K5 i okno konfliktu.
  **#505** (na stronie od 31.12, main `fd02a76`): obrazek w bibliotece pokazuje ostatnią zmianę, a „Opuść klub” i „Usuń” przy trenerze najpierw pytają.
  Do obserwacji: raz wpis w planie nie dotarł do drugiej osoby w 4,5 s (po odświeżeniu był, powtórka ok); przyczyna niżej, przy rundzie 14.
  Runda 12 Pro (obrazki po #505): 4/4 ok. Runda 14 (Team, dwa konta): pytania w klubie i usuwanie trenera ok, wspólny plan źle:
  w 2 z 5 rund wpis nie dotarł na żywo do drugiej osoby (po odświeżeniu był, nic nie zginęło).
  **Przyczyna:** Supabase przyjmuje 5 sygnałów obecności (`track`/`untrack`) na osobę w 30 s, potem zamyka kanał, a biblioteka
  po `CLOSED` sama nie wraca. **#507** (na stronie od 1.01, main `de4f9c8`) trzyma się limitu, otwiera zamknięty kanał i dociąga zmiany;
  „Usuń klub” pyta wspólnym oknem. Nowy kanał na żywo buduj przez `openLive` z `apps/web/src/lib/liveChannel.ts`.
  Runda 15 (Team, dwa konta, 1.01): wspólny plan ok, 28 z 28 wpisów dotarło w 0,9–1,5 s, kanał ani razu nie został zamknięty,
  po 20 s bez sieci zmiany doszły same. Jeden błąd: po szybkim przejściu przez wiele pól nie było widać „kto tu pisze”;
  poprawił to **#509** (na stronie od 2.01, main `9ffab42`), do sprawdzenia przy następnym teście Team. „Usuń klub” jest widoczne dopiero, gdy właściciel jest w klubie sam (tak ma być).
  **Kolejność logowania:** kod z telefonu w TMC Admin kończy sesję tego samego konta w Studio (tak działa Supabase, widać w logach 31.12),
  więc najpierw panel, potem Studio. Klientów to nie dotyczy.
  Następny krok: lista Krystiana na iPhone'a i iPada, na końcu próbny zakup ze zwrotem.
- **Na stronie (main `bdce26d`):** #486 (numer i nazwisko na górze właściwości zawodnika), #487 (osobny czas każdego
  kroku animacji), #488 (nawierzchnia boiska w miniaturach sesji i PDF). Nie sprawdzone na prawdziwym iPhonie i iPadzie.
- **29–30.12:** #464–#485 weszły (opisy w `CHANGELOG.md`, „Unreleased”, i w PR-ach): kopie tablic, „Pobierz moje dane”,
  logowanie Google, klub i drużyna, poprawki z rund testów, angielskie i hiszpańskie ćwiczenia w Adminie.
- **Cena Pro na stronie głównej (#498) i droga do zakupu (#499), 31.12:** przy Pro pierwsza cena miesięczna; „Zapisz film”
  otwiera zapis z wybranym formatem; nietknięte demo nie zajmuje miejsca gościa, a okno limitu ma „zachowaj obie” i „zastąp”;
  zakup Pro i Team w jednym oknie; cennik i strona główna z nowymi tekstami; limit 10 kroków. **Do testu:** prawdziwe logowanie
  Google i link z maila z wybranym planem aż do strony Stripe (lokalnie tylko na atrapie), prawdziwy iPhone i iPad.
  Następny krok: test Krystiana na żywej stronie.
- **Nowa strona główna (#494, wersja B z #491, Krystian „scal” 31.12):** boisko do przeciągania, „Otwórz całą tablicę”
  przenosi akcję do edytora (`/import/demo/x-y`), plany, autor, pytania. **Do testu na telefonie i iPadzie:**
  przeciągnięcie zawodnika palcem i przewijanie strony, 2,5D, otwarcie akcji w edytorze, `/pl/` i `/es/`.
  Wersja E pod reklamy później.
- **Film 1-4-2-4 na stronie głównej (#495, wybór Krystiana 31.12):** ta sama akcja w czterech fazach (przyciągnij krótko,
  dziesiątka między linie, siódemka za plecy, dziewiątka w pole karne) gra na górze strony i czeka na ściągnięcie dziesiątki w dół; niżej duży film 2,5D i film z iPada
  w tym samym ciemnym wyglądzie. Filmy nagrywa `scripts/landing/media.mjs`, akcje taktyczne są w `tactics.mjs`
  (film strony to `attract`, pozostałe tylko po polsku). **Do testu:** przeciągnięcie dziesiątki palcem na iPhonie i iPadzie, 2,5D,
  „Otwórz całą tablicę”, płynność filmu. Scalone 31.12, na tmcstudio.app.
- **Pięć filmów z konceptami do promocji (31.12):** `scripts/landing/concepts.mjs`, po polsku, angielsku i hiszpańsku, nie na stronie:
  prowadzenie, które przyciąga (`carry`), trzeci zawodnik (`third`), zwiąż i podaj (`fix`), fałszywa dziewiątka (`nine`),
  odbiór w pięć sekund (`regain`). Nagranie: `node scripts/landing/media.mjs show pl carry,third`. W filmie głównym
  podpis fazy zostaje teraz na ekranie do końca ujęcia. **Czeka na:** opinię Krystiana
  o filmach i plan publikacji. Tekstów EN i ES nie czytał native speaker.
- **Statystyki Google:** działają; w `stats_runs` wszystkie źródła `ok` (31.12, 4:01). defensopedia.com nie ma jeszcze danych w Google.
- **W toku (#492):** na telefonie na stronie linku sesji (`/s/…`) podpis ćwiczenia nachodził na znak TMC Studio i był
  ucięty u dołu; po scaleniu do sprawdzenia na telefonie.

- **Na stronie od 27.12 po wydaniu 0.25.0:** #434 (poprawki po 0.25.0), #438 (dane poprzedniego konta po
  wylogowaniu), #437 (regulamin przy zakładaniu konta i mail powitalny), #439 (gładzik na Macu, język w górnym
  pasku), #440 (język po wejściu ze strony głównej na tablicę), #436 (iPhone: pola nie przybliżają strony, konto
  Pro nie dostaje oferty Pro po logowaniu, jeden klik Google; serwer odmawia drugiej subskrypcji tego samego
  planu), #441 (przeglądanie sesji: plan obok boiska, „Usuń z sesji” z „Cofnij”; części 1 i 2 z
  `docs/projekt/opisy/sesja.md`; czeka na test), #447 (publiczny link do całej sesji `/s/:id`; czeka na test; prawnik nie potwierdził publicznych
  linków), #446 (przejście z Pro na Team lub Pass i z Premium na Pass zmienia istniejącą subskrypcję, bez drugiej;
  nie sprawdzone na prawdziwym Stripe), #445 (osobny zakup Defensopedii gotowy, wyłączony przełącznikiem
  `DEFENCE_SALE_OPEN`; włączenie: `docs/CONTENT_SITES.md`), #454 (ostrzeżenie przed zakupem Team przy Passie;
  po hiszpańsku Pro 9 € / 90 €, Team 29 € / 290 €; CI i smoke zielone, nie sprawdzone na prawdziwym Stripe).
  #458 (pełny skład: „+ Zawodnik” i „Wklej listę” pokazują dymek z limitem Free 11 albo Pro i Team 35;
  smoke zielony, na produkcji nie sprawdzone ręcznie),
  #461 („Wstecz” po logowaniu Google nie prowadzi na strony Google; scalony i na żywo, czeka na test na prawdziwym
  iPhonie). Ostatnia migracja: `20261231190000`.
- **Sprawdzone na Macu (OpenCode, nie Krystian):** M2–M6, M8, S1–S4, S6, S8–S10. Zostają: S5, S11 oraz
  iPhone i iPad.
- **Sprawdzone na koncie Pro (OpenCode, 28.12):** M5 z logo klubu, M7, M9 (link i film), M10 (granice boiska),
  P2 (animacja i film 2,5D na Macu), S7 (rysunek i animacja w linku sesji). Grupa Pro zamknięta.
- **Sprawdzone na koncie Free (OpenCode, 28.12):** KO1–KO3 (kosz po #453), D1, D3, L4. D2 było źle, po #458 ok (Free, Chrome w szerokości telefonu;
  prawdziwy telefon i iPad niesprawdzone). L2 niesprawdzone:
  dla Krystiana na iPhonie. Grupa Free zamknięta.
- **Sprawdzone na koncie Free, druga runda (OpenCode, 28.12):** G4 na Macu, napisy, cofanie, kliknięcia, PNG i JPG,
  link i lista linków, sesja z kalendarzem, karta ćwiczenia z PDF, zmiana języka. PDF tablicy (jest w Pro) czeka na test
  na koncie Pro.
- **Kopia tablicy w bibliotece:** poprawka #464 na stronie; powtórka testu na Free niepotwierdzona.
- **Newsletter:** kod i panel gotowe (#360); 29.12 panel pokazywał wysyłkę jako gotową. Nic nie wysłano.
- **Przegląd pięciu stron (zadanie 5, 28.12):** 7 błędów poprawionych w jednym PR (kwota przy „5 ×” w cenniku,
  łamane wyrazy w strefach Throwinpedii, tabeli Passa i dolnym menu bibliotek na telefonie, literówka w blogu);
  sprawdzone na stronie w szerokości telefonu, zostaje prawdziwy telefon. USD obok EUR po hiszpańsku załatwił #454.
- **Zostało po #454:** próbny zakup ze zwrotem razem z Krystianem (Z1–Z3 niżej). Nowa cena Team miesięcznie jest w Stripe
  pod tym samym produktem co roczna (OpenCode, 28.12). Pass + Team to celowo dwie subskrypcje (decyzja
  Krystiana: zostają obie, z ostrzeżeniem przed zakupem).
- **Drobne braki przed testami (na Macu OpenCode ok, 28.12):** boiska nie da się oddalić poniżej widoku całego
  boiska (wyjątek: Focus na telefonie, gdzie przyciski leżą na boisku); eksport danych konta zawiera wersję
  i godzinę akceptacji regulaminu.
- **Wyniki OpenCode:** rejestr na Macu Krystiana (`wyniki-testu-tmcstudio/REJESTR.md`), bywa nowszy niż listy tutaj
  i w `docs/agents/TESTER.md`.
- **Testy Krystiana przy ok. 90%** (jego decyzja, 28.12): najpierw wdrażamy jak najwięcej, potem JEDNA lista,
  najpierw Mac, potem iPhone (niżej; dopisuj punkty po każdym scaleniu).
- **Otwarte poza tym:** Dependabot (#117, #312, #313; po starcie). #121–#124 nie scalać.

### Lista testów po wejściu iPhone'a i sesji (dać Krystianowi jako jedną)

Przy liście napisz też, czego jeszcze nie klikać. Wysyłając, pogrupuj punkty po koncie: Pro, Free, Team, bez
logowania (Krystian, 28.12).

Sesja (#441 i #447, Mac, iPad i telefon; na prawdziwym sprzęcie nie sprawdzono):
- S1. ✓ Mac (OpenCode). Otwórz sesję i klikaj kolejne ćwiczenia: boisko się zmienia, plan zostaje.
- S2. ✓ Mac (OpenCode). Zmień coś na boisku, przełącz i wróć: zmiana zostaje.
- S3. ✓ Mac (OpenCode). „Usuń z sesji”, potem „Cofnij” (10 s).
- S4. ✓ Mac (OpenCode). Kliknij zawodnika przy otwartym planie: są jego ustawienia, `Delete` usuwa zawodnika, nie ćwiczenie.
- S5. Telefon: lista, ćwiczenie, „Edytuj rysunek”, „← Sesja”.
- S6. ✓ Mac (OpenCode). Ćwiczenie z biblioteki: „Udostępnij” daje link do jego strony.
- S7. ✓ Mac (OpenCode, konto Pro). Sesja → „Link” → utwórz i otwórz w oknie prywatnym: ćwiczenia, minuty i rysunki, bez nazwisk, godziny i miejsca.
- S8. ✓ Mac (OpenCode). Włącz godzinę z miejscem i „Zaktualizuj link”, potem wyłącz: znikają od razu.
- S9. ✓ Mac (OpenCode). W linku ćwiczenie z Rondopedii ma przycisk do strony zamiast rysunku.
- S10. ✓ Mac (OpenCode). „Wyłącz”: strona z linku przestaje działać.
- S11. Link wysłany na WhatsAppie pokazuje obrazek i nazwę (sesja z samym ćwiczeniem z biblioteki nie ma obrazka).

Płatności (#446 i #454, razem z Krystianem, prawdziwe pieniądze):
- Z1. Przejście z Pro na Team: strona Stripe pokazuje dopłatę, zostaje jedna subskrypcja, plan Team; potem zwrot.
- Z2. Konto z Passem, „Przejdź na Team”: najpierw ostrzeżenie z sumą; po zakupie zostają obie; potem zwrot.
- Z3. Aplikacja po hiszpańsku: ceny w euro na kartach i ta sama waluta na stronie Stripe (przy istniejącej
  subskrypcji w innej walucie zostaje dotychczasowa).

Mac:
1. Szczypanie jedną ręką na gładziku wystarcza, nie jest za czułe i nie klatkuje (#439).
2. Po zalogowaniu język jest w górnym pasku i zostaje po odświeżeniu (#439).
3. Zapisany polski, angielska strona główna, „Otwórz tablicę”: tablica jest po polsku (#440).
4. Po wylogowaniu drugie konto w tym samym Chrome nie widzi składu ani sztabu pierwszego; po ponownym
   zalogowaniu na pierwsze skład wraca (#438).
5. Nowe konto przez Google, adresem, którego tu nie było: przychodzi jeden mail „Witamy” z regulaminem
   w załączniku; po ponownym logowaniu drugi nie przychodzi (#437).
6. W oknie logowania (też po „Nie pamiętam hasła”) jest zdanie o regulaminie, 16 latach i prywatności, oba linki
   otwierają się po polsku (#437).

iPhone (#436): testy I1–I6 z [opisu #436](https://github.com/kryrub3120/TMC_Studio/pull/436):
- I1. Zmień nazwę tablicy i zamknij klawiaturę: nic się nie przybliża ani nie ucina.
- I2. Wyloguj się (wylogowuje wszystkie urządzenia), zrób animację, „Zapisz film 2,5D”, jeden raz Google: konto
  Pro nie dostaje propozycji Pro, film się zapisuje.
- I3. ☰ → „Konto i ustawienia”: widać, kto jest zalogowany.
- I4. Obróć telefon w poziom i z powrotem: nic nie jest ucięte.
- I5. Logowanie przez Google w zwykłym Chrome loguje. Zmiana z #461 (cofanie historii za strony Google) jest wycofana: w Chrome
  z pamięcią cofania gubiła kod logowania. Testy przeglądarkowe miały tę pamięć wyłączoną.
- I6. Film → „Zapisz do galerii”.
- L2. Wyloguj się, kliknij „Google” i wróć „wstecz” bez logowania: okno wraca z komunikatem.

Nowe od 31.12 (Mac, potem iPhone i iPad):
- N486. Kliknij zawodnika: numer i nazwisko są na samej górze panelu.
- N487. „Czas kroku” → „Krok N”: inny czas jednego kroku; widać go w odtwarzaniu, 2,5D, filmie, GIF-ie i linku.
- N488. Boisko halowe, tablica albo futsal: miniatura w sesji i PDF mają tę samą nawierzchnię co tablica.

### Czego Krystian jeszcze nie sprawdził (tmcstudio.app)

Odpowiada po numerach („M3 ok”, „T2 źle” ze zrzutem). Z rundy 27.12 potwierdzone: logowanie i maile dla konta
na e-mail, przybliżanie i przesuwanie zawodników na iPhonie. Reszta listy czeka.

Mac, jedno konto:
- M1. Zwykłe logowanie, widać plan i projekty.
- M2. ✓ Mac (OpenCode). Ustawienia → Skład i stroje → „Twoja drużyna”: dawny skład jest, nazwa zostaje po odświeżeniu.
- M3. ✓ Mac (OpenCode). Zmiana w projekcie i sesji zostaje po odświeżeniu.
- M4. ✓ Mac (OpenCode). PDF sesji: cztery układy, wszystkie wpisane pola.
- M5. ✓ Mac (OpenCode), z logo klubu na koncie Pro. PDF czarno-biały (drużyny się różnią) i logo klubu.
- M6. ✓ Mac (OpenCode). Zapis obrazka PNG.
- M7. ✓ Pro i Free (OpenCode). Biblioteka: usuń, „Cofnij”, usuń i przywróć z kosza.
- M8. ✓ Mac (OpenCode). „+ Ta grafika” na karcie sesji i „Wyczyść krok” pod trzema kropkami.

Mac, dwa konta (drugie w oknie prywatnym):
- K1. TMC Admin → Kluby → Nowy klub: opiekun, dostęp, rodzaj Team.
- K2. Studio: inicjały → Klub, zaproszenie drugiego adresu i przyjęcie linku.
- K3. Ta sama sesja na obu kontach, różne pola: oba wpisy zostają.
- K4. Ta sama grafika: jeden rysuje, drugi widzi na żywo i może „Przejąć rysowanie”.
- K5. Biblioteka → „Daj Teamowi”.
- K6. W Adminie rodzaj Klub, potem Ustawienia → Klub → „Wklej listę drużyn”.
- K7. Drugie konto w jednej drużynie widzi tylko ją, przy trenerach nazwiska.
- K8. Przy więcej niż dwóch składach „Usuń skład”.

iPhone, iPad, konto darmowe:
- T1. Palcem łapie się zawodnika, grupa przesuwa się razem. T2. Przybliżanie, obrót i kłódka.
  T3. Dolny pasek, menu, 2,5D. T4. Film → „Zapisz do galerii”. T5. Ta sama sesja na iPhonie i Macu.
  T6. Ten sam rysunek zmieniony na obu: druga wersja jako kopia.
- P1. Paski w pionie i poziomie, także w Focusie. P2. Obrót, 2,5D, zapis filmu.
  P3. „Dodaj na tablicę” na dole lewego paska i nowe ikonki.
- D1. ✓ Free (OpenCode). Konto darmowe przyjmuje 11 zawodników.
- D2. OpenCode ok po #458 (Chrome w szerokości telefonu); zostaje prawdziwy telefon i iPad. Konto Free. Przy 11 zawodnikach „+ Zawodnik” oraz „Wklej listę” przy
  „Rywale” pokazują dymek z limitem 11. Dymek Pro i Team przy 35 sprawdzony tylko lokalnie.

Logowanie i gładzik:
- L1. Google na komputerze i telefonie: jeden klik i powrót na tablicę. L2. Anuluj u Google: okno wraca
  z komunikatem. L3. „Załóż konto” nowym adresem, mail i link. L4. Złe hasło. L5. „Nie pamiętam hasła”: oba maile.
- G1. Dwa palce przybliżają płynnie. G2. Po oddaleniu boisko na środku. G3. Po przybliżeniu da się dojechać
  do każdej krawędzi. G4. Boiska nie da się oddalić poniżej całego boiska (kółko, gładzik, palce, `Ctrl -`,
  „−”); w Focusie na telefonie się da, a po wyjściu z Focusa wraca całe boisko.

Poza listą też niesprawdzone: dział Social Media i reszta nowego TMC Admin na prawdziwych usługach,
nowe podpisy w `docs/projekt` (zrzuty po potwierdzeniu), prawdziwy Safari.

## 5. Decyzje Krystiana

- **Zmiany chirurgiczne** i kolejność: odtworzyć błąd, opisać przyczynę, zaproponować (makieta, gdy zmienia się
  wygląd lub działanie), kod po zgodzie. Jak najmniej PR-ów, testy lokalnie przed wypchnięciem, dokumentacja
  w tym samym PR.
- **Scalanie (28.12):** drobne poprawki błędów Claude scala sam po zielonych testach. Nowy wygląd, pieniądze
  i zmiany w bazie wymagają zgody Krystiana (scalenie PR z migracją samo ją wgrywa). Praca nad obszarami równolegle,
  scalanie po kolei, od razu gdy gotowe. Po każdym scaleniu „Scalono, zweryfikuj to” z krótką listą.
- **Nie pytaj o rzeczy oczywiste** (złości go to): zdecyduj i napisz, co wybrałeś.
- Makiety i projektowanie na Opusie, kod na Sonnecie, osobne wątki. Po polsku, prosto i krótko.
- **Plany:** Darmowy: skład do 11 zawodników. Pro i Team: 1 drużyna, 2 składy. Team: do 5 trenerów.
  Klub: wiele drużyn, składy bez limitu, sztab do 5 na drużynę, bez ceny (zapytanie), PL/EN/ES.
  Sprzedaż Pro ciągnie grafika i animacje 2,5D; bez darmowej próby 2,5D. PDF ćwiczenia i sesji bez Pro.
- **Nazwy:** Grafika / Ćwiczenie / Sesja treningowa (Graphic / Drill / Session; Gráfico / Ejercicio / Sesión).
  „Konspekt” zostaje na stronie publicznej, w SEO, tekstach prawnych i historii wydań.
- **Logowanie:** Google jednym kliknięciem, bez kodu z maila. Apple przygotowane i ukryte
  (`APPLE_SIGN_IN_ENABLED`), włączenie ok. 10.01.2027 przy aplikacji na iPada.
- **Gładzik:** dwa palce przybliżają i oddalają (nie przesuwają).
- **TMC Admin:** najpierw proste zarządzanie przez Krystiana; agenci i kampanie później. Oferty na razie zostają.
- **Zakupy z UK:** wstrzymane do rejestracji VAT.
- **Limit kroków (31.12):** 10 bez konta i 10 we Free, pilnowany przy każdym dodaniu i powielaniu kroku.
- Boisko jest najważniejsze. Każdą zmianę sprawdzaj na komputerze, iPadzie, telefonie i w druku.

## 6. Czeka na Krystiana

- Testy z §4.
- Polityka prywatności (u prawnika) nie wspomina o zapisie akceptacji. Brakuje w §2 przy „Konto” zdania:
  „Przy zakładaniu konta zapisujemy wersję zaakceptowanego Regulaminu i czas akceptacji.” (także EN i ES).
- Kopie składu na kontach właściciela po błędzie sprzed #438: usunięcie to zapis do bazy, osobne „tak”.
- Czy prawnik potwierdził cały regulamin, czy tylko zgody przy koncie.
- Adresy w stopce (X, LinkedIn `tmcstudio`) i osobisty LinkedIn: potwierdzić, które są jego.
- Rysunki prawdziwych ćwiczeń (w bazie tylko przykłady; import robi koordynator).
- Prawnik (teksty z #376, publiczne linki; przed pierwszym Klubem umowa powierzenia danych dzieci).
- Supabase Pro (przed pierwszym Klubem), zakup LIVE ze zwrotem, sprawy księgowe (poza repo).
- TMC Admin: drugie urządzenie z kodem, później klucz Buffera.
- Testy na fizycznym iPadzie (#250, `docs/agents/IPAD_TESTY_25-12.md`).
- Start sprzedaży: `TASKS.md`, „Blokuje start sprzedaży”. Lista „tylko Krystian”: `docs/agents/COORDINATOR.md` §7.

## 7. Znane braki i pułapki

- **Klucze panelu** (Google, Stripe do zmian, Buffer) tylko w Supabase Vault (`panel_google_service_account_key`,
  `panel_stripe_admin_write_key`, `panel_buffer_api_key`), wkleja je Krystian. Jako zmienne Netlify przekraczają
  limit 4 KB funkcji i wywracają wdrożenie. Nowa migracja: numer po `20261231190000`.
- **Oddalanie boiska:** najmniejszy zoom to 1 (dopasowanie do okna); 0.25 tylko w Focusie na dotyku bez paska pod
  boiskiem (`minZoom` w `useUIStore`). Zawodnika wyciągniętego poza planszę (na margines szerokiego ekranu) na
  węższym ekranie widać dopiero po przybliżeniu i przesunięciu.
- **TMC Admin:** statystyki Google działają (§4); kody, zwroty i Buffer nie
  sprawdzone na prawdziwych usługach.
- **Team i Klub:** lista projektów przy pierwszym wczytaniu pobiera wszystkie tablice (odłożone).
- **Testy w chmurze:** bez locale UTF-8 Chromium nazywał pobrany PDF z polskimi literami „download”; config E2E
  ustawia teraz `LANG=C.UTF-8`, gdy brak. Wersja przeglądarki w chmurze bywa starsza niż w repo: `executablePath`
  w tymczasowym configu (nie commitować).
- **Production smoke** uruchamia się po każdym wypchnięciu na `main`: czeka, aż `tmcstudio.app/version.json`
  pokaże ten commit (najwyżej 20 minut), i dopiero testuje. Netlify nie wysyła GitHubowi statusów wdrożeń. Wcześniej
  automat ruszał tylko po workflow migracji, zanim nowa strona była opublikowana. Strony treści mają osobne wdrożenia,
  na które smoke nie czeka.
- **Eksport PNG w smoke po #427 i #428:** „Zapisz” kliknięte, zanim animacja była gotowa (fonty), nie robiło nic.
  Odtworzone lokalnie i naprawione: przycisk czeka. Z tamtych przebiegów nie ma zrzutów, więc to najbardziej
  prawdopodobna, nie potwierdzona przyczyna.
- **`pnpm e2e:site-auth`** (poza CI, wymaga lokalnego Supabase): 3 testy były nieaktualne (przycisk płatnego planu,
  `locale` przy usuwaniu konta). Poprawione, 8 zielonych i 1 celowo pominięty.
- **Zgody przy koncie (#437):** wersja i godzina akceptacji są w `app_metadata` użytkownika (bez migracji; godzina =
  utworzenie konta). Mail „Witamy” tylko dla kont od 28.12.2026 i do 14 dni. Prawdziwej wysyłki nie sprawdzono.
  Eksport danych konta pokazuje go jako `terms_consent` (starsze konta: `null`); zdanie do polityki: §6.
- Google loguje bez wyboru konta, gdy w przeglądarce jest jedno.
- **Testy w chmurze:** CI na PR trwa ~4–5 min (28.12.2026, PR #448 i #449): E2E aplikacji w 5 shardach po 2 workery
  (2,5–3,9 min), `e2e-sites` i `e2e-sites-a11y` równolegle, `build` i `test` równolegle z lintem, cache przeglądarki
  Playwright (instalacja bez `--with-deps`). PR zmieniający tylko dokumenty (`docs/`, `tasks/`, `*.md` itd.) pomija
  ciężkie joby i kończy się w ~20 s („Docs-only change: E2E skipped”); push na `main` zawsze odpala pełne CI.
  Szczegóły i koszty po zmianie repo na prywatne: `docs/agents/CI.md`. `touch-ink` „rotation” bywa czerwony także
  na `main`. Silnik Safari: `webkit2gtk-driver` + `xvfb`, albo WebKit Playwright z obrazu
  `mcr.microsoft.com/playwright` (bez dotyku w WebKitGTK).
- **Panel Social Media** wysyła przez Buffera tylko Instagram, Facebook i X; TikTok ręcznie w Bufferze. Zapis źródła
  konta wyłączony do potwierdzenia z prawnikiem (`docs/projekt/opisy/social-media.md`).
- Język interfejsu jest pamiętany w przeglądarce, nie na koncie.

## 8. Uwagi z testów

Krystian odpisuje po numerach z listy albo nagrywa ekran z głosem, Gemini robi z tego „NOTATKĘ Z TESTÓW TMC”,
a Krystian wkleja ją koordynatorowi.
