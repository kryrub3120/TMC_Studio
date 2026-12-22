# TMC Admin — publikacja szkiców i wersji (ADM-21)

> **Wdrożone 2026-12-22 w prostszej wersji** (jedno ćwiczenie naraz, właściciel, wersja polska): opis w
> `apps/admin/README.md`, sekcja „Publikacja”. Poniższy plan paczek, historii i wycofywania wersji
> nie jest zrobiony.

Status: **plan integracji, bez zmian runtime** (2026-12-21). Ten plik opisuje, jak moduły TMC Admin
(`apps/admin/src`) mają publikować szkice przez obecny importer treści, jak obsłużyć tłumaczenia PL/EN/ES,
publikację wielu wpisów naraz, prywatność Premium, awarię builda i rollback. Implementacja idzie osobnymi
PR-ami według sekcji 8 i 9.

Zakres TMC Admin w tym temacie: moduły React TS w `apps/admin/src`, UI wyłącznie na React, `@tmc/core`
i `@tmc/board-svg`, style modułu w osobnym pliku CSS, własne teksty PL/EN/ES w module. Wspólny kontrakt
`Draft` i `Lang` powstaje w `apps/admin/src/types.ts` (tworzy go shell); moduły importują **wyłącznie typy**
przez `import type { Draft, Lang } from './types'` i nie tworzą atrap brakujących plików.

## 1. Zasada nadrzędna

Jeden edytor prawdy o publikacji: **obecny importer** (`scripts/content/` + `packages/content`). TMC Admin
nigdy nie zapisuje bezpośrednio do `drills`, `rondo_details`, `throwin_details`, `drill_translations`,
`drill_contents`, `drill_assets` ani `content-thumbs`. Admin zbiera szkice, pokazuje walidację i wysyła
paczkę publikacji; walidację, mapowanie, render diagramów i zapis wykonuje ten sam kod, co dziś obsługuje
CSV z arkuszy.

Dzięki temu publikacja z admina odziedziczy istniejące niezmienniki: `validateBoardDocument`, blokadę sluga
po pierwszej publikacji, `is_complete` liczone z brakujących pól, ukrywanie wpisu przed podmianą treści
Free → Premium, miniaturę Premium „tylko ustawienie” i `published_at` ustawiane przy pierwszym `ready`.

## 2. Stan obecny, na którym bazuje plan

| Plik                                                                       | Co dziś robi                                                                                                                                                                                                                                                                           | Wniosek dla admina                                                                                                                                                                                                       |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `scripts/content/import.ts`                                                | CLI: `--file`, `--report`, `--dry-run`, `--apply`, `--reslug`, `--translations`. Przy `--apply` najpierw planuje wszystkie wiersze, przerywa przy błędach walidacji, potem zapisuje kolejno i na końcu woła `triggerBuilds()` (`NETLIFY_BUILD_HOOK_RONDO`, `NETLIFY_BUILD_HOOK_AUTY`). | Admin nie może wołać hooków sam. Potrzebny jest wariant paczkowy, który współdzieli `planRow`, `applyRow` i walidację, ale zapisuje całą paczkę atomowo.                                                                 |
| `scripts/content/database.ts`                                              | `planRow()` liczy zmiany, slugi, miniatury i `is_complete`; `applyRow()` tworzy nowy rekord jako `draft`, upsertuje zależności i ostatni zapisuje rodzica. Przy Free → Premium najpierw ukrywa wpis i usuwa pliki `free-*`. Slug jest stały po `published_at`.                         | Zapis wielopozycyjny jest dziś sekwencyjny (błąd w środku zostawia stan częściowy). Usuwanie obrazów `free-*` blokuje prosty rollback. Trzeba dodać transakcyjny zapis paczki, snapshoty i odroczenie kasowania obrazów. |
| `scripts/content/input.ts`                                                 | Czyta `content/translations` i dodatkowe katalogi `--translations` (późniejsze nadpisują pola). `localizedDrill()` liczy `is_complete`, zachowuje wcześniejsze tłumaczenie Premium, gdy brak pliku, i nie kopiuje treści Premium do `summary`.                                         | Admin musi użyć tej samej funkcji dla tłumaczeń z paczki. Repozytorium jest publiczne: szkice Premium i ich tłumaczenia nie mogą trafić do `content/translations`.                                                       |
| `packages/content/src/translations.ts`, `sheet-row.ts`                     | Walidacja plików tłumaczeń, `missingTranslationFields`, `createSlug`, mapowanie statusów i dostępów, wymagania dla `ready`.                                                                                                                                                            | Jedno źródło reguł pól wymaganych. Admin nie powiela listy w JS UI; dostaje kody błędów z serwera.                                                                                                                       |
| `packages/site-kit/scripts/drill-pages.mjs`, `library-index.mjs`           | Strony i indeksy powstają tylko dla `status = ready`, `published_at <= now()` i `drill_translations.is_complete = true`. Darmowe treści trafiają do HTML, Premium tylko zajawka.                                                                                                       | Publikacja musi kończyć się gotowymi wszystkimi zależnościami; zmiana statusu/dostępu jest widoczna dopiero po buildzie.                                                                                                 |
| `scripts/check-premium-leak.mjs`, `.github/workflows/production-smoke.yml` | Straż po deployu: jako anon pyta REST o `drill_contents`/`drill_assets` ćwiczeń Premium i skanuje HTML stron Premium z sitemap.                                                                                                                                                        | To jest bramka akceptacji po publikacji Premium; rollback uruchamia się też po jej czerwonym wyniku.                                                                                                                     |
| `.github/workflows/content-import.yml`, `deploy-migrations.yml`            | Import ręczny przez `workflow_dispatch` na `main`, concurrency `content-import`; migracje tylko plikami i workflow po merge.                                                                                                                                                           | Paczkowa publikacja dostaje własny workflow z concurrency `content-publish`. Zmiany schematu idą osobną migracją koordynatora.                                                                                           |

Obecny schemat (`supabase/migrations/20261210220000_add_content_library.sql`) ma `drills.status` (`draft`,
`in_progress`, `ready`, `archived`), `drills.published_at`, `drills.access` i tabele treści. **Nie ma**
rewizji szkicu ani historii publikacji — dlatego rollback wymaga snapshotu (sekcja 7).

## 3. Przepływ publikacji z admina

```
apps/admin/src (szkice, wybór wpisów, język)
        │  JSON paczki (bez bezpośredniego zapisu do tabel treści)
        ▼
admin-publish (Netlify Function, sesja + allowlista admina, service_role tylko po stronie serwera)
        │  zapis prywatnej paczki: content_publish_batches + content_publish_items
        ▼
GitHub Actions: content-publish.yml (workflow_dispatch na main, concurrency content-publish)
        │  pnpm content:publish --batch <id>
        ▼
scripts/content/publish-drafts.ts
  1. plan: draftPayload.ts + packages/content + planRow() dla każdej pozycji
  2. walidacja całej paczki (błąd = zero zapisów)
  3. snapshot stanu sprzed publikacji (per kod)
  4. transakcyjny zapis paczki (RPC, service_role)
  5. trigger buildów tylko bibliotek, których dotyczy paczka
  6. próbkowanie live (check-publish-live.ts) → published / build_failed
        │
        └─ rollback: pnpm content:publish --rollback <batchId> (snapshot → DB → build → probe)
```

### 3.1. Kontrakt `Draft` a model importu

`Draft` (z `apps/admin/src/types.ts`) jest szkicem redakcyjnym, a nie kompletnym rekordem `drills`.
Mapowanie w `scripts/content/draftPayload.ts` (Node, importuje `@tmc/content`; UI nie może importować
`@tmc/content` przez limit zależności):

| Pole `Draft`                                           | Cel w bazie / imporcie                                                        | Reguła                                                                                                                                                                                                                                                  |
| ------------------------------------------------------ | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                                                   | klucz szkicu, nie jest kodem ćwiczenia                                        | Pierwsza publikacja przypisuje niezmienny `code` (`R-\d{3}` / `A-\d{3}`) w prywatnej tabeli `content_draft_codes`; kolejne publikacje tego `draft_id` używają tego samego kodu. Brak/duplikat/kolizja kodu = błąd paczki. `code` nigdy się nie zmienia. |
| `kind`                                                 | `drills.library`                                                              | `rondo` → `rondo`, `throwin` → `throwin`. Zmiana `kind` po pierwszej publikacji = błąd.                                                                                                                                                                 |
| `revision`                                             | `content_publish_items.draft_revision`                                        | Optymistyczna blokada: publikujemy tylko rewizję bieżącą (`current_revision` szkicu); starsza rewizja = konflikt 409 bez zapisu. Powtórna publikacja tej samej rewizji jest idempotentna.                                                               |
| `title`, `description`                                 | `drill_translations.title`, `drill_contents.description` w języku szkicu      | Jeden szkic = jedna wersja językowa; paczka zbiera wersje `pl`/`en`/`es` tego samego `draft_id` i `revision`. `Lang` jest z `types.ts`.                                                                                                                 |
| `steps`                                                | `drill_contents.steps` (`[{n, body}]`)                                        | Zachowuje numerację `n = 1..N`; puste kroki odrzucane.                                                                                                                                                                                                  |
| `coaching`, `mistakes`, `easier`, `harder`, `variants` | `coaching_points`, `mistakes`, `easier`, `harder`, `variants`                 | Te same listy, bez pustych pozycji.                                                                                                                                                                                                                     |
| `players`                                              | `rondo_details.players` (2–30) lub `throwin_details.players_in_action` (1–11) | Parsowane jako liczba całkowita z zakresu; poza zakresem = błąd pola.                                                                                                                                                                                   |
| `zone`                                                 | `throwin_details.zone`                                                        | Kod słownika z `dictionary_terms` (`list = 'zone'`), nie etykieta PL. Dla `rondo` musi być puste; dla `throwin` wymagane, chyba że rekord istnieje i `zone` nie jest edytowane.                                                                         |
| `access`                                               | `drills.access`                                                               | `free`/`premium`. Zmiana Free → Premium ma osobną ścieżkę dwufazową (sekcja 6).                                                                                                                                                                         |
| `projectId`                                            | `drill_assets.source_project_id`, dokument kopiowany z `projects.document`    | Priorytet, gdy podany. Walidacja UUID/linku jak `projectId()` w `scripts/content/input.ts`.                                                                                                                                                             |
| `board`                                                | `drill_assets.board_document`                                                 | Używany, gdy brak `projectId` (albo projekt nie istnieje w bazie). Zawsze przechodzi `validateBoardDocument` z `@tmc/core`. Premium board nigdy nie trafia do pliku w repo; trafia wyłącznie do prywatnej paczki/pola JSONB.                            |

Pola spoza `Draft`, wymagane do `ready`: `main_goal`, `extra_goals`, `age_groups`, `level`, `innovation`,
`summary` (zajawka), opcjonalne SEO, a dla ronda `format`, `rondo_type`, `positional`, `field_shape`,
`work_min`/`rest_min`/`sets`; dla autu `side`, `solution_type`, `throw_direction`. Reguła:

- **wpis istniejący** — pobierz stan z bazy i zachowaj pola, których szkic nie edytuje; paczka nadpisuje
  tylko pola obecne w szkicu;
- **wpis nowy** — wymagaj kompletnego zestawu w metadanych paczki; brak = pozycja zablokowana z listą kodów
  pól (komunikaty PL/EN/ES w module `apps/admin/src/publish/messages.ts`). Nie wolno wymyślać domyślnych
  celów, wieku ani poziomu.

Dodatkowe reguły mapowania:

- **Slug** — liczony przez `createSlug` / `localizedDrill`; po pierwszym `ready` (`published_at` niepuste)
  jest stały. Zmiana tytułu nie zmienia sluga. Zmiana adresu tylko jawną akcją „Zmień adres” (odpowiednik
  `--reslug`) z potwierdzeniem i wpisem do `drill_slug_aliases`; kolizja sluga lub aliasu blokuje całą paczkę.
- **Status** — admin wysyła akcję `publish` (→ `ready`), `unpublish` (→ `draft`, treść zostaje) albo
  `archive` (→ `archived`). `ready` wymaga przejścia walidacji jak w `parseDrillRow` + kompletnych zależności.
- **Diagram** — `planRow()` dostaje nowy parametr `boardOverride?: BoardDocument` (z paczki). Jeśli jest
  `projectId`, dokument jest kopiowany z projektu przy publikacji; jeśli dodatkowo `board` różni się
  od projektu, paczka zwraca ostrzeżenie, a źródłem prawdy jest projekt. Miniatura i OG renderowane jak dziś
  (`renderBoardSvg` / `renderBoardOgPng`, `setupOnly` dla Premium).

### 3.2. Transport i dane prywatne

- Nowa migracja koordynatora `supabase/migrations/<timestamp>_content_publish_batches.sql` tworzy prywatne
  tabele `content_publish_batches`, `content_publish_items`, `content_publish_snapshots`,
  `content_draft_codes` oraz funkcję RPC `apply_content_publish_batch(p_payload jsonb)`.
- Tabele nie mają polityk dla `anon`/`authenticated` (dostęp wyłącznie `service_role`, jak `drill_editorial`
  i `subscribers`). RPC: `SECURITY DEFINER`, `SET search_path = ''`, `REVOKE ALL ... FROM PUBLIC, anon,
authenticated`, `GRANT EXECUTE ... TO service_role`, jawna kontrola roli wywołującego (CLAUDE.md, pkt 2).
- `netlify/functions/admin-publish.ts` (zadanie koordynatora; DeepSeek nie rusza funkcji) przyjmuje paczkę
  z sesją użytkownika, sprawdza allowlistę adminów i zapisuje paczkę kluczem `service_role` tylko po stronie
  serwera. Odpowiedź zawiera `batchId`; UI nigdy nie widzi klucza ani treści innych szkiców.
- CLI `scripts/content/publish-drafts.ts` czyta paczkę z prywatnych tabel (`--batch <uuid>`) albo z pliku
  lokalnego w `.gitignore` (`--file`, tryb developerski) i wymaga `SUPABASE_URL` +
  `SUPABASE_SERVICE_ROLE_KEY` jak obecny importer. `pnpm content:publish` w `package.json`.
- Treści szkiców, tłumaczenia Premium, diagramy i komunikaty błędów z polami treści **nie są** logowane do
  Actions, Sentry ani odpowiedzi HTTP. Log zawiera `batchId`, `code`, kody błędów i liczniki.

## 4. Tłumaczenia PL/EN/ES

- Reguły pól i kompletności pozostają w `packages/content/src/translations.ts`
  (`validateTranslationFile`, `missingTranslationFields`) i `scripts/content/input.ts` (`localizedDrill`).
  Paczka przekazuje surowe wersje językowe; serwer składa je i liczy `is_complete` tak samo jak import CSV.
- Minimalny wymóg: `ready` wymaga kompletnego PL (tytuł, opis). EN/ES są publikowane tylko dla języków z
  `is_complete = true`; niekompletny język nie tworzy strony ani wpisu `hreflang` (obecne zachowanie
  `prerender` i `drill-pages`).
- Brak wersji EN/ES w paczce dla istniejącego wpisu = **zachowaj** dotychczasowe wiersze
  `drill_translations`/`drill_contents` i przelicz `is_complete` z zachowanymi polami. Nie usuwaj
  opublikowanego języka bez przyszłej akcji `unpublish_language` (poza zakresem v1).
- Listy tłumaczeń: długości list i numeracja kroków/role muszą zgadzać się z PL; `missingTranslationFields`
  zwraca różnice jako błędy/ostrzeżenia. Przy `ready` niekompletne tłumaczenie jest ostrzeżeniem (jak dziś
  w `planRow`), nie blokuje PL.
- **Premium:** pliki `{KOD}.{en,es}.json` dla ćwiczeń Premium nie trafiają do `content/translations`
  (repozytorium publiczne). Admin trzyma je w paczce/prywatnym magazynie; opcjonalny import z katalogu
  `--translations` zostaje dla pracy lokalnej Krystiana. Darmowe tłumaczenia mogą nadal trafiać do repo
  osobnym PR, ale publikacja z admina nie wymaga commita.
- Nowe teksty UI modułu admina (etykiety, błędy walidacji, potwierdzenia, statusy builda) są w
  `apps/admin/src/publish/messages.ts` z trzema zestawami `pl`/`en`/`es`; test sprawdza równość kluczy.
  Nie dodajemy ich do `packages/ui/src/locales` (poza zależnościami admina).

## 5. Publikacja wielu wpisów

Tryb paczkowy `scripts/content/publish-drafts.ts`:

1. **Planowanie bez zapisu.** Dla wszystkich pozycji paczki: adapter → `planRow()` (z nowym parametrem
   `boardOverride`) → walidacja słowników, wymaganych pól `ready`, slugów i aliasów. Duplikat kodu w paczce,
   zajęty slug, konflikt rewizji lub jakikolwiek błąd = cała paczka `failed`, zero zapisów w bazie.
2. **Kolejność deterministyczna.** Najpierw pozycje `unpublish`/`archive` i Free → Premium faza A, potem
   pozostałe. Kolejność zapisu nie może zmieniać wyniku planu (sortowanie po `library, code`).
3. **Snapshot.** Dla każdego kodu zapisz kompletny stan sprzed zmiany: wiersz `drills` (ze `status`,
   `access`, `published_at`, `thumb_path`), `rondo_details`/`throwin_details`, `drill_editorial`,
   wszystkie `drill_translations` i `drill_contents`, `drill_assets`, listę `drill_slug_aliases` oraz
   używane obiekty Storage. Snapshot trafia do `content_publish_snapshots` (JSONB, `service_role`).
4. **Zapis transakcyjny.** Zamiast pętli `applyRow()` po REST, `publish-drafts.ts` woła jedno RPC
   `apply_content_publish_batch`, które w jednej transakcji Postgresa wykonuje insert/upsert/update dla
   wszystkich pozycji. Błąd SQL = rollback transakcji, paczka `failed`, zero zmian. Dla pojedynczego wpisu
   obecny `applyRow` może pozostać adapterem na to samo RPC, żeby scalić logikę zamiast ją duplikować.
5. **Po zapisie:** ustaw paczkę na `awaiting_build`, zapisz listę bibliotek do przebudowy i wywołaj
   odpowiednie hooki (`NETLIFY_BUILD_HOOK_RONDO`/`NETLIFY_BUILD_HOOK_AUTY`). Jeśli hooka brakuje, to jest
   błąd paczki tak jak dziś w `triggerBuilds()`.
6. **Potwierdzenie na żywo.** `scripts/content/check-publish-live.ts` (nowy, tylko publiczny klucz `anon`)
   z backoffem sprawdza na obu domenach: nowe kody/slug pobranych wpisów są w sitemap/indeksie i dają HTML
   z oczekiwanym tytułem, `unpublish` zniknął z sitemap i daje 404, a dla Premium strona istnieje jako
   zajawka bez znaczników pełnej treści. Po sukcesie obu stron paczka `published`; timeout/negatywny wynik
   `build_failed` (sekcja 7).

**Widoczność wielu wpisów:** dzięki jednemu RPC wszystkie wiersze zmieniają stan razem; strona publiczna
i tak czyta dane dopiero przy buildzie, a SPA/REST widzi spójny stan (żadnych „połowicznie opublikowanych”
ćwiczeń). Równoległe publikacje blokuje concurrency `content-publish` w Actions oraz status
`applying`/`awaiting_build` paczki sprawdzany w RPC (druga paczka w tym samym czasie = błąd).

## 6. Prywatność Premium

- **Nigdy publicznie:** szkice Premium, pełna treść, diagramy i tłumaczenia nie są zapisywane w repo,
  `content/translations`, komentarzach PR ani plikach publicznych. Przebywają w prywatnych tabelach paczki
  (`service_role`) do momentu publikacji; po publikacji pełna treść siedzi w `drill_contents`/
  `drill_assets` za RLS (`has_library_access`).
- **Zajawka:** `summary` Premium musi być jawną zajawką z paczki albo dotychczasowego `drill_translations`;
  `localizedDrill` nigdy nie kopiuje opisu/instrukcji do `summary` (dziś awaryjnie bierze tylko `title`).
  Admin waliduje, że `summary` nie jest skopiowanym `description` (ostrzeżenie/blokada dla `premium`).
- **Miniatura/OG:** tylko ustawienie bez strzałek i kroków (`setupOnly: true`, `renderBoardSvg` /
  `renderBoardOgPng`), nazwa obiektu `{library}/{code}/premium-{hash}.svg|png`; obiekty `free-*` nigdy nie
  są publicznie linkowane z wpisu Premium.
- **Free → Premium musi być dwufazowe** (dziś `applyRow()` ukrywa wpis i usuwa `free-*` od razu, ale stary
  deploy Netlify może jeszcze serwować darmowy HTML z pełną treścią):
  - **Faza A:** `status = 'draft'` (wpis znika z REST/RLS publicznego i z kolejnego buildu), trigger buildu,
    czekaj na potwierdzenie live (strony znikają z sitemap, adres daje 404/nie zawiera treści). Dopiero po
    potwierdzonym deployu przejdź do fazy B. Jeśli build A padnie, wpis zostaje ukryty — nie ma wycieku,
    paczka `blocked`.
  - **Faza B:** zmiana `access` na `premium`, podmiana treści na wersję Premium, miniatura `premium-*`,
    `status = 'ready'`, trigger buildu i probe. Starych `free-*` nie kasuj od razu (retencja 7 dni na
    rollback, sekcja 7); po fazie B i zielonym `check-premium-leak.mjs` dopiero GC.
- **Darmowe → Premium w paczce wielopozycyjnej:** pozycje z taką zmianą są wydzielane do fazy A i B w tej
  samej paczce; dopóki faza A wszystkich takich wpisów nie potwierdzi się na żywo, faza B nie startuje.
- Bramki po publikacji: `scripts/check-premium-leak.mjs` w `Production smoke test` (istniejący job
  **Premium content guard**), plus pgTAP, że `anon`/`authenticated` nie widzą wierszy tabel prywatnych i nie
  mogą wykonać RPC.

## 7. Awaria builda i rollback

### 7.1. Snapshot i retencja

- `content_publish_snapshots` przechowuje pełny stan sprzed publikacji per `(batch_id, code)` (sekcja 5.3).
- `applyRow()`/RPC **nie kasuje** starych plików Storage w trakcie podmiany (w tym `free-*`). Zapisuje
  nowe obiekty pod nową nazwą (hash treści), a stare zostają do zakończenia paczki + 7 dni. GC
  (`scripts/content/gc-thumbs.ts`, opcjonalnie w workflow) usuwa wyłącznie obiekty nieużywane przez żaden
  wpis (w tym `thumb_path` w snapshocie) po terminie retencji. Dzięki temu rollback przywraca sam
  `thumb_path` bez ponownego renderowania i bez wyścigu z buildem.

### 7.2. Rollback

`pnpm content:publish --rollback <batchId>` (lub `scripts/content/publish-drafts.ts --rollback`):

1. wymaga paczki w stanie `published`, `build_failed` albo `blocked` (po fazie A);
2. w jednej transakcji RPC przywraca z snapshotu: `drills` (w tym `status`, `access`, `published_at`,
   `thumb_path`), detale, `drill_translations`, `drill_contents`, `drill_assets`, `drill_editorial`;
   przywraca aliasy z snapshotu i usuwa aliasy dodane przez tę paczkę;
3. ustawia paczkę `rolled_back` z `rolled_back_by`, `rolled_back_at`, `reason`;
4. wywołuje buildy bibliotek dotkniętych paczką i probe live; dopiero potwierdzenie zmienia status na
   `rolled_back` (wcześniej `rolling_back`). Ponowne wywołanie jest idempotentne (no-op po potwierdzeniu);
5. nie przywraca plików już usuniętych przez GC (dlatego GC czeka 7 dni) i nie cofa zmian innych paczek
   opublikowanych później — jeśli taka paczka istnieje, rollback jest blokowany z komunikatem, żeby nie
   nadpisać nowszej treści (trzeba najpierw wycofać późniejsze paczki).

### 7.3. Macierz awarii

| Etap                                                        | Stan bazy                       | Strona publiczna                                                                                          | Reakcja                                                                                                                                                 |
| ----------------------------------------------------------- | ------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Planowanie/walidacja                                        | brak zapisów                    | bez zmian                                                                                                 | paczka `failed`, UI pokazuje błędy per pole/kod; popraw i wyślij nową paczkę                                                                            |
| Zapis transakcyjny RPC                                      | transakcja cofnięta, brak zmian | bez zmian                                                                                                 | paczka `failed`; log bez treści                                                                                                                         |
| Trigger hooka nieudany (0 lub 1 z 2)                        | zapis już jest                  | stare deploye nadal żyją                                                                                  | automatyczny rollback snapshotu + ponowny trigger obu hooków; jeśli i to padnie, paczka `failed` i alert operacyjny                                     |
| Build Netlify trwa/padł                                     | zapis jest, `awaiting_build`    | Netlify zostawia ostatni udany deploy na danej domenie                                                    | `check-publish-live` kończy się timeoutem/negatywnie → `build_failed`; admin pokazuje **Ponów build** (bez zmiany bazy) i **Wycofaj paczkę** (rollback) |
| Jedna domena wdrożona, druga nie                            | zapis jest                      | jedna nowa, druga stara                                                                                   | najpierw ponów build nieudanej strony; jeśli nadal pada → rollback całości (obie strony wracają do snapshotu)                                           |
| Faza A Free → Premium: build padł                           | wpis ukryty (`draft`)           | strony wpisu znikają po udanym deployu; przy nieudanym stary HTML nadal żyje, więc nie wolno przejść do B | paczka `blocked`; ponów build A albo rollback snapshotu; faza B dopiero po potwierdzeniu A                                                              |
| Straż Premium (`check-premium-leak`) czerwona po publikacji | zapis jest                      | wyciek                                                                                                    | natychmiast rollback paczki i rebuild; incydent do wyjaśnienia, dopiero potem ponowna publikacja                                                        |
| Admin/UI stracił połączenie                                 | job w Actions działa dalej      | jak wyżej                                                                                                 | UI odświeża status paczki z tabeli; nie ponawia zapisu                                                                                                  |

Nie stosujemy automatycznego „cichego” drugiego zapisu po błędzie częściowym: każdy rollback jest paczką
widoczną w historii i w logu Actions. Ponowny build po `build_failed` nie zmienia bazy i nie tworzy nowego
snapshotu.

## 8. Konkretne pliki

| Plik                                                          | Rola                                                                                                  | Kto / status                                           |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `docs/content-sites/ADMIN-PUBLISH.md`                         | ten plan                                                                                              | zrobione (dokumentacja, bez runtime)                   |
| `apps/admin/src/types.ts`                                     | kontrakt `Lang`, `Draft`                                                                              | shell (poza tym zadaniem; moduły tylko importują typy) |
| `apps/admin/src/publish/messages.ts`                          | teksty PL/EN/ES modułu                                                                                | nowy moduł admina                                      |
| `apps/admin/src/publish/publishPayload.ts`                    | budowa JSON paczki z `Draft` (bez `@tmc/content`, tylko typy i `validateBoardDocument` z `@tmc/core`) | nowy moduł admina                                      |
| `apps/admin/src/publish/PublishDialog.tsx`                    | wybór wpisów, walidacja wstępna, potwierdzenie, status paczki, przycisk rollback                      | nowy moduł admina                                      |
| `apps/admin/src/publish/publish.css`                          | style modułu, zwykły CSS                                                                              | nowy moduł admina                                      |
| `apps/admin/src/publish/publish.test.tsx`                     | testy UI i mapowania payloadu (vitest)                                                                | nowy moduł admina                                      |
| `scripts/content/publish-drafts.ts`                           | CLI paczki: `--batch`, `--file`, `--dry-run`, `--rollback`                                            | nowy (importer)                                        |
| `scripts/content/draftPayload.ts`                             | `Draft`/meta → `ParsedDrillRow` + tłumaczenia, walidacja, użycie `@tmc/content`                       | nowy (importer)                                        |
| `scripts/content/database.ts`                                 | eksport wspólnych funkcji planowania, `boardOverride`, snapshot, zapis przez RPC, retencja obrazów    | zmiana (importer)                                      |
| `scripts/content/import.ts`                                   | zachowanie CSV bez zmian; korzysta ze wspólnego zapisu                                                | zmiana minimalna                                       |
| `scripts/content/check-publish-live.ts`                       | probe live po publikacji/rollbacku                                                                    | nowy (importer)                                        |
| `scripts/content/publish.test.ts`                             | testy planowania, paczki, idempotencji, rollbacku                                                     | nowy                                                   |
| `scripts/content/import.test.ts`                              | regresja dotychczasowych zachowań importu CSV                                                         | istniejący                                             |
| `packages/content/src/translations.ts`                        | reguły tłumaczeń i `is_complete`                                                                      | bez zmian (używane ponownie)                           |
| `supabase/migrations/<timestamp>_content_publish_batches.sql` | prywatne tabele, `content_draft_codes`, RPC transakcyjne, uprawnienia                                 | koordynator, osobna migracja + zgoda właściciela       |
| `supabase/tests/database/content_publish_batches.test.sql`    | pgTAP: RLS prywatnych tabel, uprawnienia RPC, atomowość, rollback                                     | koordynator                                            |
| `.github/workflows/content-publish.yml`                       | `workflow_dispatch` na `main`, `concurrency: content-publish`, sekrety jak import + migracje          | nowy (koordynator)                                     |
| `netlify/functions/admin-publish.ts`                          | przyjęcie paczki z sesją admina, allowlista, zapis przez `service_role`                               | koordynator (poza zakresem DeepSeek)                   |
| `package.json`                                                | skrypt `content:publish`                                                                              | zmiana                                                 |
| `docs/content-sites/WORKFLOWS.md`                             | opis publikacji z admina i runbook rollbacku po wdrożeniu                                             | aktualizacja w PR implementacyjnym                     |

## 9. Kryteria odbioru

### 9.1. Testy i definicja gotowości

- `pnpm test` (w tym nowe `scripts/content/publish.test.ts` i testy modułu admina), `pnpm test:functions`,
  `pnpm typecheck`, `pnpm lint`, `pnpm build`.
- `pnpm test:db` po migracji: pgTAP przechodzi, advisor bezpieczeństwa bez nowych ostrzeżeń poza listą
  z `WORKFLOWS.md`.
- Nowy workflow `content-publish.yml`: `workflow_dispatch` z `batchId`, tylko `main`, concurrency,
  brak logowania treści; `pnpm content:import` (CSV) nadal przechodzi testy i zachowuje flagi.

### 9.2. Administracja i walidacja

- `Draft` z `apps/admin/src/types.ts` przyjmowany bez zmian kontraktu; UI nie importuje niczego poza React,
  `@tmc/core`, `@tmc/board-svg` i `./types`; style w `publish.css`.
- Testy adaptera: mapowanie wszystkich pól `Draft`, walidacja `players`/`zone`/`board`, brakujące pola dla
  nowego wpisu zwracają kody pól, istniejący wpis zachowuje pola spoza szkicu, `kind` i `code` niezmienne.
- Trzy języki w `messages.ts` mają identyczne klucze; test nie pozwala na brak tekstu ES.
- Slug: pierwsza publikacja tworzy slug, zmiana tytułu go nie zmienia, kolizja blokuje paczkę, jawny
  `--reslug`/„zmień adres” dopisuje alias i nie psuje przekierowania 301.

### 9.3. Tłumaczenia

- `is_complete` liczone przez `missingTranslationFields`; strona EN/ES powstaje tylko dla kompletnego
  języka; brak wersji w paczce zachowuje dotychczasowe wiersze, a nie zeruje `is_complete`.
- Premium: brak plików Premium w `content/translations` i w diffie repo po publikacji; `summary` Premium
  pochodzi z paczki lub jest samym tytułem, nigdy z opisu/kroków.

### 9.4. Publikacja wielu wpisów

- Paczka 10 pozycji (rondo i auty, free i premium, nowe i edytowane) planuje się w całości, zapisuje
  jednym RPC; symulowany błąd SQL w połowie listy nie pozostawia żadnego zmienionego wiersza.
- Duplikat kodu, zajęty slug, nieaktualna `revision`, brak wymaganego pola: paczka `failed`, zero zapisów.
- Po sukcesie: wszystkie wpisy widoczne w jednym buildzie; `check-publish-live` potwierdza obie domeny;
  ponowne wysłanie tej samej paczki/rewizji nie tworzy duplikatów ani nie zmienia `published_at`.
- Równoległa druga paczka jest odrzucana (DB/status + concurrency Actions).

### 9.5. Prywatność Premium

- pgTAP: `anon` i `authenticated` nie czytają `content_publish_*`/`content_draft_codes` i nie wykonują RPC
  paczki; `service_role` może.
- Po publikacji ćwiczenia Premium: REST jako anon zwraca puste `drill_contents`/`drill_assets`; HTML karty
  nie zawiera `board_document`, `coaching_points`, `"steps":`, `data-drill-steps`; `JSON-LD`
  `isAccessibleForFree` = `false`; miniatura i OG są wariantem „tylko ustawienie”; `check-premium-leak.mjs`
  zielony.
- Free → Premium: faza A znika z sitemap i daje 404 zanim faza B opublikuje zajawkę Premium; test
  symulujący nieudany build A nie przechodzi do fazy B; stary `free-*` jest niedostępny z linków wpisu i
  sprzątany dopiero po retencji.

### 9.6. Awaria builda i rollback

- Hook zwracający 500: baza wraca do snapshotu, paczka `failed`, zero zmian publicznych.
- `build_failed` po timeoucie/negatywnym probe: strona publiczna nadal serwuje poprzedni udany deploy;
  „Ponów build” nie zmienia bazy; „Wycofaj paczkę” przywraca wszystkie pola ze snapshotu (w tym `access`,
  `status`, `published_at`, `thumb_path`, aliasy) i wywołuje buildy obu dotkniętych bibliotek.
- Rollback jest idempotentny, ma wpis w paczce (`rolled_back_by`, czas, powód) i nie nadpisuje paczki
  opublikowanej później (blokada z komunikatem).
- Test E2E/scenariuszowy: publikacja → celowo zepsuty build → rollback → strona i REST wracają do stanu
  sprzed publikacji, `sitemap.xml` i indeksy się zgadzają.

## 10. Kolejność wdrożenia i poza zakresem

1. Migracja prywatnych tabel i RPC + pgTAP (koordynator, zgoda właściciela).
2. Wspólny zapis paczki w `scripts/content` (snapshot, `boardOverride`, RPC, retencja) + testy
   `scripts/content/publish.test.ts`; import CSV bez regresji.
3. CLI `content:publish --dry-run/--batch/--rollback`, `check-publish-live.ts`, workflow
   `content-publish.yml`, funkcja `admin-publish` (koordynator).
4. Moduł `apps/admin/src/publish/*`: payload, UI, teksty PL/EN/ES, style i testy.
5. Aktualizacja `docs/content-sites/WORKFLOWS.md` (przepływ publikacji, rollback, dwufazowa zmiana dostępu).

Poza zakresem tego dokumentu i bieżącego zadania: zmiany runtime, migracje, funkcje Netlify, kolumny
rewizji w tabelach publicznych oraz wszelkie zmiany w `content/translations` dla treści Premium.
