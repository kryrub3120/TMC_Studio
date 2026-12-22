# TMC Admin

## Lokalna próba
Uruchom w katalogu repozytorium po pnpm install.

```sh
pnpm exec turbo run build --filter=@tmc/board-svg --filter=@tmc/web^...
pnpm --filter @tmc/admin dev --host 127.0.0.1 --strictPort
```

Otwórz http://127.0.0.1:3100/. Wybierz „+ Rondo”, „+ Wrzut z autu” lub „+ Defensopedia”. „Rysuj w TMC” otwiera tablicę bieżącego szkicu. „Zapisz i wróć” zapisuje rysunek lokalnie bez używania sesji Studio. Test iPada uruchom przez `node apps/admin/ipad.cjs` (WebKit). Opcjonalnie dodaj plik JSON wyeksportowany ze Studio albo próbkę z content/samples/boards. W drugiej konsoli uruchom `node apps/admin/smoke.cjs` z katalogu repozytorium (Playwright z Chromium).

Tylko dane testowe. Używaj jednej karty. Szkice i forum działają w lokalnej pamięci przeglądarki, bez kopii na serwerze. Zmiana języka dotyczy interfejsu. Każdy użytkownik tego profilu przeglądarki widzi też lokalną moderację. Build bez flagi chmury wyświetla ekran informacyjny. Brak podłączenia do kont, publicznej biblioteki i arkuszy.

## Kolejność wdrożenia

Poniższy plan wyznacza zakres kolejnych PR. Dokumenty szczegółowe opisują warianty techniczne do weryfikacji.

1. **P0. Prywatne szkice i dostęp.** [Projekt dostępu](../../docs/content-sites/ADMIN-ACCESS.md). Zweryfikowany identyfikator właściciela, jeden właściciel całego panelu. Uprawnienia edytora i wydawcy ograniczone do biblioteki. Początkowo publikuje tylko właściciel. Test odmowy po cofnięciu zaproszenia i przy próbie odczytu cudzej biblioteki. Zapis warunkowy po rewizji, audyt i odtworzenie poprzedniej wersji.
2. **P0. Pełne dane redakcyjne.** Odwzorować wszystkie pola importera, identyfikatory i języki. Próbny import obu arkuszy z raportem braków i duplikatów. Powtórzenie importu nie zmienia zatwierdzonych danych. Przed przejściem na panel uzgodnić liczbę rekordów i zachować eksport.
3. **P0. Rysowanie.** [Projekt Studio](../../docs/content-sites/ADMIN-STUDIO.md). Zacząć od własnego projektu. Zapisz i wróć ma aktualizować tylko wybrany szkic. Test dwóch otwartych dokumentów, anulowania, odebrania dostępu i zachowania wszystkich kroków. Współpracownik otrzymuje kopię przypiętą do szkicu, bez dostępu do prywatnych projektów autora.
4. **P0. Publikacja.** [Projekt publikacji](../../docs/content-sites/ADMIN-PUBLISH.md). Sprawdzić aut i rondo od utworzenia do widoku trenera, w tym Free i Premium. Zmiana szkicu nie zmienia publicznej wersji. Odbiór obejmuje nieudany build, ponowienie, cofnięcie i kontrolę prywatności.
5. **P1. Małe forum taktyczne.** Osobne tematy i odpowiedzi zalogowanych trenerów, kategorie, wyszukiwanie, zgłoszenia i kolejka moderatora. Ograniczenia częstotliwości, blokowanie spamu i rejestr działań. Test dwóch kont i moderatora bez dostępu do materiałów redakcyjnych. Następnie dołączanie kopii diagramu, odpowiedź własnym wariantem i dyskusja pod ćwiczeniem. Żadnego automatycznego przenoszenia materiałów Premium na forum.
6. **P2. Biblioteka społeczności.** Oddzielne zgłoszenia, autorstwo i zgoda na udostępnienie, poprawki, decyzja moderatora i wycofanie. Włączenie do oficjalnej biblioteki wymaga osobnej decyzji wydawcy.

## Zapis w chmurze

Tryb serwerowy wymaga HTTPS i jawnej flagi VITE_ADMIN_CLOUD=true. Przekaż VITE_SUPABASE_URL i publiczny VITE_SUPABASE_ANON_KEY podczas budowania. Żaden klucz serwisowy nie może trafić do Vite. Przed budowaniem przygotuj zależności jak w sekcji lokalnej. Uruchom pnpm --filter @tmc/admin build i skopiuj headers.txt do dist/_headers przy wdrożeniu na Netlify. Nagłówki produkcyjne zezwalają tylko na docelowy projekt Supabase. Katalog dist wgrywaj wyłącznie po czystym buildzie z właściwą konfiguracją. Tryb ipad-preview służy wyłącznie do lokalnych testów.

W Supabase Auth dodaj dokładny adres powrotu panelu z końcowym ukośnikiem. Operator sprawdza istniejące potwierdzone konto i wpisuje jego UUID do admin_owners tylko jeżeli tabela jest pusta. Role pozostałych osób ogranicza admin_library_roles. Po cofnięciu uprawnienia serwer odrzuca kolejne odczyty i zapisy. Panel nie migruje automatycznie lokalnych szkiców i nie publikuje treści.

Uruchom node apps/admin/cloud-smoke.cjs z katalogu repozytorium. Test sam buduje wariant ze sztuczną konfiguracją i atrapami RPC. Po teście nie wdrażaj jego katalogu dist. Przebieg ręczny opisuje [TESTING.md](TESTING.md).

## Defensopedia

Po migracjach biblioteki i panelu właściciel widzi wszystkie trzy biblioteki. Redaktor lub wydawca potrzebuje roli dla `defence`. Nadal edytuje tylko własne szkice.

1. Wybierz „+ Defensopedia”. Uzupełnij po polsku tytuł, opis, liczbę graczy (2–30), pole gry, dział, formację, cel, wiek i poziom. Dodaj kroki, wskazówki, błędy i progresje. Wybierz dostęp Free albo Premium.
2. Narysuj diagram przez „Rysuj w TMC” lub wczytaj plik Studio. Sprawdź podgląd. Niepełne szkice też się zapisują.
3. Przy eksporcie podaj kod z ewidencji, np. `D-123`. Dla nowego ćwiczenia sprawdź, czy kod jest wolny. Import używa kodu do aktualizacji istniejącej treści. Kod wpisuje się przy każdym eksporcie.
4. Pobierz CSV i JSON. Przekaż je operatorowi importu. CSV zostaje poza repo, a plik diagramu trafia lokalnie do ignorowanego katalogu `content/admin-boards/` pod nazwą zgodną z kodem, np. `D-123.json`.
5. Sprawdź raport offline przez `pnpm content:import --report --file /ścieżka/D-123.csv`. CSV ma status „Gotowe” i polską treść. Tłumaczenia, próbny import i publikacja przebiegają według [instrukcji importera](../../scripts/content/README.md). Sam eksport niczego nie publikuje.
