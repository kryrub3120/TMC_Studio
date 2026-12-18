# Tactics Made Clear — projekt interfejsu

Źródłem projektu są komponenty aplikacji w tej gałęzi. Panel lokalny wyświetla działające strony w ramce o wybranej szerokości. Zrzuty przedstawiają wygląd w danej rewizji. Pełny tryb mobilny i gesty sprawdzaj w przeglądarce z emulacją dotyku lub na telefonie.

## Odtworzenie

Z katalogu głównego po instalacji zależności pnpm, Node 22.

```sh
pnpm build
node scripts/design/preview.mjs
```

Otwórz [panel projektu](http://127.0.0.1:4650). Porty 4651, 4652 i 4653 obsługują kolejno Studio, Rondopedię i Throwinpedię. Panel i dane lokalne korzystają z portu 4650. Wyłączenie przez Ctrl+C. Po zmianach przebuduj i uruchom ponownie. Flaga --serve przywraca ostatni podgląd bez przebudowy.

W drugim terminalu uruchom test i wytwórz przenośną galerię. Dla zainstalowanego Chromium Playwright pomiń DESIGN_BROWSER=chrome.

```sh
DESIGN_BROWSER=chrome node scripts/design/check.mjs
node scripts/design/gallery.mjs
```

Galeria jest w test-results/design/projekt.html. Aplikacje testowe trafiają wyłącznie do apps/*/test-results/design. Nie publikuj tych katalogów. Produkcyjny build nie importuje żadnego modułu podglądu.

## Scenariusze do oceny

1. Studio. Odtwórz trzy fazy wyjścia spod pressingu lub wybierz fazę ręcznie. Wejdź na tablicę. Układ i mechanizmy edytora pozostają z istniejącej wersji.
2. Rondopedia. Wybierz 7–9 graczy. Otwórz „Podanie przez środek”. Na telefonie sprawdź dodatkowe filtry w bibliotece. Cofnięcie powinno przywrócić parametry adresu.
3. Throwinpedia. Wybierz wysoką strefę, otwórz „Ściana przy linii”, odtwórz kolejne kroki. Wróć i sprawdź zmianę strefy.
4. Import. Najpierw otwórz „Konto demo Studio” w panelu. To osobny lokalny profil Free do testów. Następnie przejdź z karty do Studio. Lokalny limit projektów nadal obowiązuje. Do kolejnej serii użyj nowego profilu przeglądarki.
5. Oddzielny test gościa. W świeżym profilu pomiń konto demo i powtórz import. Zaobserwowano blokadę 1/1 przy startowym ustawieniu graczy. Weryfikacji wymaga liczenie bieżącego dokumentu w useProjectsController. Nie nadpisywać istniejącej pracy gościa.

## Mapa dla agentów

| Zakres | Pliki i kryterium odbioru |
| --- | --- |
| Znaki | apps/web/public/favicon.svg oraz apps/{rondo,auty}/public/{logo-mark,favicon}.svg. Kreska i piłka. Studio ma literę T, rondo pętlę podania, aut łuk lotu. Oceń przy 16 i 32 px na obu tłach. To propozycje do decyzji właściciela. |
| Studio | apps/web/src/pages/LandingPage.tsx i PublicPageShell.tsx, słowniki packages/ui/src/locales. Demonstracja działa bez inicjalizacji edytora. |
| Biblioteki | apps/rondo/src/RondoHome.tsx, apps/auty/src/{ThrowinHome,ZoneMap}.tsx. Pamiętaj o historii przeglądarki, braku wyników, błędzie pobierania i długich tłumaczeniach. |
| Wspólne style | packages/site-kit/src/styles.css. Kontroluj druk, karty Premium i widoczność serca. Nie zmieniaj kolorów dokumentów użytkowników. |
| Testy i prezentacja | scripts/design. Dane są syntetyczne. Sprawdzaj przy 320, 390 i 1440 px, PL/EN/ES, klawiaturą i dotykiem. |

## Granice

Podgląd używa lokalnych danych odczytowych i modelu dokumentu TMC. Nie jest pełną kopią zaplecza. Konta bibliotek, prawdziwe zapisy do chmury, zakup, Premium, wysyłka wiadomości, plan i druk powiązane z kontem wymagają osobnych testów integracyjnych. Nie wprowadzaj danych logowania. Zewnętrzne linki, w tym sklep, mogą prowadzić do rzeczywistych domen.

Prace nad warstwą wizualną nie obejmują zmian w core, board, zapisie, orientacji, limitach, auth, bazie ani rozliczeniach. Kolejne zmiany wyglądu porównuj z galerią. Przy zmianach zachowania aktualizuj docs/content-sites/WORKFLOWS.md. Przed wdrożeniem sprawdź CI i uzyskaj decyzję właściciela w sprawie znaków.

## Trzy kierunki identyfikacji

Przełącznik w panelu zmienia wyłącznie warstwę prezentacji w lokalnych stronach. „Obecny projekt” przywraca wygląd źródłowy. Wybierz na liście stronę główną jednej z trzech aplikacji. Znaki są osadzone w nagłówkach stron publicznych. Edytor pozostaje poza zakresem. Porównanie sprawdza pierwsze ekrany po odrzuceniu opcjonalnych cookies.

- Ekipa — rysunkowe twarze, jasny papier, Georgia.
- Herb — tarcze, klubowe pasy, Impact z zapasowym Arial Narrow.
- Gest — sylwetki i ruch, mocne akcenty, Inter z zapasowym Arial Black.

Przy działającym panelu wygeneruj samodzielny przegląd oraz dziewięć plików SVG. Na innych systemach dostępność fontów systemowych może zmienić wygląd. Nie dystrybuujemy fontów.

```sh
DESIGN_BROWSER=chrome node scripts/design/brands/capture.mjs
DESIGN_BROWSER=chrome node scripts/design/brands/gallery.mjs
```

[18 widoków](http://127.0.0.1:4650/identyfikacja.html) powstaje w test-results/design/brands/identyfikacja.html i działa również z dysku. Plik zawiera wszystkie obrazy. Pobranie SVG obejmuje sam symbol. Warianty nie zmieniają produkcyjnych zasobów ani aplikacji. Zatwierdzenie rodziny, dobór fontów i wdrożenie wymagają osobnej decyzji.

## Gest + Ekipa

Druga seria łączy sylwetki z detalami twarzy i gry zespołowej. Zryw używa Avenir Next Condensed w pochyleniu, Razem ma nagłówki Impact i nazwy w Avenir Next, Podpis korzysta z DIN Condensed. Wersaliki dotyczą głównych tytułów. Kroje systemowe mogą wyglądać inaczej poza macOS. Wzorzec do oceny stanowią zrzuty w galerii.

```sh
DESIGN_BROWSER=chrome node scripts/design/brands/capture.mjs --gest
DESIGN_BROWSER=chrome node scripts/design/brands/gallery.mjs --gest
```

[Druga galeria](http://127.0.0.1:4650/gest.html) i test-results/design/gest/identyfikacja.html. W podglądzie aplikacji użyj parametru brand=3 dla Zrywu, brand=4 dla Razem i brand=5 dla Podpisu. Projekty znaków w gest.mjs oraz warstwa typograficzna w gest-skin.mjs pozostają odseparowane od aplikacji.

## Zryw + Razem

Domyślny kierunek w panelu (brand=6) łączy zaokrąglone znaki i barwy Zrywu z nagłówkami Impact z wariantu Razem. Podpisy znaków korzystają z Avenir Next Condensed Heavy Italic. Inter w interfejsie pochodzi z lokalnej zależności site-kit. Wzorcowy wygląd krojów systemowych utrwalają zrzuty z macOS. Wdrożenie na innych systemach wymaga osobnego sprawdzenia dostępności krojów i doboru odpowiedników.

Przy działającym serwerze podglądu uruchom `DESIGN_BROWSER=chrome node scripts/design/brands/identity-gallery.mjs`. Generator sprawdza strony startowe i dwie karty przy 320, 390, 768 i 1440 px, a następnie zapisuje pełne strony dla telefonu i komputera do [galerii](http://127.0.0.1:4650/projekt.html). Lokalna kopia to test-results/design/identity/projekt.html. Kliknięcie znaku pobiera symbol SVG bez tekstu. Źródłem wariantu jest brands/identity.mjs. Zasoby pozostają wyłącznie w podglądzie.
