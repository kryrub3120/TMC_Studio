# Panel TMC Admin: opis do wdrożenia

Makieta (klikalna): https://claude.ai/artifact/RUpocgBQEuvWVQQoinQGvw, źródło obok w `docs/handoff/makiety/panel-admin/` (całość w `Main.dc.html`).
Stan kodu i bazy: 23.12.2026, `e9ac127`. Dane w makiecie są zmyślone. "Decyzja" = powiedział to Krystian. "Propozycja" = moja, można zmienić.
Kod jeszcze nie zaczęty. Produkcyjnej bazy, logowania i uprawnień nie ruszano.

## 1. Zakres

Decyzja: jeden panel, w którym widać i załatwia się wszystko: użytkownicy, newsletter, zespół, kluby, usługi, dane ze Stripe. Logowanie własnym hasłem albo kontem Google, możliwość dawania dostępu innym.
Rozbudowujemy `apps/admin` (admin.tmcstudio.app). Nie powstaje drugi panel.
Decyzja (23.12.2026): pulpit w opcji A, najpierw sprawy do załatwienia. Opcje B i C odpadają, w makiecie zostają tylko do wglądu.

## 2. Co jest dziś

Pominięte w publicznym repo. Przed pracą sprawdź stan w kodzie (`apps/admin`, migracje `admin_*`) i w bazie.

## 3. Skąd wziąć liczby

| Liczba | Źródło | Gotowe? |
| --- | --- | --- |
| Konta, nowe konta | `profiles.created_at` | Tak |
| Pierwsza tablica | najstarszy `projects.created_at` na osobę | Tak, bez tablic gości i kont, które usunęły projekty |
| Animacja | projekt z więcej niż jednym krokiem | Przybliżenie. Dokładnie dopiero po dodaniu daty pierwszej animacji |
| Aktywni | dziś tylko `last_sign_in_at`, czyli logowanie, nie używanie | **Nie zbieramy.** Dodać `last_seen_at`, zapis najwyżej raz dziennie |
| Płacący, przychód, próby, nieudane, zwroty, rezygnacje | API Stripe | Trzeba podłączyć odczyt |
| Skąd ktoś ma Pro (Stripe, ręcznie, klub) | nie ma | **Nie zbieramy.** Punkt 6 |
| Ruch na 4 stronach | Umami, tylko osoby ze zgodą | Dane są. Sprawdzić, czy plan Hobby daje klucz API |
| Ruch na tmcstudio.app | brak | **Nie zbieramy.** Pokazać "Jeszcze nie mierzymy", nie zero |
| Kliknięcia i wypisy z newslettera | brak | **Nie zbieramy.** Webhook Postmark przy wysyłkach |
| Zgoda na newsletter przy koncie | brak | **Nie zbieramy.** Osobne, niezaznaczone pole przy koncie |
| Historia działania usług | Sentry ma uptime tylko tmcstudio.app | **Nie zbieramy** dla reszty |

Przychód miesięczny = suma aktywnych planów, roczne dzielone przez 12, bez prób. EUR i USD pokazać osobno albo przeliczyć i tak podpisać. Brak danych to napis, nigdy zero.

## 4. Logowanie

1. `signInWithOAuth` (Google), `signInWithPassword`, "Nie pamiętam hasła" (`resetPasswordForEmail` + ekran nowego hasła) i link na e-mail jako zapas. Każda droga prowadzi do tego samego sprawdzenia `admin_access()`.
2. Panel nie zakłada kont. Rejestracja Google w panelu bez zaproszenia kończy się ekranem "Brak dostępu".
3. Drugi krok dla wszystkich: kod TOTP z Supabase MFA. Serwer sprawdza `auth.jwt() ->> 'aal' = 'aal2'` w `admin_is_owner()`, w sprawdzeniu ról i w każdej funkcji admina, nie tylko w interfejsie.
   Najpierw wdrożyć ekran włączania kodu, dopiero po włączeniu go przez właściciela wymagać aal2. Inaczej właściciel straci dostęp.
   Zapas po utracie telefonu: drugie urządzenie z kodem. Zachęcić do dodania od razu.
4. "Nie pytaj przez 30 dni" = zachowana sesja. Po wylogowaniu kod jest potrzebny znowu.
5. Komunikaty nie zdradzają, czy adres istnieje.
6. Passkey w Supabase jest eksperymentalny ([dokumentacja](https://supabase.com/docs/guides/auth/passkeys)). Dodać później.
7. CSP w `headers.txt`: czcionki tylko lokalnie. Adres powrotu panelu już jest w Supabase, potwierdzić go dla Google i zmiany hasła.
8. Adres logowania właściciela potwierdzić z Krystianem; sprawdzić, że to konto jest w `admin_owners`.

## 5. Zespół i role

| Rola | Pulpit | Użytkownicy, kluby | Płatności | Newsletter | Ćwiczenia | Zespół | Usługi |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Główny admin | tak | zmienia | podgląd | wysyła | publikuje | zmienia | tak |
| Podgląd | bez kwot | podgląd | nie | podgląd | podgląd | nie | tak |
| Obsługa | bez kwot | zmienia | nie | nie | nie | nie | nie |
| Treści | nie | nie | nie | nie | tworzy, oddaje do sprawdzenia | nie | nie |
| Newsletter | nie | nie | nie | wysyła | nie | nie | nie |

- Propozycja: nowa tabela `admin_roles` (osoba, rola, kto nadał, kiedy, kiedy zabrano). `admin_owners` i `admin_library_roles` zostają, "Treści" korzysta z drugiej.
- Zaproszenie: `admin_invitations` (hash tokenu, 7 dni, jeden raz, tylko dla wpisanego adresu). Projekt: `docs/content-sites/ADMIN-ACCESS.md`; tam jest 14 dni i role na bibliotekę, tu prościej.
- Zabranie dostępu działa od następnego zapytania. Główny admin nie może zabrać dostępu sobie.
- `admin_audit_log`: kto, co, u kogo, kiedy, powód. Tylko dopisywanie. Zapis w tej samej transakcji co zmiana. Bez treści tablic, haseł i tokenów.
- "Zobacz panel" pokazuje układ danej roli, nie loguje jako ta osoba.

## 6. Użytkownicy

- Lista ze stronicowaniem po stronie serwera (makieta pokazuje 10), szukanie, filtry z makiety. Karta osoby po prawej, na telefonie na całym ekranie.
- **Ręczne Pro nie może być zwykłą zmianą `subscription_tier`.** `syncCustomer` w `stripe-webhook.ts` nadpisuje ten plan każdej osobie, która ma lub miała subskrypcję Pro albo Zespół. Propozycja: tabela `access_grants` (osoba lub klub, plan, do kiedy, powód, kto) i wspólne wyliczanie: najwyższy z Stripe, nadanego i klubowego. Test: nadane Pro przeżywa zdarzenie Stripe i samo wygasa.
- Link do logowania wysyła serwer. Panel nigdy nie pokazuje ani nie ustawia cudzego hasła.
- "Wyloguj wszędzie" i "Zablokuj" tylko przez funkcję serwerową. Blokada nie anuluje płatności: panel ma to napisać i dać link do Stripe.
- Prywatność: tylko liczba tablic i daty. Żadnych tytułów, treści, nazwisk zawodników ani podglądu.

## 7. Kluby

- Decyzja: Krystian zarządza dostępami klubów w tym samym miejscu.
- Nowe pola klubu: liczba miejsc i dostęp do. Limit sprawdza serwer także przy zaproszeniach ze Studio, stała 5 zostaje wartością domyślną.
- `get_my_club_access()` uznaje klub także z nadanym dostępem, nie tylko z planem opiekuna.
- Dodanie osoby = zaproszenie, które ona przyjmuje. Czekające zaproszenie zajmuje miejsce, tak jak dziś.
- Klub z panelu: gdy opiekun nie ma konta, klub czeka na przyjęcie zaproszenia (dziś `organizations.owner_id` jest wymagane, więc trzymać go w zaproszeniu).
- Usunięcie osoby nie usuwa jej tablic. Opiekuna nie da się usunąć, tylko zmienić (`transfer_ownership`).
- Kończący się dostęp (7 dni) trafia do "Do załatwienia".

## 8. Płatności

- Tylko odczyt, tylko główny admin. Zwroty i zmiany w Stripe przez link.
- Funkcja Netlify z osobnym kluczem ograniczonym do odczytu (restricted key), nigdy klucz w przeglądarce. Wynik w pamięci na kilka minut, na ekranie godzina ostatniego odczytu.
- Gdy Stripe nie odpowiada: ostatnie znane liczby z godziną i komunikat.
- Osoby łączyć po `profiles.stripe_customer_id`.

## 9. Newsletter

- Propozycja: osobny strumień `broadcast` w Postmarku, bo konto i domena już są. Uruchomienie takiego strumienia i limit planu potwierdzić w panelu Postmark.
- Wysyłka: tylko `confirmed_at` ustawione i `unsubscribed_at` puste, sprawdzane drugi raz w chwili wysyłki. Każda grupa pokazuje, ile osób odpada przez brak zgody.
- Wypis jednym kliknięciem (`List-Unsubscribe`), próbna do siebie, drugie kliknięcie "Na pewno?" przed wysłaniem. Ponowienie nie wysyła drugi raz do tej samej osoby.
- Pokazujemy dotarło, kliknęło, wypisało się. Otwarć nie, bo programy pocztowe je zafałszowują.
- `subscribers.list` i `source_site` nie mają dziś Defensopedii ani TMC Studio w dozwolonych wartościach. Treść zgody do sprawdzenia przez prawnika.

## 10. Ćwiczenia

Formularz, rysowanie, zapis, konflikty wersji i publikacja zostają bez zmian (`Editor`, `BoardDialog`, `PublishPanel`, `useCloudDrafts`). Nowe: siatka z miniaturami prawdziwych diagramów, filtry stanu, stan "Do sprawdzenia". Niezapisany szkic musi przetrwać przejście do innego działu.

## 11. Usługi

- Cykliczna funkcja co 5 minut: 5 stron, logowanie i baza, webhook Stripe, Postmark, ostatnie przebudowy, Sentry. Wynik do tabeli `service_checks`, historia 90 dni.
- Panel nie pilnuje sam siebie: gdy padnie Supabase lub Netlify, panel też może nie działać. Alarm mailem zostawić zewnętrznej usłudze (Sentry uptime rozszerzyć na pozostałe strony, jeśli plan pozwala).
- Alarm po dwóch nieudanych próbach z rzędu, żeby nie dzwonić bez powodu.
- Kopie zapasowe: na Supabase Free automatycznych nie ma. Przejście na Pro jest na liście Krystiana.

## 12. Kolejność, każdy punkt osobny PR

1. Logowanie Google i hasłem, włączanie kodu, potem wymóg kodu. Dziennik zmian.
2. Nowe menu, Pulpit i Użytkownicy tylko do podglądu, `last_seen_at`.
3. Płatności ze Stripe i Usługi.
4. Zespół: role i zaproszenia.
5. Ręczne Pro i Kluby.
6. Newsletter.

Migracje tylko plikami, `SECURITY DEFINER` z `search_path`, `auth.uid()` i `REVOKE`, advisor po każdej.

## 13. Sprawdzenie

- pgTAP dla każdej roli i każdej funkcji: brak roli, zabrana rola, aal1, cudze zaproszenie, `anon`. Rola bez płatności nie dostaje kwot także w odpowiedzi serwera.
- Playwright: 320, 390, 834, 1280, 1440 px, jasny i ciemny, klawiatura. Pola dotykowe co najmniej 44 px.
- Teksty panelu w PL, EN i ES. Kolory i czcionki jak w `apps/admin/src/shell.css`; nagłówki Space Grotesk to propozycja.
