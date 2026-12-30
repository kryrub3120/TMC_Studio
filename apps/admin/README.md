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

Tryb serwerowy wymaga HTTPS i jawnej flagi VITE_ADMIN_CLOUD=true. Przekaż VITE_SUPABASE_URL i publiczny VITE_SUPABASE_ANON_KEY podczas budowania. Żaden klucz serwisowy nie może trafić do Vite. Przed budowaniem przygotuj zależności jak w sekcji lokalnej. Uruchom pnpm --filter @tmc/admin build i skopiuj headers.txt do dist/_headers przy wdrożeniu na Netlify. Nagłówki produkcyjne zezwalają tylko na docelowy projekt Supabase. Na produkcji robi to Netlify po każdym scaleniu do `main`, według `apps/admin/netlify.toml`. Tryb ipad-preview służy wyłącznie do lokalnych testów.

W Supabase Auth dodaj dokładny adres powrotu panelu z końcowym ukośnikiem. Operator sprawdza istniejące potwierdzone konto i wpisuje jego UUID do admin_owners tylko jeżeli tabela jest pusta. Role pozostałych osób ogranicza admin_library_roles. Po cofnięciu uprawnienia serwer odrzuca kolejne odczyty i zapisy. Panel nie migruje automatycznie lokalnych szkiców.

Uruchom node apps/admin/cloud-smoke.cjs z katalogu repozytorium. Test sam buduje wariant ze sztuczną konfiguracją i atrapami RPC. Po teście nie wdrażaj jego katalogu dist. Przebieg ręczny opisuje [TESTING.md](TESTING.md).

## Logowanie i kod z telefonu

Google, hasło, „Nie pamiętam hasła” i link na e-mail; o wejściu zawsze decyduje `admin_access()`. Panel nie nadaje dostępu przy rejestracji.

Kod (TOTP) jest wymagany dopiero, gdy właściciel włączy go w „Bezpieczeństwo” (albo gdy dane konto ma własny). Sprawdza go baza (`aal2`). Po utracie wszystkich urządzeń operator usuwa kod w panelu Supabase (Authentication → Users). Konto z kodem może zmienić hasło w panelu, ale nie w TMC Studio, które nie ma ekranu kodu. Dziennik zmian (`admin_audit_log`) przyjmuje tylko dopisywanie.

## Pulpit i Użytkownicy

Tylko dla właściciela i tylko do podglądu. Liczby i daty, bez tytułów i treści tablic. „Aktywni” liczy się z `user_activity`: TMC Studio wywołuje `touch_last_seen()` po zalogowaniu, zapis najwyżej raz dziennie. Przychód, rezygnacje i ruch na stronach nie są jeszcze pobierane.

## Płatności i Usługi

Obie strony tylko czytają i widzi je wyłącznie właściciel. Funkcje są w projekcie Netlify TMC Studio (`netlify/functions`), nie w projekcie panelu.

- **Płatności** (`admin-payments`): wymaga zmiennej `STRIPE_ADMIN_READONLY_KEY` w Netlify TMC Studio. To klucz ograniczony (`rk_live_…`) z samym odczytem: Charges and Refunds, Subscriptions, Invoices, Events. Zwykły klucz `sk_…` jest odrzucany. Wynik jest trzymany 5 minut, a ostatni udany odczyt (bez nazwisk i adresów) w bazie na wypadek awarii Stripe.
- **Usługi**: `service-check` działa co 5 minut (tylko na produkcyjnym wdrożeniu) i zapisuje wynik w `service_checks` i `service_days` (90 dni). „Sprawdź teraz” uruchamia to samo przez `admin-services`. Alarm na stronie pojawia się po dwóch nieudanych próbach z rzędu. Panel nie wysyła maili o awarii.

## Zespół

Główny admin (`admin_owners`) nadaje jedną rolę na osobę: Podgląd, Obsługa, Treści albo Newsletter (`admin_roles`). Zaproszenie wysyła funkcja `admin-invite` (Netlify TMC Studio, `POSTMARK_SERVER_TOKEN`); link działa 7 dni, raz i tylko dla zaproszonego, potwierdzonego adresu. Baza przechowuje wyłącznie skrót tokenu. Zabranie dostępu działa od następnego zapytania. Osoba bez konta loguje się przez Google albo najpierw zakłada konto w TMC Studio.

## Ręczne Pro i Kluby

Właściciel i rola Obsługa mogą nadać Pro na 30, 90 lub 365 dni z podanym powodem. `profiles.subscription_tier` pozostaje planem, który czyta aplikacja; to, co zapisał webhook Stripe, jest pamiętane w `admin_base_tiers`, więc nadane Pro przeżywa zdarzenia Stripe, a po wygaśnięciu (sprawdzane co 5 minut przez `service-check`) wraca własny plan. Dla klubów: liczba miejsc (domyślnie 5) i nadany dostęp Zespół; limit sprawdza także zaproszenie ze Studio.

Zakładanie klubu i zaproszenia z panelu (funkcja `admin-clubs`, Postmark): gdy opiekun ma już konto, klub powstaje od razu; gdy nie ma, powstaje po przyjęciu zaproszenia na `/invite`. Czekające zaproszenie zajmuje miejsce.

## Newsletter

Właściciel i rola Newsletter piszą i wysyłają; Podgląd tylko czyta. Adresy dostają wyłącznie zapisy potwierdzone i niewypisane, sprawdzane przy tworzeniu listy i drugi raz tuż przed wysłaniem. Jeden adres dostaje daną wiadomość najwyżej raz: partia oznaczona jako wysyłana nie jest ponawiana. „Próbna” idzie tylko na adres zalogowanej osoby.

Wysyłka do ludzi jest wyłączona, dopóki w Netlify TMC Studio nie ma `POSTMARK_BROADCAST_STREAM` (identyfikator strumienia Broadcast w Postmarku). Link i nagłówek wypisu obsługuje Postmark; adres, który wypisał się tam, jest przy następnej wysyłce oznaczany jako wypisany także w bazie. Treść zgody przy zapisie powinien przed pierwszą wysyłką sprawdzić prawnik.

## Publikacja

Właściciel klika „Opublikuj” pod paskiem zapisu. Szkic bez tego kliknięcia jest prywatny. Redaktorzy tylko zapisują szkice.

1. Uzupełnij wymagane pola po polsku i narysuj diagram. Panel wypisuje, czego jeszcze brakuje.
2. „Opublikuj” zapisuje szkic i wysyła go do funkcji `netlify/functions/admin-publish.ts` na tmcstudio.app. Baza sprawdza właściciela i rewizję (`admin_begin_publish`) i nadaje stały kod od 501 (`R-501`, `A-501`, `D-501`). Niższe kody należą do arkuszy, a 9xx do przykładów.
3. Funkcja zapisuje ćwiczenie tym samym kodem co importer (`scripts/content/database.ts`) i uruchamia przebudowę jednej strony. Panel sprawdza mapę strony i pokazuje link, gdy nowa wersja jest widoczna.
4. „Opublikuj zmiany” podmienia wersję na stronie, adres zostaje ten sam. „Zdejmij ze strony” ukrywa ćwiczenie, a szkic i kod zostają.
5. „Usuń szkic” (`admin_delete_draft`) usuwa szkic, którego nie ma na stronie, razem z ukrytym ćwiczeniem. Baza odmawia, gdy ćwiczenie jest na stronie, zapisał je trener albo jest w planie lub kolekcji.

Funkcja wymaga w projekcie Netlify TMC Studio zmiennych `NETLIFY_BUILD_HOOK_RONDO`, `NETLIFY_BUILD_HOOK_AUTY` i `NETLIFY_BUILD_HOOK_DEFENSO`. Bez nich treść się zapisze, ale strona się nie odświeży i panel to pokaże.

Piszesz po polsku. „Opublikuj” najpierw tłumaczy na angielski i hiszpański to, czego jeszcze brakuje, i sprawdza każdy nowy tekst drugi raz (`netlify/functions/admin-translate.ts`, DeepSeek przez OpenRouter, klucz `panel_openrouter_api_key` w Vault). „Przetłumacz na EN i ES” robi to samo bez publikowania. Słownictwo piłkarskie PL–EN–ES jest w `netlify/functions/_footballTerms.ts`; złe słowo poprawia się tam raz dla wszystkich ćwiczeń. Teksty są na dole formularza i można je poprawić; ręczna poprawka zostaje, dopóki nie zmienisz polskiego tekstu. Gdy tłumacz nie działa, panel pyta, czy opublikować tylko po polsku. Język pojawia się na stronie, gdy ma wszystko, co jest po polsku; dopóki czegoś brakuje, strony w tym języku nie ma. Wyczyszczenie tytułu w opublikowanym języku nie usuwa go ze strony. Tłumaczenia można też dodać przez [importer](../../scripts/content/README.md).
