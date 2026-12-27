# Przekazanie pracy — zacznij tutaj

Dla każdego, kto przejmuje pracę: Claude (konto A lub B), Codex, inny agent.
To **jedyne miejsce z bieżącym stanem**. Czytaj w całości.
Konto A = projekt „PROJEKT INTEGRACJA”; konto B = drugie konto Claude Krystiana.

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

Od 27.12.2026, 21:27, całość koordynuje projekt Claude „INTEGRATOR TMC 2”.

## 4. Stan po 27.12.2026 (noc)

**Co jest na stronie, a co nie:** [Stan projektu](https://claude.ai/artifact/BBGV8rpXu2UHJh9XsRdHzT)
(źródło i aktualizacja: [`docs/projekt/stan-projektu`](projekt/stan-projektu/JAK-AKTUALIZOWAC.md)).

- **Zrobione 27.12 po wydaniu 0.25.0:** #434 (poprawki po 0.25.0), #438 (dane poprzedniego konta po wylogowaniu),
  #437 (regulamin przy zakładaniu konta i mail powitalny), #439 (gładzik na Macu: mocniejsze szczypanie i jedno
  rysowanie na klatkę; język w górnym pasku po zalogowaniu i po odświeżeniu). Wcześniej #414, #417–#432. Bazy migracje po `20261231110000`.
- **#436 (iPhone i płatność):** pola nie przybliżają strony, konto Pro nie dostaje oferty Pro po logowaniu,
  jeden klik Google, serwer odmawia drugiej subskrypcji (409). Czeka na test I1–I6 na prawdziwym iPhonie.
  Otwarte: „Wstecz” po logowaniu Google; Pro → Team przez nowy zakup zostawia starą subskrypcję Pro.
- **W toku:** iPhone („Wstecz”).
- **Sesja treningowa (#441, czeka na „scal”):** części 1 i 2 z [`opisy/sesja.md`](projekt/opisy/sesja.md): plan
  w prawym panelu, przełączanie ćwiczeń, „Usuń z sesji” z „Cofnij”, telefon i iPad, link do strony ćwiczenia.
  Bez zmian w bazie. Na prawdziwym Macu, iPadzie i telefonie nie sprawdzono. Następny krok: część 3 (link do
  całej sesji) po osobnym „tak” na migrację i opinii prawnika.
- **Po scaleniu #437 do sprawdzenia:** nowe konto przez Google dostaje mail „Witamy” z regulaminem (prawdziwej
  wysyłki nie sprawdzono).
- **Po scaleniu #439 do sprawdzenia na Macu:** szczypanie jedną ręką wystarcza i nie jest za czułe; przybliżanie
  nie klatkuje; język jest w górnym pasku po zalogowaniu i zostaje po odświeżeniu. Prawdziwego gładzika nie
  sprawdzono. Zmiany języka w ustawieniach nie udało się odtworzyć jako błędu.
- **Nowych tematów nie zaczynać**, dopóki powyższe nie wejdzie; wyjątek: poważne błędy.
- **Otwarte poza tym:** Dependabot (#115, #117, #311–#313, #392; po starcie). #121–#124 nie scalać.

### Czego Krystian jeszcze nie sprawdził (tmcstudio.app)

Odpowiada po numerach („M3 ok”, „T2 źle” ze zrzutem). Z rundy 27.12 potwierdzone: logowanie i maile dla konta
na e-mail, przybliżanie i przesuwanie zawodników na iPhonie. Reszta listy czeka.

Mac, jedno konto:
- M1. Zwykłe logowanie, widać plan i projekty.
- M2. Ustawienia → Skład i stroje → „Twoja drużyna”: dawny skład jest, nazwa zostaje po odświeżeniu.
- M3. Zmiana w projekcie i sesji zostaje po odświeżeniu.
- M4. PDF sesji: cztery układy, wszystkie wpisane pola.
- M5. PDF czarno-biały (drużyny się różnią) i logo klubu.
- M6. Zapis obrazka PNG.
- M7. Biblioteka: usuń, „Cofnij”, usuń i przywróć z kosza.
- M8. „+ Ta grafika” na karcie sesji i „Wyczyść krok” pod trzema kropkami.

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
- D1. Konto darmowe przyjmuje 11 zawodników.

Logowanie i gładzik:
- L1. Google na komputerze i telefonie: jeden klik i powrót na tablicę. L2. Anuluj u Google: okno wraca
  z komunikatem. L3. „Załóż konto” nowym adresem, mail i link. L4. Złe hasło. L5. „Nie pamiętam hasła”: oba maile.
- G1. Dwa palce przybliżają płynnie. G2. Po oddaleniu boisko na środku. G3. Po przybliżeniu da się dojechać
  do każdej krawędzi. Pytanie bez odpowiedzi: zablokować oddalanie poniżej całego boiska? (polecane: tak).

Poza listą też niesprawdzone: dział Social Media i reszta nowego TMC Admin na prawdziwych usługach,
nowe podpisy w `docs/projekt` (zrzuty po potwierdzeniu), prawdziwy Safari.

## 5. Decyzje Krystiana

- **Zmiany chirurgiczne** i kolejność: odtworzyć błąd, opisać przyczynę, zaproponować (makieta, gdy zmienia się
  wygląd lub działanie), kod po zgodzie. Jak najmniej PR-ów, testy lokalnie przed wypchnięciem, dokumentacja
  w tym samym PR.
- **Scalanie:** praca nad obszarami idzie równolegle, scalanie po kolei po „scal” (jeden PR na obszar,
  po każdym 3–5 testów, też czego jeszcze nie klikać); baza na produkcji wymaga osobnego „tak” (scalenie PR z migracją samo ją wgrywa).
  Po każdym scaleniu od razu „Scalono, zweryfikuj to” z krótką listą.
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
- Boisko jest najważniejsze. Każdą zmianę sprawdzaj na komputerze, iPadzie, telefonie i w druku.

## 6. Czeka na Krystiana

- Testy z §4.
- Rysunki prawdziwych ćwiczeń (w bazie tylko przykłady; import robi koordynator).
- Prawnik (teksty z #376, publiczne linki; przed pierwszym Klubem umowa powierzenia danych dzieci).
- Supabase Pro (przed pierwszym Klubem), zakup LIVE ze zwrotem, sprawy księgowe (poza repo).
- TMC Admin: dostęp konta usługi Google do statystyk, drugie urządzenie z kodem, później klucz Buffera.
- Testy na fizycznym iPadzie (#250, `docs/agents/IPAD_TESTY_25-12.md`).
- Start sprzedaży: `TASKS.md`, „Blokuje start sprzedaży”. Lista „tylko Krystian”: `docs/agents/COORDINATOR.md` §7.

## 7. Znane braki i pułapki

- **Klucze panelu** (Google, Stripe do zmian, Buffer) tylko w Supabase Vault (`panel_google_service_account_key`,
  `panel_stripe_admin_write_key`, `panel_buffer_api_key`), wkleja je Krystian. Jako zmienne Netlify przekraczają
  limit 4 KB funkcji i wywracają wdrożenie. Nowa migracja: numer po `20261231110000`.
- **TMC Admin:** statystyki Google pokazują brak dostępu; kody, zwroty i Buffer nie sprawdzone na prawdziwych usługach.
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
- Newsletter: wysyłka wyłączona (brak strumienia Broadcast w Postmarku).
- Na później: gotowa animacja na start i krótkie wprowadzenie, jeden styl pozostałych okien, osobny czas każdego
  kroku, numer i nazwisko na górze właściwości zawodnika.

## 8. Uwagi z testów

Krystian odpisuje po numerach z listy albo nagrywa ekran z głosem, Gemini robi z tego „NOTATKĘ Z TESTÓW TMC”,
a Krystian wkleja ją koordynatorowi.
