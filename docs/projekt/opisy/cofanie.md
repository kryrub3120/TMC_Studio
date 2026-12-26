> Opis przyjętej makiety. Gdy różni się od [zasad projektu](../README.md) albo tabeli różnic w [ekranach](../ekrany.md), wygrywają one.

# Zamykanie i cofanie: jedna zasada, wdrożenie (Sonnet)
Strona do przewijania (klikalna): https://claude.ai/artifact/LNyw3yJmF53LGL7G6xX95V, źródło `strona/index.html`. Dzisiejsze ekrany: `dzis/`.
Status: ZATWIERDZONE przez Krystiana 25.12.2026, 23:56 („Tak, strzałka z nazwą”). Wdraża osobny wątek na Sonnecie, podgląd przed scaleniem. Kod aplikacji bez zmian. Stan kodu: main 0c26487, 25.12.2026.
Słowa Krystiana (23:34): X zawsze w tym samym miejscu, cofanie zawsze z tej samej strony, wstecz cofa krok w aplikacji i nie wyrzuca na bibliotekę.

## Zasada
Krystian 25.12, 23:51: czy X nie powinien być większy i czy to nie powinna być strzałka wstecz („chyba powinna być”). Stąd wersja 2: strzałka na innych ekranach, X tylko do zamykania.
1. **Jedno miejsce: prawy górny róg, trzy różne znaki.**
   - INNY EKRAN (pokaz 2,5D, zapis, udostępnij, cały konspekt i całe ćwiczenie, pełna biblioteka, na telefonie też konto): strzałka z nazwą miejsca, do którego wraca: „← Tablica”, „← Pokaz”. W prawym górnym rogu EKRANU. Nigdy sama strzałka bez nazwy.
   - PASEK, PANEL, OKIENKO nad widocznym boiskiem (biblioteka, skład, widok, konspekt, Boisko, Dodaj, konto, Więcej, menu, cennik, logowanie, limit, po zakupie): X. Paski i panele: prawy górny róg paska lub panelu, przy prawej krawędzi ekranu. Okienka na środku: X w rogu ekranu.
   - WYJŚCIE z aplikacji: ikona drzwi i „Rondopedia”, po lewej. Nigdy strzałka „←”.
   - Strzałka zwykle stoi po lewej; tu jest po prawej, bo Krystian chce cofać zawsze z tej samej strony, a lewy róg zajmuje wyjście z aplikacji.
2. **Strzałka z nazwą, X, Esc, wstecz w przeglądarce i gest wstecz na telefonie robią to samo:** zamykają to, co otwarte jako ostatnie. Jedno naciśnięcie, jeden krok.
3. **Podstrona panelu ma w miejscu X strzałkę z nazwą**, dokąd wraca. Np. Konto > Klub i sztab: po prawej „← Konto”. Nigdy dwa przyciski naraz.
4. **Na samej tablicy** wstecz pyta raz: „Wrócić do Rondopedii?” / „Wyjść z TMC Studio?”, z „Zostań” i „Wyjdź”. Drugie wstecz wychodzi, nikogo nie więzimy.
5. **Świadomy powrót do biblioteki** to przycisk z nazwą i ikoną wyjścia (drzwi ze strzałką), nigdy sama strzałka „←”. Komputer i iPad: w górnym pasku po lewej, nazwa zawsze widoczna. Telefon: w menu „Wróć do Rondopedii”.

## Wymiary (X i strzałka)
- Pole 48 x 48, ikona 22 px, kreska 2,6, białe na #2a3d60 z obwódką 1,5 px #7f93b8 (kontrast obwódki do tła min. 3:1, też w jasnym motywie). Krystian 25.12, 23:51 pytał, czy X nie powinien być większy; wcześniej było 44 / 18.
- Pole kliknięcia sięga dalej niż koło: do krawędzi ekranu i 6 px w pozostałe strony, o ile nie zachodzi na sąsiedni przycisk. Bez wersji 32/36/44 px i bez znaku „×” jako litery.
- Strzałka z nazwą: ta sama wysokość 48 px, to samo tło i obwódka, tekst 16 px / 700, odstęp 13 px z lewej i 18 px z prawej. Prawa krawędź 10 px od brzegu ekranu, na telefonie 6 px (tak samo jak przy X). Nazwy krótkie: Tablica, Pokaz, Konto; `aria-label` „Wróć: Pokaz”. Teksty en/pl/es (Board, Show, Account / Pizarra, …).
- Telefon, pokaz 2,5D: „Zapisz” i „Udostępnij” schodzą na dół, bo z „← Tablica” nie mieszczą się w jednym rzędzie.
- Róg ekranu: środek X 34 px od prawej i 28 px od góry (pasek 56 px). Telefon: 30 px od prawej, 28 px od góry. Do tego `env(safe-area-inset-*)`.
- Pasek lub panel: 34 px (telefon 30) od prawej krawędzi EKRANU, 28 px od jego własnej góry. Pasek jednorzędowy (min. 56 px): X w środku wysokości.
- Małe okna na środku: karta na środku, X w rogu ekranu, nie na karcie. Pytania typu „Usunąć?” nie mają X, mają „Anuluj”.
- Focus: pastylka „Focus ×”, sam × w tych samych pikselach.
- W jednej chwili widać najwyżej jeden przycisk w rogu ekranu. „← Pokaz” w zapisie zastępuje „← Tablica” pokazu w tym samym miejscu.

## Kolejność cofania
menu lub koło -> okienko -> podstrona panelu -> panel lub pasek -> okno -> 2,5D / Focus / cały konspekt -> pytanie o wyjście.
Gdy otwarte są pasek i panel, zamyka się ten otwarty później. Warstwa wraca tam, skąd ją otwarto: zapis otwarty z 2D wraca do 2D, z pokazu do pokazu.
- Esc dodatkowo, przed warstwami: kończy pisanie, przerywa rysowanie, zdejmuje zaznaczenie (jak dziś). Wstecz tego nie robi.
- Wstecz NIE cofa rysowania, zmiany kroku, zmiany projektu, filtra ani zakładki. Od rysowania są Cofnij i Ponów.
- Focus włączony przez użytkownika to warstwa. Focus, z którym iPad sam startuje, nie jest warstwą: wstecz od razu pyta o wyjście, X nadal go wyłącza.

## Niezapisane rzeczy
- Zamknięcie niczego nie kasuje: pola paneli zapisują się od razu (jak dziś), a wpisany e-mail i opis posta zostają po ponownym otwarciu.
- Trwa robienie filmu: X i wstecz przerywają je i pokazują „Przerwano zapis filmu” z „Zacznij jeszcze raz”.
- Wyjście: pytanie mówi „Projekt jest zapisany.” albo „Ostatnia zmiana jeszcze się zapisuje.” (wtedy „Wyjdź” czeka na `flush`, maks. 3 s). Gość: „Tablica zostaje w tej przeglądarce.”
- `beforeunload` tylko przy błędzie zapisu.
- Sprawdzone dziś w Chromium: zmiana zrobiona 0,15 s przed wstecz nie ginie (`pagehide` w `store/index.ts`). Tego nie zepsuć.

## Jak to zrobić
- Jeden rejestr warstw, np. `packages/ui/src/backStack.ts`: `useLayer(id, isOpen, close)`. Zastępuje stos `openDialogs` w `useDialog.ts` i rozsiane nasłuchy Esc (AppShell, ViewStrip, SquadStrip, RailCoaching, SettingsModal, AnimationShow). `isDialogOpen()` zostaje dla skrótów.
- Otwarcie warstwy: `history.pushState({tmcLayer:n})` w obsłudze kliknięcia, adres bez zmian. `popstate` zamyka warstwy powyżej wskazanego poziomu. Zamknięcie X albo Esc woła `history.back()`, żeby nie zostawały puste wpisy. Kilka warstw naraz: `history.go(-k)`. Zamiana warstwy na inną (zapis -> udostępnij): `replaceState`.
- React Router: `BrowserRouter` słucha `popstate`; zachować `history.state` routera (`{...history.state, tmcLayer}`) i ten sam adres, inaczej edytor się odmontuje. Tauri używa `HashRouter`, sprawdzić osobno.
- Wpis „pytanie o wyjście”: dodać przy pierwszym `pointerdown` lub `keydown` na tablicy, a po zużyciu dopiero przy następnym. Chrome pomija przy wstecz wpisy dodane bez działania użytkownika (docs/history_manipulation_intervention.md w Chromium), więc nie dodawać ich w `useEffect` po wejściu ani wewnątrz `popstate`.
- Dalej (forward) po cofnięciu: nie otwiera okna ponownie, tylko wyrównuje licznik.
- `replaceState({}, ...)` w AppShell, `usePaymentReturn`, `useAuthStore` kasuje stan: przejść na zachowanie `history.state`.
- „Wyjdź” z pytania idzie pod `readContentSiteReturn().href`, a bez biblioteki na stronę główną. Nie używać `history.back()`, bo po płatności poprzednią stroną jest Stripe.
- CloseWatcher sam nie wystarczy: nie obsługuje przycisku wstecz na komputerze.
- Jeden komponent `CloseButton` (X albo „← Nazwa”) dla wszystkich miejsc.

## Miejsca do zmiany (zmierzone: Chromium, 1440x820, 1180x820, 820x1180, 390x844, konto testowe)
| Miejsce | Dziś: X | Dziś: Esc | Po zmianie | Plik |
| --- | --- | --- | --- | --- |
| Co zapisać? | w połowie ekranu (1408,358; telefon 358,608) | zamyka | „← Pokaz” lub „← Tablica” w rogu | `stage/ShowSheet.tsx`, `show.css` |
| Pokaz 2,5D | róg; telefon w drugim rzędzie (350,100) | zamyka | „← Tablica” w rogu, pierwszy rząd | `AnimationShow.tsx` |
| Udostępnij | róg na komputerze; iPad w pionie (784,494), telefon (360,249) | zamyka | „← Pokaz” lub „← Tablica” w rogu | `SharePanel.tsx` |
| Biblioteka, pasek | góra paska po prawej | zamyka | bez zmian poza wymiarem | `ProjectLibraryStrip.tsx` |
| Biblioteka, pełna | „← Wróć” po lewej i X po prawej | NIE zamyka | sama „← Tablica” w rogu | `ProjectsDrawer.tsx` |
| Dodaj, Boisko | X po lewej stronie ekranu (353,70) | NIE zamyka | panel z prawej, X w kolumnie | `BoardPage.tsx` |
| Skład, Formacje, Widok | prawy dół (1396,784), pole 46 x 48 | zamyka | góra paska po prawej | `SquadStrip.tsx`, `ViewStrip.tsx` |
| Konspekt, ćwiczenie: pasek | prawa strona | zamyka | bez zmian | `RailCoaching.tsx` |
| Konspekt: Więcej | w środku wysokości (1393,276) | zamyka | góra panelu z prawej | `RailCoaching.tsx` |
| Cały konspekt i ćwiczenie | tylko „← Wróć do tablicy” po lewej | NIE działa | „← Tablica” w rogu | `CoachingWorkspace.tsx` |
| Okienko „Szybki start” | na środku, 32 px | NIE zamyka | `useDialog`, X w rogu | `CoachingWorkspace.tsx` |
| Konto: podstrony, Pomoc | „‹” po lewej i X po prawej | zamyka wszystko | „← Konto” po prawej, potem X | `SettingsModal.tsx`, `HelpPanel.tsx` |
| Focus | „Wyjdź z Focusa” | NIE działa | „Focus ×” | `BoardOverlays.tsx` |
| Cennik | na karcie (1121,59) | zamyka | róg ekranu | `PricingModal.tsx` |
| Logowanie, limit, po zakupie | na karcie (909,106) | zamyka | róg ekranu | `AuthModal.tsx`, `LimitReachedModal.tsx`, `UpgradeSuccessModal.tsx` |
| Link do Rondopedii | sama „←” w lewym rogu do 1535 px (poza iPadem w pionie) | nie dotyczy | nazwa i ikona wyjścia | `ContentSiteReturnLink.tsx` |
| Wstecz przeglądarki | wychodzi z aplikacji z każdego sprawdzonego miejsca | | zasada 2 i 4 | cała aplikacja |
| Powrót z płatności | z kodu: wstecz wraca na stronę Stripe | | zasada 4 | `usePaymentReturn.ts` |

## Testy (bez zmiany mają nie przechodzić)
- Dla każdej warstwy z tabeli: środek X (lub prawa krawędź strzałki z nazwą) w podanym miejscu (±2 px) i pole min. 48 x 48 na 1440x820, 1180x820, 820x1180, 390x844; X, Esc i `page.goBack()` dają ten sam stan, adres nadal `/board`.
- Wejście ze strony biblioteki -> pokaz -> zapis -> wstecz x4: pokaz, tablica, pytanie, biblioteka.
- Otwórz i zamknij 10 razy: `history.length` nie rośnie o więcej niż 1 ponad stan początkowy.
- Wstecz nie zmienia dokumentu (`changeSeq`), kroku ani zaznaczenia. Zmiana tuż przed wyjściem jest po powrocie.
- Logowanie w środku zapisu i powrót z płatności: `showIntent` nadal wraca do tego samego okna.
- Ręcznie, bo automat tego nie pokaże: przycisk wstecz w Chrome i Safari na Macu, gest dwoma palcami, przeciągnięcie od krawędzi na iPhonie i iPadzie, gest na Androidzie.

## Podział
1. Rejestr warstw, wstecz i Esc, pytanie o wyjście, przycisk biblioteki. To usuwa wyrzucanie z aplikacji, może wejść samo.
2. `CloseButton` i miejsca X w istniejących oknach. Okno zapisu razem z `film.md`, konspekt razem z `konspekt.md`, telefon razem z `telefon.md`.
3. Panele Dodaj i Boisko z prawej strony.
