# TMC Admin — role, zaproszenia i dostęp (projekt)

Dokument projektowy dla przyszłego panelu **TMC Admin** (`apps/admin`). Opisuje docelowy model
uprawnień: role `owner` / `editor` / `publisher` / `moderator` **per biblioteka**, zaproszenia,
cofanie dostępu, odrębną społeczność, prywatne szkice i testy odmowy. To **plan, nie migracja**:
w tym zadaniu nie powstaje żaden SQL ani zmiana w runtime. Źródłem prawdy dla obecnego stanu są
`supabase/migrations/20261210220000_add_content_library.sql`, migracje organizacji z 2026-06-15
i `docs/content-sites/WORKFLOWS.md`.

## 1. Stan obecny (do czego się odnosimy)

| Obszar | Co jest w repo dziś | Wniosek dla TMC Admin |
| --- | --- | --- |
| Biblioteki | `drills.library` ∈ `rondo` \| `throwin`; osobne tabele `rondo_details`, `throwin_details`, `collections.library` | Uprawnienia redakcyjne muszą być **per biblioteka** (`rondo`, `throwin`), nie jedno globalne „admin”. |
| Ćwiczenia | `drills.status` ∈ `draft` \| `in_progress` \| `ready` \| `archived`, `published_at`; publiczne są tylko `ready` z `published_at <= now()` | Szkic = `draft`/`in_progress` bez publikacji. Dziś nie ma tabeli właściciela szkicu ani ról redakcyjnych. |
| Treść | `drill_translations` (`is_complete`), `drill_contents`, `drill_assets`, `drill_slug_aliases` | Edycja treści i diagramu to osobne zasoby; „szkic prywatny” musi obejmować wszystkie trzy warstwy. |
| Dane redakcyjne | `drill_editorial` (źródło, notatki, wiersz arkusza) — brak polityk, tylko `service_role` | W Adminie domyślnie nadal niewidoczne; dostęp tylko przez funkcję serwerową dla `owner` (nie przez klienta z kluczem anon). |
| Kolekcje | `collections`, `collection_translations`, `collection_items` | `publisher` publikuje ćwiczenia i kolekcje; `editor` przygotowuje szkice. |
| Import | `scripts/content/import.ts` działa jako `service_role`; `drill_editorial` i `subscribers` tylko `service_role` | Import zostaje poza Adminem; Admin nie dostaje klucza `service_role`. |
| Konta | `profiles`, Supabase Auth (Google + magic link), `entitlements` | Jedno konto TMC; rola redakcyjna to dodatek do konta, nie nowy typ użytkownika. |
| Organizacje (kluby) | `organizations`, `organization_members` (`owner`/`admin`/`coach`/`member`), `invitations` (wymaga `organization_id`, role tylko `admin`/`coach`/`member`, statusy do `declined`) | **Nie mieszać** ról klubowych z redakcyjnymi. Tabeli `invitations` nie da się użyć 1:1 dla Admina bez zmiany ograniczeń — potrzebny osobny typ zaproszenia. |
| RLS | `anon`/`authenticated` mają tylko `SELECT` na katalogu; zapisy do biblioteki dziś robi wyłącznie import (`service_role`) | Admin jako `authenticated` wymaga nowych polityk i funkcji `SECURITY DEFINER` zgodnych z `CLAUDE.md` (search_path, `auth.uid()`, `REVOKE`). |
| Społeczność | Brak tabel społeczności (komentarze, zgłoszenia, reakcje) | Odrębny moduł i odrębna rola; nie doklejać moderacji do ról treści. |
| Aplikacja | `apps/admin` jeszcze nie istnieje; kontrakt modułów: `apps/admin/src/*`, import `type` z `./types`, teksty PL/EN/ES w module | Admin ma czytać/pisać przez Supabase z sesją użytkownika; UI bez zależności poza React, `@tmc/core`, `@tmc/board-svg`. |

## 2. Role per biblioteka

Rola jest przyznawana **dla konkretnej biblioteki** (`rondo` albo `throwin`), opcjonalnie dla
społeczności (`community`) i — w przyszłości — sklepu. Jedna osoba może mieć różne role w różnych
bibliotekach (np. `editor` w Rondopedii, `moderator` w Throwinpedii). Brak roli = zwykły użytkownik,
nawet jeśli ma Pass albo konto Premium — dostęp redakcyjny **nigdy** nie wynika z `entitlements`
ani `profiles.subscription_tier`.

| Rola | Zakres | Co może | Czego nie może |
| --- | --- | --- | --- |
| `owner` | biblioteka (jeden aktywny `owner` na bibliotekę; właściciel produktu może wymusić zmianę) | wszystko w danej bibliotece: zapraszanie i cofanie `editor`/`publisher`/`moderator`, zmiana ról, publikacja, archiwizacja, podgląd wszystkich szkiców, odczyt danych redakcyjnych przez funkcję serwerową, przegląd dziennika zmian | edytować ról klubowych (`organization_members`), zarządzać płatnościami Stripe, usuwać kont innych użytkowników, sięgać do `subscribers` |
| `editor` | biblioteka | tworzyć i edytować **własne** szkice (`draft`, `in_progress`): treść PL/EN/ES, diagram, szczegóły; oznaczyć szkic jako gotowy do publikacji („do przeglądu”); komentować szkice udostępnione przez `owner` | publikować (`ready`), zmieniać `access`, usuwać opublikowanych ćwiczeń, widzieć cudze szkice bez udostępnienia, zarządzać rolami |
| `publisher` | biblioteka | przeglądać szkice zgłoszone do publikacji, publikować (`ready`, ustawiać `published_at`), zmieniać `access` `free`/`premium`, archiwizować (`archived`), cofać publikację do `draft`, zarządzać kolekcjami i kolejnością | edytować cudzych szkiców bez roli `editor` (może odesłać z uwagą), zapraszać/usuwać role, moderować społeczność |
| `moderator` | `community` (opcjonalnie powiązany z biblioteką) | przeglądać zgłoszenia i treści społeczności, ukrywać/usuwać komentarze i wpisy, blokować udział w społeczności, oznaczać sprawę jako rozwiązaną | dotykać `drills`, `drill_contents`, `drill_assets`, kolekcji, szkiców, ról ani zaproszeń; widzieć prywatnych szkiców |

Zasady ról:

- **Najmniejsze uprawnienie.** `editor` nie publikuje, `publisher` nie zaprasza, `moderator` nie
  edytuje treści. Jedna osoba może łączyć role (osobne wpisy), ale każda czynność sprawdza rolę
  wymaganą dla danej operacji.
- **`owner` per biblioteka.** Na start dwie biblioteki = dwóch właścicieli lub jedna osoba jako
  `owner` obu. Konto właściciela produktu (Krystian) ma zawsze możliwość nadania `owner` przez
  funkcję serwerową; w normalnej pracy `owner` może być tylko jeden na bibliotekę, żeby nie było
  sporów o „kto kogo usunął”.
- **Brak ról globalnych poza właścicielem produktu.** Rola `owner` biblioteki nie daje władzy nad
  drugą biblioteką ani nad sklepem.
- **Rozdzielenie od klubu.** `organization_members.role` dotyczy klubów TMC Studio i zostaje bez
  zmian; nowa tabela ról redakcyjnych jest niezależna i nie jest czytana przez polityki klubowe.

### Proponowane tabele (opis, nie SQL)

| Tabela (projekt) | Cel | Kluczowe pola | Dostęp |
| --- | --- | --- | --- |
| `admin_library_roles` | kto ma jaką rolę w jakiej bibliotece | `user_id`, `library` (`rondo`\|`throwin`), `role` (`owner`\|`editor`\|`publisher`), `granted_by`, `granted_at`, `revoked_at`, unikalność aktywnej roli `(user_id, library)` | `SELECT` tylko własnych wpisów i `owner` danej biblioteki; zapis wyłącznie przez funkcje `SECURITY DEFINER` |
| `admin_community_roles` | moderatorzy społeczności | `user_id`, `library` (albo `null` = cała społeczność), `role` = `moderator`/`community_owner`, `granted_by`, `revoked_at` | jak wyżej, osobne polityki |
| `admin_invitations` | zaproszenia do Admina | `email` (lowercase), `library`, `role`, `token_hash` (SHA-256, nigdy jawny token), `status` (`pending`\|`accepted`\|`revoked`\|`expired`\|`declined`), `invited_by`, `expires_at`, `accepted_at` | brak dostępu dla `anon`; `authenticated` widzi tylko własne zaproszenie po e-mailu; zarządza `owner` |
| `admin_drill_drafts` (albo kolumny na `drills`) | właściciel szkicu i widoczność | `drill_id`, `owner_user_id` (autor), `shared_with` (opcjonalnie), `submitted_at`, `submitted_by`, `review_note` | tylko autor, `owner` biblioteki i `publisher` po zgłoszeniu; nigdy `anon` |
| `admin_audit_log` | kto, co, kiedy | `actor_id`, `action`, `library`, `target_type`, `target_id`, `created_at`, metadane bez sekretów | odczyt tylko `owner`/właściciel produktu przez funkcję serwerową; zapis z triggerów/funkcji |

Wszystkie tabele: RLS włączone, `REVOKE ALL` z `anon` (poza świadomymi wyjątkami), brak grantów
`INSERT/UPDATE/DELETE` dla `authenticated` — zapis przez funkcje RPC `SECURITY DEFINER` z
`SET search_path = ''`, sprawdzeniem `auth.uid()` i jawnym `REVOKE ... FROM PUBLIC, anon`.
`service_role` nadal tylko w funkcjach Netlify i CI, nigdy we frontendzie Admina.

## 3. Prywatne szkice

Szkic to ćwiczenie (lub kolekcja) w `draft` / `in_progress`, które **nie jest publiczne** i nie
wycieka żadnym kanałem:

- **Widoczność.** Domyślnie szkic widzi tylko jego autor (`editor`, który go utworzył) oraz `owner`
  biblioteki. Inni `editor` widzą szkic dopiero po jawnym udostępnieniu. `publisher` widzi szkic
  dopiero po akcji „gotowe do publikacji” (status przejściowy `in_review` po stronie Admina,
  mapowany na `in_progress` w `drills.status`, dopóki nie ma nowej wartości statusu).
- **Prywatność treści.** Dopóki ćwiczenie nie jest opublikowane, `drill_translations`,
  `drill_contents`, `drill_assets` i `drill_slug_aliases` są niedostępne dla `anon` i zwykłych
  użytkowników (obecne polityki już to gwarantują przez `is_drill_public`), a w Adminie widzą je
  tylko osoby uprawnione do danego szkicu. Diagram (`board_document`) i `drill_editorial` nigdy nie
  trafiają do publicznego HTML ani do indeksu wyszukiwarki.
- **Autorstwo i przekazanie.** `owner` może przekazać szkic innemu `editor`owi; przekazanie jest
  wpisem w dzienniku zmian. Po cofnięciu roli `editor` jego szkice zostają w bibliotece, przechodzą
  pod opiekę `owner` (nie znikają i nie stają się publiczne).
- **Publikacja.** Tylko `publisher` lub `owner` ustawia `ready` i `published_at`; publikacja
  szkicu wymaga kompletu pól wymaganych przez import i `validateBoardDocument` (`@tmc/core`).
  Cofnięcie publikacji (`ready` → `draft`) chowa ćwiczenie z katalogu, ale zostawia stary slug i
  wpis w `drill_slug_aliases` do decyzji o przekierowaniu.
- **Brak podglądu publicznego.** Admin nie generuje publicznego linku „podgląd” bez tokenu;
  ewentualny podgląd dla recenzenta to podpisany, krótkotrwały link obsługiwany funkcją serwerową
  i tylko dla zalogowanych z rolą w danej bibliotece.

## 4. Zaproszenia

Zaproszenie tworzy wyłącznie `owner` biblioteki (albo właściciel produktu). Zaproszenie dotyczy
**jednej biblioteki i jednej roli** (`editor`, `publisher`, `moderator`); nadanie `owner` wymaga
właściciela produktu i jest osobną, świadomą operacją.

Przebieg:

1. `owner` podaje e-mail i rolę. System odrzuca e-mail już mający aktywną rolę w tej bibliotece
   (albo podmienia propozycję roli) i tworzy `pending` z tokenem losowym; w bazie zapisuje tylko
   `token_hash`, ważność 14 dni (jak w `invitations` dla klubów).
2. E-mail z linkiem wysyła funkcja Netlify przez Postmark (szablon w PL/EN/ES, nadawca
   `support@tacticsmadeclear.store`). Link prowadzi do strony akceptacji w `apps/admin`; token jest
   jednorazowy i wiązany z e-mailem zalogowanego konta (tak jak `accept_invitation` sprawdza
   e-mail). Nieprawidłowy/wygasły/użyty token = odmowa, bez ujawniania, czy konto istnieje.
3. Po akceptacji powstaje wpis roli, zaproszenie przechodzi w `accepted`, a `owner` widzi zmianę
   w podglądzie zespołu. Zaproszony może **odrzucić** (`declined`) — nie zużywa miejsca ani roli.
4. `owner` może **unieważnić** oczekujące zaproszenie (`revoked`) — token natychmiast przestaje
   działać; ponowne wysłanie tworzy nowe zaproszenie (stare zostaje w historii jako `revoked`).
5. Jedno oczekujące zaproszenie na `(biblioteka, e-mail)`; zmiana roli w oczekującym zaproszeniu =
   unieważnienie starego + nowe. Wszystkie operacje trafiają do `admin_audit_log` (bez tokenów).

Nie używamy istniejącej tabeli `invitations` klubowych: ma `organization_id NOT NULL` i ograniczenie
roli do `admin`/`coach`/`member`. Wspólne są wzorce (lowercase e-mail, hash tokenu, 14 dni, statusy,
akceptacja tylko na pasujący e-mail), nie tabela.

## 5. Cofanie i zmiana dostępu

- **Cofnięcie roli** = ustawienie `revoked_at` (miękko) i natychmiastowe odebranie uprawnień:
  każda funkcja RPC i polityka sprawdza aktywny wpis (`revoked_at IS NULL`), więc kolejne żądanie
  z tej samej sesji już nie przechodzi. Nie ma potrzeby wylogowywać użytkownika; sesja Supabase
  zostaje, ale rola przestaje działać w tej bibliotece.
- **Zmiana roli** (`editor` → `publisher`, `publisher` → `editor`) to nowy wpis + unieważnienie
  starego; uprawnienia liczą się od najnowszego aktywnego wpisu. `owner` może odebrać rolę każdemu
  poza ostatnim `owner` biblioteki.
- **Ostatni `owner`.** Nie można odebrać roli ani usunąć konta ostatniego `owner` biblioteki bez
  wskazania następcy (funkcja serwerowa odmawia kodem błędu; UI pokazuje komunikat PL/EN/ES).
  Właściciel produktu może wymusić zmianę po stronie serwera.
- **Samo-odejście.** `editor`/`publisher`/`moderator` może zrzec się roli; szkice przechodzą do
  `owner` (jak w §3), a wpis zostaje w historii.
- **Po cofnięciu:** użytkownik traci dostęp do szkiców, publikacji i ról danej biblioteki, ale
  nadal może być zwykłym czytelnikiem (Premium/Pass z `entitlements` działa bez zmian). Wpisy
  `saved_drills`, `training_plans` i `entitlements` nie są ruszane.
- **Konto usunięte** (`delete-account`): role i zaproszenia znikają kaskadowo po `profiles.id`,
  dziennik zmian zachowuje `actor_id` jako `NULL` (SET NULL) albo anonimowy identyfikator — bez
  prywatnych danych w logach.

## 6. Odrębna społeczność

Społeczność (komentarze pod ćwiczeniami, zgłoszenia, reakcje, zgoda na regulamin) to **osobny
moduł** z osobnymi tabelami i osobną rolą:

- **Odrębne role i polityki.** `moderator` nie dostaje żadnego uprawnienia do `drills` ani szkiców;
  `editor`/`publisher` nie widzą zgłoszeń ani moderacji, chyba że mają dodatkowo rolę `moderator`.
- **Odrębne dane.** Tabele społeczności (projekt: `community_posts`/`community_comments`,
  `community_reports`, `community_bans`) mają własne RLS: autor widzi i edytuje własne wpisy,
  wszyscy zalogowani czytają opublikowane, `moderator` widzi zgłoszenia i może ukryć/usunąć wpis
  (status `hidden`/`removed`), `owner` społeczności widzi wszystko. Zgłoszenia zawierają tylko
  identyfikatory treści i powód, bez kopiowania prywatnych danych.
- **Znacznik biblioteki.** Wpis społeczności może być przypisany do biblioteki (`rondo`/`throwin`)
  i dotyczyć tylko **opublikowanego** ćwiczenia (`ready`); nigdy szkicu. Moderator z zakresem
  jednej biblioteki nie widzi zgłoszeń drugiej (o ile nie ma roli w obu).
- **Blokada udziału.** Moderator może wyciszyć/zablokować konto w społeczności (`community_bans`)
  bez blokowania logowania, zakupów ani TMC Studio. Ban nie zmienia ról redakcyjnych.
- **Rozdzielenie od treści.** Usunięcie komentarza nie zmienia ćwiczenia; ukrycie ćwiczenia przez
  `publisher` nie usuwa komentarzy (stają się niedostępne przez politykę publiczną).
- **Moderacja a właściciel produktu.** Skargi na moderatora rozpatruje właściciel produktu;
  dziennik zmian społeczności jest odrębny od dziennika treści.

## 7. Testy odmowy

Testy mają charakter **pgTAP** w `supabase/tests/database` (uruchamiane `pnpm test:db` i w CI
„DB Tests”) oraz testów jednostkowych UI w module Admina (sprawdzenie, że niedozwolona akcja nie
jest nawet proponowana, a bezpośrednie wywołanie RPC kończy się odmową). Każdy przypadek odmowy
musi być sprawdzony po stronie bazy — ukrycie przycisku w UI nie jest zabezpieczeniem.

| Obszar | Przypadek odmowy (oczekiwany błąd/0 wierszy) |
| --- | --- |
| Zapis ról | `authenticated` bez roli nie może wstawić/zmienić/zmiękczyć wpisu w `admin_library_roles`; `editor`/`publisher`/`moderator` nie może zaprosić ani zmienić roli; `owner` biblioteki `rondo` nie może nadać roli w `throwin`. |
| `anon` | `anon` nie czyta `admin_library_roles`, `admin_invitations`, `admin_audit_log`, szkiców, `drill_editorial`; nie może wywołać RPC Admina (`REVOKE ... FROM PUBLIC, anon`). |
| Role per biblioteka | `editor` w `rondo` nie edytuje szkicu w `throwin`; `publisher` w `throwin` nie publikuje ani nie archiwizuje ronda; `owner` `rondo` nie widzi szkiców `throwin`. |
| Edycja i publikacja | `editor` nie ustawia `status = 'ready'`, nie zmienia `access` ani `published_at`; `publisher` nie zapisuje treści cudzego szkicu (poza decyzją o publikacji/odrzuceniu) i nie usuwa opublikowanego ćwiczenia bez `owner`; zwykły użytkownik z Pass nie zapisuje `drills` (brak grantów dla `authenticated` poza RPC). |
| Prywatne szkice | Inny `editor` nie czyta `drill_contents`/`drill_assets`/`drill_editorial` szkicu, którego nie udostępniono; `publisher` nie widzi szkicu przed zgłoszeniem; `anon` i Free nie widzą szkicu przez żadne zapytanie; `drill_editorial` pozostaje niedostępne dla `authenticated` (odczyt tylko funkcją serwerową dla `owner`). |
| Zaproszenia | Akceptacja tokenu z e-maila innego niż zalogowany → błąd; token wygasły, już użyty, unieważniony lub odrzucony → błąd; drugie `pending` na ten sam `(biblioteka, e-mail)` → konflikt; `editor` nie tworzy zaproszeń; zwykły użytkownik nie czyta cudzych zaproszeń. |
| Cofnięcie | Po `revoked_at` ta sama sesja `editor` traci prawo zapisu szkicu i odczytu szkiców; po cofnięciu `publisher` publikacja → błąd; cofnięcie nie usuwa `saved_drills`, `training_plans`, `entitlements` i nie blokuje logowania. |
| Ostatni `owner` | Odebranie roli jedynego `owner` biblioteki → błąd; właściciel produktu może wymusić zmianę tylko przez funkcję serwerową (wywołanie z klienta → odmowa). |
| Społeczność | `moderator` nie zapisuje `drills` ani szkiców; `editor`/`publisher` bez roli moderatora nie czytają `community_reports` ani nie ukrywają komentarzy; moderator `rondo` nie moderuje wpisów `throwin`; zbanowany użytkownik nie dodaje komentarzy, ale nadal ma dostęp do Premium/Pass i Studio; autor nie edytuje cudzego komentarza. |
| Integralność | `validateBoardDocument` odrzuca niepoprawny diagram przy publikacji (brak zapisu `ready`); funkcje Admina mają `search_path`, sprawdzają `auth.uid()` i nie są wykonywalne przez `anon`; advisor Supabase bez nowych ostrzeżeń poza opisanymi w `WORKFLOWS.md`. |

Testy UI (moduł Admina): brak przycisku „Opublikuj” dla `editor`, brak „Zaproś” dla `editor`/
`publisher`, brak wejścia do moderacji bez roli `moderator`, komunikaty odmowy i wygaśnięcia tokenu
w PL/EN/ES. Testy RPC i pgTAP są warunkiem wejścia każdej kolejnej migracji Admina.

## 8. Etapy wdrożenia (przyszłe zadania, poza tym dokumentem)

1. **A0 — model i migracja**: tabele ról, zaproszeń, właściciela szkicu i dziennika + funkcje RPC
   + RLS + pgTAP z tabeli §7 (osobny PR z migracją, zgoda właściciela, `pnpm test:db`, advisor).
2. **A1 — Admin read-only**: `apps/admin` (shell + moduły) czyta katalog i szkice wg ról, bez
   zapisu; testy UI i typów.
3. **A2 — edycja szkiców**: `editor` tworzy i edytuje szkice, `owner` zaprasza i cofa; e-maile
   zaproszeń przez Postmark (szablony PL/EN/ES).
4. **A3 — publikacja**: `publisher` publikuje/archiwizuje, kolekcje; przebudowa stron przez hooki
   Netlify jak przy imporcie.
5. **A4 — społeczność**: osobne tabele, moderacja, zgłoszenia, blokady; niezależne testy odmowy.

## 9. Decyzje do potwierdzenia przez Krystiana

- Czy `owner` ma być jeden na bibliotekę, czy dopuszczamy kilku (wtedy kto może odebrać ostatniemu)?
- Czy `publisher` może publikować bez akceptacji `owner` (proponuję: tak, z wpisem w dzienniku),
  czy publikacja wymaga dwóch par oczu?
- Czy społeczność startuje od razu z komentarzami, czy tylko zgłoszenia treści (mniejszy zakres RLS)?
- Czy moderator może działać w obu bibliotekach jedną rolą, czy zawsze per biblioteka?
- Czy dane `drill_editorial` mają być widoczne w Adminie dla `owner` (proponuję: tak, tylko przez
  funkcję serwerową), czy pozostają wyłącznie w imporcie?
