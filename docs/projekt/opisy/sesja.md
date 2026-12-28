# Sesja: przeglądanie, usuwanie i linki

Status: części 1 i 2 W KODZIE, PR #441 (Krystian, 27.12.2026, 23:45: „Przemyśl to kompleksowo, zaktualizuj makietę, no i lecimy”).
Część 3 (link do sesji) W KODZIE, osobny PR; scalenie (wgrywa migrację) po osobnym „tak”.
Obrazy: `strona/img/c-sesja*`, `c-linksesji*`, `c-linkcw-pc`. Źródło makiety: `docs/handoff/makiety/sesja/`
(`makieta.mjs`, `sesja.css`; `zrzuty.mjs` wstawia ją w działającą aplikację). To wzór wyglądu, nie kod do wklejenia.
Życzenie Krystiana (27.12, 23:34): plan w prawym pasku, ćwiczenia mają się przełączać, czytelne usuwanie, link do
ćwiczenia i sesji „może warto”.

## Co jest dziś (sprawdzone na main 76d7f1a)

- Klik w ćwiczenie na dolnym pasku otwiera okienko (`RailCoaching.tsx`, `pop === 'item'`) i nie zmienia boiska.
  Trener widzi 22 zawodników z innej tablicy, a pod nimi miniaturę ćwiczenia.
- Sesja otwarta z listy ma własną tablicę (`projectType: 'session'`), zwykle domyślną 11 na 11. Nic ona nie znaczy.
- Usuwanie to „×” w przycisku ok. 33 × 44 px. „Cofnij” już działa, 6 sekund (`removed`, `restore`).
- Własne ćwiczenie ma link w „Udostępnij”. Z naszych bibliotek nie ma (`fromLibrary` w `AnimationShow.tsx`), celowo.
  Linku do sesji nie ma wcale.

## Część 1: panel sesji (bez zmian w bazie)

**Układ**
- Panel z prawej (`SidePanel`): 400 px z myszą, 360 px na iPadzie w poziomie. iPad w pionie: 460 px pod boiskiem,
  lista z lewej, wybrane ćwiczenie z prawej. Dolny pasek sesji znika, na dole zostają zwykłe narzędzia z Cofnij i Ponów.
- Góra: nazwa, stan zapisu, termin i suma minut. Kliknięcie otwiera „Nazwa i termin”. Obok „»” zwija, X zamyka sesję.
  Błąd zapisu: czerwone „Nie zapisano” i „Ponów”, jak dziś (`status`, `shared.retry`).
- Lista: numer, miniatura, nazwa do dwóch linii, godzina startu (`clock`, tylko gdy sesja ma godzinę), minuty. Wybrane ma zieloną obwódkę i pod spodem czas, kolejność,
  notatkę i „Usuń z sesji”. Zmiana nazwy ćwiczenia w sesji: dwuklik w nazwę, jak przy innych napisach.
- Dół: „Szczegóły” (dziś „Więcej”), „Cała sesja”, „PDF”. „Link do sesji” dochodzi dopiero w części 3.
- „Dodaj ćwiczenie”, „Szczegóły” i „Link do sesji” otwierają się w tym samym panelu, w rogu jest wtedy „← Sesja”.
- Strzałka zwijania dolnego paska (`bar-collapse`) nachodzi na panel. Przesunąć ją na lewo od panelu.
- Focus, 2,5D i Ustawienia chowają panel, po wyjściu wraca to samo ćwiczenie.
- Miniatura wiersza bierze aktualny rysunek z biblioteki, a `previewDocument` dopiero, gdy źródła nie ma. Dziś `Thumb`
  pokazuje kopię z chwili dodania, więc po poprawce na boisku byłaby nieaktualna. PDF już tak robi (`sessionCard.ts`).

**Panel i reszta edytora (tu dziś są pułapki)**
- **Zaznaczony zawodnik.** Dziś otwarty panel z prawej chowa ustawienia elementu (`!coachPanel` w `BoardPage.tsx`),
  więc przy stałym planie nie dałoby się zmienić numeru ani koloru. Zaznaczenie pokazuje ustawienia w tym samym miejscu
  i tej samej szerokości, z „← Sesja” w rogu. Klik w puste boisko, Esc i „← Sesja” odznaczają i wraca plan. Boisko stoi.
  Kto ma schowany panel ustawień (`inspectorOpen`), temu plan zostaje. iPad w pionie: tak samo, pod boiskiem.
- **Delete.** Po kliknięciu wiersza fokus zostaje na nim, a klik w boisko go nie zabiera, więc Delete po zaznaczeniu
  zawodnika skasowałby ćwiczenie. Klik w boisko i zaznaczenie elementu muszą zdjąć fokus z listy. Test obowiązkowy.
- **Osobny stan sesji.** Dziś sesja to `bottomStrip === 'session'`, więc „Skład”, „Formacje” i „Widok” by ją zamykały.
  Otwarta sesja dostaje własny stan w `useUIStore` (id sesji i id wybranego wpisu); dolne paski działają obok niej.
  Biblioteka i listy chowają panel, a po zamknięciu listy wraca. Dopisać wyjątek w `docs/EDITOR_RULES.md` §„Jeden stan”.
- **Esc i wstecz**, po jednym kroku: otwarty pasek na dole, zaznaczenie, podpanel („Dodaj”, „Szczegóły”), sesja.
- **Odświeżenie strony** w tej samej karcie wraca do sesji i ćwiczenia (`sessionStorage`, jak `planFull`).
  Nowa karta nie otwiera niczego sama.
- **Zwinięty plan:** 76 px, X, rozwiń, numery z minutami (60 × 60), „+”. Klik przełącza ćwiczenie. Usuwanie i notatka
  są po rozwinięciu. Stan pamiętany w przeglądarce. Poniżej 1400 px szerokości otwarcie lewego panelu („Dodaj na
  tablicę”) zwija plan samo, zamknięcie go rozwija. „Dodaj na tablicę” ma działać przy otwartej sesji (dziś
  `awayFromBoard` je chowa), bo teraz trener w niej rysuje.
- **Udostępnij i Obraz / PDF** u góry dotyczą ćwiczenia na boisku. Plan ma swój „PDF” w panelu.
- **Cofnij i Ponów** dotyczą rysunku. Po przełączeniu nie mogą cofnąć niczego w poprzednim ćwiczeniu.

**Przełączanie**
- Jeden klik wczytuje ćwiczenie na boisko tą samą drogą co biblioteka (`loadInStrip`: zapis poprzedniego,
  blokada podwójnego wczytania). Panel zostaje. To prawdziwe ćwiczenie: zmiana na boisku zmienia je wszędzie.
- Sesja otwarta z listy od razu pokazuje pierwsze ćwiczenie. `⇧T` i „Dodaj do sesji” niczego nie przełączają,
  bo trener ma na boisku to, co chce dodać; jeśli ta tablica jest w planie, jej wiersz jest zaznaczony.
- Dodanie z panelu „Dodaj” nie przełącza boiska: trener często dodaje kilka naraz. Nowe wiersze widać po powrocie.
- Pusta sesja: na boisku zostaje bieżąca tablica, w panelu „+ Dodaj ćwiczenie”, „Dodaj to, co jest na boisku”
  (tylko gdy coś na nim jest) i „Narysuj nowe”. Dwa ostatnie to dzisiejsze `planAsk: 'board'` i `onDrawNew`.
- **Rysunek na tablicy sesji.** Kto coś narysował na własnej tablicy sesji, nie może tego stracić z oczu. Jeśli różni się
  od domyślnej, nad pozycją 1 jest wiersz „Tablica sesji” bez numeru i minut. Nic nie przenosić ani nie kasować samemu.
- Poprzedniego ćwiczenia nie udało się zapisać: nie przełączać (`selectProject` już tak robi), zaznaczenie wraca,
  komunikat jak dziś. Nigdy zielona obwódka przy innym ćwiczeniu niż to na boisku.
- Strzałki przenoszą tylko fokus, Enter wczytuje. Inaczej szybkie strzałki uruchamiałyby kilka zapisów i wczytań.
- Pierwsza zmiana rysunku ćwiczenia w sesji: raz na urządzenie komunikat „Zmieniasz ćwiczenie także w bibliotece”.
- Nie ma już źródła (usunięte, w koszu, gość, inny trener bez dostępu): na boisku leży obraz
  z `previewDocument` (`ProjectPreview` w `sheetHost`), tylko do oglądania, z napisem „Kopia z sesji”. W wierszu
  „Zapisz kopię w bibliotece”: tworzy projekt i podmienia `projectId` wpisu. Podgląd nie trafia do `document` ani autozapisu.
- Brak internetu: ćwiczenie, którego nie da się wczytać, pokazuje się tak samo, z napisem „Bez internetu, tylko podgląd”.
- Bez prawa zmiany (wygasły Klub, tylko podgląd): plan i przełączanie działają, przyciski zmian są schowane.
- Wiele wpisów z tym samym ćwiczeniem: zaznaczenie po `item.id`, nie po `projectId`.
- X zostawia na boisku ostatnie ćwiczenie. Wstecz i Esc robią to samo co X (`useLayer`), jeden krok naraz.

**Największe ryzyko: gdzie zapisuje się plan**
- Dziś plan sesji otwartej jako projekt jest w dokumencie tablicy, a po przełączeniu na ćwiczenie dokument jest inny.
  Panel musi więc zawsze pracować na wspólnym planie (`sharedPlan.ts`), po `id` sesji.
- `findPlan` szuka po dacie. Dwie stare sesje tego samego dnia i sesja bez daty dałyby zły plan. Otwierać po `id`.
- Kolejność przy pierwszym przełączeniu: dokończ zapis sesji, przejmij jej plan do szkicu, dopiero wtedy wczytaj ćwiczenie.
- Niezmienniki 1 z `CLAUDE.md` bez wyjątków. Sesja w Teamie: zapis idzie dalej przez `patch_session`.
- Gość ma jeden projekt i plan w nim. U niego klik pokazuje podgląd z `previewDocument`.

**Usuwanie**
- „Usuń z sesji”: pełna szerokość, 44 px, kosz i czerwony napis `#FF9A9A`. Bez pytania.
- Komunikat nad boiskiem: „Usunięto z sesji: …”, „Ćwiczenie zostaje w bibliotece.”, „Cofnij” 44 px, 10 sekund.
  „Cofnij” przywraca miejsce, notatkę i zadania sztabu (jest w `restore`) oraz zaznaczenie.
- Po usunięciu wybiera się następne, po ostatnim poprzednie. Drugie usunięcie zastępuje komunikat.
- „Cała sesja” (`PlanSheet.tsx`): „×” zamienić na ikonę kosza z podpisem „Usuń z sesji” w dymku i `aria-label`.
- Klawisze jak dziś: strzałki chodzą po liście (teraz góra i dół), Option + strzałka przesuwa, Delete usuwa.
  Tylko gdy fokus jest na wierszu, inaczej Delete usuwa zawodnika.

**Telefon**
- Lista na cały ekran, wiersz 72 px. Dotknięcie otwiera ćwiczenie: rysunek, czas, kolejność, notatka, „Edytuj rysunek”,
  „Usuń z sesji”, na dole „Poprzednie” i „Następne”. Bez przesuwania palcem: koliduje z cofaniem iPhone’a.
- Tutaj rysunek jest podglądem, dopiero „Edytuj rysunek” wczytuje ćwiczenie na tablicę. Powrót: „← Sesja” w prawym
  górnym rogu boiska (48 px), wraca do tego samego ćwiczenia. „Wstecz” w telefonie robi to samo.
- „Odtwórz” tylko, gdy ćwiczenie ma więcej niż jeden krok: wczytuje je i otwiera dzisiejszy pokaz, „← Sesja” wraca.
- W poziomie: lista z lewej (330 px), z prawej rysunek i przyciski. Bez „Poprzednie” i „Następne”, bo lista jest obok.
- Grupy, sztab i obciążenia z dzisiejszej listy na telefonie przechodzą do „Szczegóły”. Nic nie może zniknąć.

## Część 2: link do ćwiczenia

- Własne: link działa bez zmian.
- Z biblioteki (`sourceDrillCode`): zamiast kłódki adres strony ćwiczenia i „Kopiuj link do Rondopedii” (odpowiednio
  Throwinpedii, Defensopedii). Strona sama pilnuje, co widać bez Premium. Adres potrzebuje `slug` z
  `drill_translations` w języku aplikacji (zapasowo EN); w projekcie jest dziś tylko kod. Brak strony: dzisiejszy tekst.

## Część 3: link do sesji (w kodzie, czeka na „tak” na bazę)

Jak zbudowane: tabela `shared_sessions` obok `shared_animations` (jeden działający link na sesję, wspólny dla trenerów
Teamu), kopia budowana w `lib/sharedSessions.ts` polem po polu i sprawdzana drugi raz w bazie
(`check_session_payload`), strona `pages/SharedSessionPage.tsx`, panel `app/coaching/SessionLinkView.tsx`. Limit kopii 2 MB.
W panelu przycisk nazywa się „Link”. Testy: `sharedSessions.test.ts`, `shared_sessions.test.sql`, `e2e/session-link.spec.ts`.
Nie sprawdzono: prawdziwej bazy, podglądu linku w komunikatorze, Safari, iPada i telefonu na sprzęcie.

Ocena: warto, ale po części 1. PDF już działa, a w Teamie sztab widzi sesję w aplikacji. Zysk to wysłanie planu osobom
bez konta i wejścia na stronę TMC.

| Zawsze w linku | Do włączenia, domyślnie wyłączone | Nigdy |
| --- | --- | --- |
| nazwa sesji, dzień, suma minut, nazwy ćwiczeń, minuty, rysunki i animacje z góry | godzina i miejsce; notatki do ćwiczeń; nazwiska zawodników | skład, grupy, sztab i zadania, cele, obciążenia, organizacja, dane konta |

- Godzina i miejsce są wyłączone, bo link publiczny mówiłby każdemu, gdzie i kiedy trenują dzieci.
- Ćwiczenie z biblioteki: tylko nazwa, minuty i przycisk do jego strony. Rysunku nie ma też w odpowiedzi serwera.
- Zamrożona kopia, jak przy animacji. Po zmianie sesji panel mówi „Link pokazuje starszą wersję” i daje „Zaktualizuj link”.
  Zmiana przełącznika działa tak samo, a wyłączenie danych aktualizuje link od razu.
- Biała lista pole po polu, wzór `sharedShow` i `withoutNames`. Nazwa sesji i ćwiczenia to tekst trenera, widzi je w podglądzie.
- Bez terminu, na istniejącej liście „Udostępnione linki” z dopiskiem „Sesja”, w tym samym limicie (20 i 500).
  „Wyłącz link” pyta, bo nie da się tego cofnąć. Usunięcie sesji albo kosz wyłącza link jak dziś.
- W Teamie link do wspólnej sesji tworzy i wyłącza ten, kto może ją zmieniać; widoczny na jego liście.
- Strona `/s/:id`: tylko do oglądania, `noindex`, „Zgłoś”, podgląd linku. Bez „Otwórz i zmień” w pierwszej wersji.
- Baza: nowa migracja (osobne „tak” Krystiana). Rodzaj wpisu, osobny limit rozmiaru dla sesji, sprawdzenie po stronie
  serwera, eksport i usuwanie konta, pgTAP. Limit 500 kB z animacji może nie starczyć na sesję z kilkoma ćwiczeniami.
- Publiczne linki są na liście do prawnika (HANDOFF §6). Sesja ma do niej dojść przed włączeniem.

## Testy (bez zmiany mają nie przechodzić)

- Klik w 3. ćwiczenie: boisko pokazuje jego elementy, plan nadal ma cztery pozycje. Potem 1, 4, 2 szybko po sobie.
- Zmiana na boisku i od razu klik w inne ćwiczenie: po powrocie zmiana jest, w sąsiednich projektach nic się nie zmieniło.
- Zmiana minut, przełączenie, odświeżenie: minuty zostają w tej samej sesji. Dwie sesje jednego dnia, sesja bez daty, offline.
- Usuń, „Cofnij”: to samo miejsce, notatka i zadania sztabu. Usuń ostatnie i jedyne.
- Źródło w koszu, gość, sesja Teamu na dwóch kontach, ćwiczenie dodane dwa razy.
- Klik w wiersz, klik w zawodnika, Delete: znika zawodnik, ćwiczenie zostaje.
- Zaznacz zawodnika przy otwartym planie: są jego ustawienia, boisko się nie przesuwa, „← Sesja” wraca do planu.
- „Skład” i „Widok” przy otwartej sesji jej nie zamykają. Odświeżenie wraca do tej samej sesji i ćwiczenia.
- Sesja z rysunkiem na własnej tablicy: jest wiersz „Tablica sesji” i niczego nie ubyło.
- Nieudany zapis przy przełączaniu: na boisku i w planie zostaje to samo ćwiczenie. Miniatura po zmianie jest aktualna.
- 1440 × 820, 1366 × 768, 1194 × 834, 834 × 1194, 390 × 844, 844 × 390; jasny motyw, druk, Focus, EN i ES.
- Link: w odpowiedzi serwera nie ma nazwisk, miejsca, notatek, składu ani rysunków z bibliotek, gdy są wyłączone.

## Czego makieta nie pokazuje

Wiersza „Tablica sesji”, podglądu kopii na boisku, EN i ES (dłuższe napisy sprawdzić w kodzie). Sprawdzona tylko
w Chromium. Czerwony w jasnym motywie: `#B4232F`, w ciemnym `#FF9A9A`. Liczba linków, nazwy ćwiczeń i adresy są przykładowe.

## Kolejność prac

1. Osobny stan sesji, plan po `id`, przełączanie i testy zapisu. Bez zmiany wyglądu, bo tu jest całe ryzyko utraty danych.
2. Panel z prawej z ustawieniami elementu, usuwanie i „Cofnij”, zwijanie. 3. iPad i telefon. 4. Link do ćwiczenia.
Wszystko w jednym PR, commit po każdym punkcie. Baza bez zmian.
