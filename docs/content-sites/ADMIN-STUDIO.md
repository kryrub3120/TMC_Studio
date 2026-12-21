# TMC Admin — rysunek z TMC Studio i szkic redakcyjny (ADM-21, bridge)

Projekt z 2026-12-21. Ten plik opisuje moduł `bridge` w `apps/admin/src` i przepływ
„narysuj w TMC Studio → zapisz do szkicu → przekaż redakcji”. Opis opiera się na
stanie kodu TMC Studio z `main` (`apps/web`, `packages/core`, `packages/board-svg`,
`supabase/migrations`, `scripts/content`). Dokument niczego nie wdraża: nie zmienia
kodu Studio ani bazy. Migracja z wariantu B (§5.3) idzie osobno, plikiem
w `supabase/migrations`, przez koordynatora i po „tak” Krystiana (`CLAUDE.md`).

## 1. Zakres

W zakresie:

- moduł React TS w `apps/admin/src/bridge/` (UI panelu, funkcje czyste, własne teksty
  PL/EN/ES, osobny plik CSS modułu, testy);
- odczyt prywatnego projektu Studio przez sesję użytkownika (RLS) i zapis kopii
  rysunku do `Draft` (kontrakt wspólny `./types`);
- przekazanie prywatnego projektu redakcji bez upubliczniania projektu;
- zachowanie otwartego projektu w Studio i otwartego szkicu w Adminie;
- rozstrzyganie konfliktów;
- testy i punkty integracji z pozostałymi modułami ADM-21.

Poza zakresem:

- zmiany w `supabase/migrations`, `netlify/functions`, płatnościach i auth (wariant B
  opisany jako kontrakt dla koordynatora);
- publikacja szkicu do `drills` (moduł `publish`), role i logowanie (moduły `roles`,
  `shell`), trwałość szkiców (moduł `storage`);
- zmiany w `packages/ui/src/locales` (teksty Admina są w module; teksty po stronie
  Studio, jeśli kiedyś dojdą nowe trasy, idą do `packages/ui/src/locales/{en,pl,es}.ts`);
- zależności UI poza `react`, `@tmc/core` i `@tmc/board-svg`.

## 2. Fakty z kodu TMC Studio

### 2.1 Projekt na tablicy

- Projekt to wiersz `public.projects`: `id uuid`, `user_id`, `name`, `description`,
  `document jsonb` (`BoardDocument` z `@tmc/core`), `thumbnail_url`, `is_public`,
  `version integer default 1`, `created_at`, `updated_at`. Trigger
  `projects_updated_at` (`BEFORE UPDATE`, funkcja `update_updated_at`) ustawia
  `updated_at = now()` przy każdym `UPDATE`.
- `document` to `BoardDocument` (`packages/core/src/types.ts`): `version`, `name`,
  `createdAt`, `updatedAt`, `projectType` (`graphic` | `exercise` | `session`),
  `description`, `exerciseDetails` (`sourceDrillCode`, `sourceGraphicProjectId`, …),
  `sessionPlanDetails`, `lastOpenedAt`, `currentStepIndex`, `steps[]`, `pitchConfig`
  i ustawienia boiska/drużyn.
- RLS na `projects` (stan po migracjach): `projects_select_own`
  (`user_id = auth.uid() OR is_public = true`), `projects_select_org_member`
  (`organization_id IS NOT NULL AND is_org_member(organization_id)`),
  `projects_insert_own`, `projects_update_own`, `projects_update_org_member`,
  `projects_delete_own`. Trigger `guard_project_ownership` nie pozwala zmienić
  `user_id`/`organization_id` komuś innemu niż właściciel.
- `project_shares` ma włączone RLS bez żadnych polityk (`20260209000000_...sql`),
  czyli domyślny zakaz. Nie projektujemy przepływu na `project_shares`.
- `projects.version` istnieje, ale aplikacja go nie używa: `updateProject`
  (`apps/web/src/lib/supabase.ts`) wysyła tylko `name`, `description`, `document`
  (i osobno folder/tagi/ulubione), a `saveToCloud` nie sprawdza ani nie podbija
  `version`. To nie jest licznik wersji do wykrywania konfliktów.
- `is_public = true` daje odczyt projektu każdemu zalogowanemu i gościowi
  (polityka `projects_select_own` obowiązuje role `public`/`authenticated`).
  Prywatny projekt nie może więc polegać na tajności linku.

### 2.2 Zapis i autosave

`apps/web/src/store/slices/documentSlice.ts`:

- `markDirty` podbija `changeSeq` i planuje autosave po 2 s (`scheduleAutoSave`).
- `saveDocument` składa dokument przez `withCurrentStepElements(document.steps, currentStepIndex, elements)`, stempluje `updatedAt` i zapisuje lokalną kopię
  (`saveToLocalStorage`, klucz `STORAGE_KEY = 'tmc-studio-board'`).
- `performAutoSave` zawsze zapisuje kopię lokalną, a przy zalogowanym koncie woła
  `saveToCloud('autosave')`. Status `unsaved`/`saved`/`error` liczy po `changeSeq`,
  nie po `updatedAt`. Miniatura jest generowana najwyżej raz na 30 s. `manualSave`
  (Cmd+S) robi to samo bez throttlingu.
- `saveToCloud` działa w kolejce `enqueueCloudWrite`; stan (`document`,
  `cloudProjectId`, `changeSeq`) czyta dopiero na początku zadania w kolejce.
  Dokument przechodzi `validateBoardDocument` (`packages/core/src/validation.ts`):
  błędy (`!validation.ok`) blokują zapis w chmurze i pokazują toast; kopia lokalna
  zostaje. Ostrzeżenia nie blokują zapisu (trafiają do monitoringu; komunikaty
  zawierają tylko ścieżki pól, bez treści użytkownika).
- Zapis robi `updateProject(targetProjectId, { name, description, document })`.
  Gdy wiersza nie widać (`PGRST116`), Studio tworzy nowy projekt (`createProject`)
  i zapisuje nowe `cloudProjectId` + `persistCloudProjectId(id, document.createdAt)`
  (klucz `tmc-studio-cloud-project`). Po odpowiedzi podmienia lokalny dokument tylko
  wtedy, gdy `state.document.updatedAt === document.updatedAt` (nie nadpisuje zmian
  zrobionych podczas zapisu).
- Błąd walidacji albo brak sieci zostawiają `isDirty = true` i kopię lokalną;
  nic nowego nie trafia do bazy.
- `saveToCloud`/`saveDocument` stemplują `updatedAt` przy każdym zapisie, także bez
  zmiany elementów. Samo `updatedAt` dokumentu nie dowodzi więc zmiany rysunku.

### 2.3 Otwieranie projektu

- `selectProject(id)` (`apps/web/src/hooks/useProjectsController.ts`): gdy jest
  otwarty projekt w chmurze i `isDirty`, robi `clearAutoSaveTimer()` i czeka na
  `saveToCloud()`, ale **nie sprawdza wyniku** `saveToCloud()`, po czym woła
  `loadFromCloud(id)`.
- `loadFromCloud(id)` czyta cały wiersz (`getProject`), ustawia `lastOpenedAt`,
  podmienia cały stan pojedynczego store (dokument, elementy, historię, krok 0,
  `cloudProjectId`), zapisuje kopię lokalną i kolejkuje
  `updateProject(projectId, { document: doc })`, żeby utrwalić `lastOpenedAt`.
- Wniosek: otwarcie projektu (także samo jego otwarcie) podbija
  `projects.updated_at`, a Store ma jeden otwarty dokument naraz. Każde wywołanie
  `loadFromCloud` zastępuje to, co użytkownik ma na tablicy.

### 2.4 Trasy importu w Studio

- `apps/web/public/_redirects` i `netlify.toml`: `/import/* → /spa.html` (200),
  `/board → /spa.html`, `/auth/* → /spa.html`; `/import/` jest w `robots.txt`.
- `parseContentImportPath` (`apps/web/src/lib/contentImport.ts`) zna wyłącznie
  `/import/drill/<KOD>` (`^[ra]-\d{3,4}$`) i `/import/plan/<uuid>`.
  `AppShell` obsługuje je przez `importContent` → `ProjectSeed` → `createProject`.
- **Nie istnieje** trasa `/import/draft/<id>` ani otwieranie projektu po UUID z URL
  (`?project=`). `AppShell` czyta z query tylko `upgrade`, `cycle`, `source`,
  `formation`, `settings`.
- `/import/drill/:code` czyta opublikowane `drills` + `drill_translations` +
  `drill_contents` + `drill_assets` i tworzy projekt `exercise` z
  `exerciseDetails.sourceDrillCode`; gość dostaje projekt lokalny, a limity
  `createProject` działają jak dotąd.

### 2.5 Import treści `drills` (istniejący precedens)

- `scripts/content/input.ts` → `projectId(value)` przyjmuje UUID albo link
  `https://tmcstudio.app/...` (także `www.tmcstudio.app`) z UUID w `?project=`,
  `?projectId=`, `?id=`, ostatnim segmencie ścieżki lub po `#`; inne originy
  odrzuca. Z tego formatu korzysta kolumna „Diagram” arkusza (albo
  `content/samples/boards/<KOD>.json`).
- `scripts/content/database.ts` czyta `projects.document` **kluczem `service_role`**
  (tylko skrypt/CI, nigdy frontend), waliduje `validateBoardDocument`, renderuje
  `renderBoardSvg(board, { library, setupOnly: premium, stepIndex: 0 })` +
  `renderBoardOgPng`, zapisuje `drill_assets.board_document`,
  `drill_assets.source_project_id` i miniatury w publicznym buckecie
  `content-thumbs`.
- `drills.status`: `draft` | `in_progress` | `ready` | `archived`; publicznie
  widoczne są tylko `ready` z `published_at <= now()`. `drill_editorial` ma brak
  polityk (tylko `service_role`).
- Ten precedens ustala format wymiany: zawsze `BoardDocument` po
  `validateBoardDocument`, a powiązanie z projektem to UUID w
  `drill_assets.source_project_id`.

## 3. Kontrakt wspólny i moduł bridge

`apps/admin/src/types.ts` tworzy wyłącznie `shell`. Moduł bridge importuje typy
i niczego nie definiuje ponownie; brakujących plików innych modułów nie tworzymy
jako atrap (dojdą przy integracji):

```ts
import type { BoardDocument } from "@tmc/core";
import type { Draft, Lang } from "./types";
```

W pamięci kontrakt `Draft` ma pola: `id`, `kind` (`rondo` | `throwin`), `revision`,
`title`, `description`, `players`, `zone`, `steps[]`, `coaching[]`, `mistakes[]`,
`easier[]`, `harder[]`, `variants[]`, `access` (`free` | `premium`), `projectId`,
`board` (`BoardDocument | null`). Bridge zmienia **wyłącznie** `board`, `projectId`
i `revision`; pozostałe pola należą do edytora redakcyjnego.

Proponowane pliki modułu (UI bez sieci i bez importu z `apps/web`):

```
apps/admin/src/bridge/
  StudioBridge.tsx        # panel „Rysunek z TMC Studio”
  useStudioBridge.ts      # stan: wczytywanie, błąd, konflikt, wybór źródła
  studioProject.ts        # funkcje czyste: link, walidacja, fingerprint, mapowanie
  studioHandoff.ts        # normalizacja kodu przekazania, walidacja kopii (wariant B)
  texts.ts                # Record<Lang, Messages> — PL, EN, ES w jednym module
  Bridge.module.css       # style modułu (zwykły CSS, prefiks bridge-)
  __tests__/studioProject.test.ts
  __tests__/studioHandoff.test.ts
  __tests__/bridge.contract.test.ts
```

Dostęp do danych jest wstrzykiwany przez `shell`/`storage` (adapter), bo UI nie ma
zależeć od klienta Supabase ani od `apps/web`:

```ts
export interface StudioProjectRow {
  id: string;
  name: string;
  description: string | null;
  document: unknown; // walidowane validateBoardDocument
  updatedAt: string; // projects.updated_at
  userId: string;
  isPublic: boolean;
}

/** Tylko odczyt (SELECT) wierszy widocznych przez RLS dla zalogowanego użytkownika. */
export interface StudioProjectSource {
  readProject(projectId: string): Promise<StudioProjectRow | null>;
  listProjects?(): Promise<
    Array<Pick<StudioProjectRow, "id" | "name" | "updatedAt">>
  >;
}

/** Wywołania RPC z wariantu B; brak = panel ukrywa przycisk „Przekaż redakcji”. */
export interface StudioHandoffSource {
  createHandoff(
    projectId: string,
    expiresInMinutes?: number,
  ): Promise<{ code: string; expiresAt: string }>;
  claimHandoff(
    code: string,
  ): Promise<StudioProjectRow & { projectId: string | null }>;
}

export interface DraftApplyResult {
  ok: boolean;
  draft?: Draft;
  conflict?: Draft; // aktualny szkic w storage, gdy expectedRevision się nie zgadza
}

export interface StudioBridgeProps {
  draft: Draft;
  lang: Lang;
  source: StudioProjectSource;
  handoff?: StudioHandoffSource;
  /** Zapisy wyłącznie przez storage (CAS na revision). */
  onApply: (next: Draft, expectedRevision: number) => Promise<DraftApplyResult>;
  onUnlinkProject?: (
    draft: Draft,
    expectedRevision: number,
  ) => Promise<DraftApplyResult>;
}
```

Adapter `StudioProjectSource` robi jedno `SELECT` z `projects` sesją użytkownika
(RLS decyduje: właściciel, członek klubu dla projektów organizacji, albo
`is_public`). Nie używa `service_role`, nie zapisuje `projects` i nie robi `INSERT`
do `project_shares`.

Funkcje czyste w `studioProject.ts` (bez Reacta i bez sieci):

| Funkcja                                          | Wejście → wyjście                                                          | Uwagi                                                                                                                                                                                                                              |
| ------------------------------------------------ | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `parseStudioProjectLink(value)`                  | tekst → `{ ok: true; projectId }` albo `{ ok: false }`                     | ta sama gramatyka co `projectId()` w `scripts/content/input.ts`: UUID lub link `https://tmcstudio.app/` z UUID w `project`, `projectId`, `id`, ostatnim segmencie ścieżki lub po `#`; UUID małymi literami; inne originy odrzucone |
| `validateStudioDocument(document)`               | `unknown` → `{ ok, errors, warnings, board? }`                             | woła `validateBoardDocument` z `@tmc/core`; `ok: false` blokuje zapis szkicu                                                                                                                                                       |
| `boardFingerprint(board)`                        | `BoardDocument` → `Promise<string>` (SHA-256)                              | kanoniczny JSON bez `lastOpenedAt` i bez `updatedAt` (patrz §6.1); `crypto.subtle`, bez nowych zależności                                                                                                                          |
| `snapshotFromProject(row)`                       | `StudioProjectRow` → `{ projectId, board, projectUpdatedAt, fingerprint }` | kopia przez `structuredClone` z pominiętym `lastOpenedAt`; nie mutuje wiersza                                                                                                                                                      |
| `draftAfterPull(draft, snapshot)`                | `Draft` + snapshot → `Draft`                                               | podmienia tylko `board`, `projectId`, `revision + 1`; teksty redakcyjne bez zmian                                                                                                                                                  |
| `classifyPull(draft, snapshot, remoteProjectId)` | wynik: `same`, `none`, `remote-newer`, `local-newer` albo `diverged`       | opis w §6.2; wynik służy tylko do treści dialogu, każdą zmianę zatwierdza użytkownik                                                                                                                                               |
| `normalizeHandoffCode(value)`                    | tekst → znormalizowany kod albo `null`                                     | wielkie litery, bez spacji i myślników, dozwolone `[A-Z2-9]`, długość 10; ten sam format po stronie RPC                                                                                                                            |

## 4. Przepływ główny: „Narysuj w TMC Studio i zapisz do szkicu”

### 4.1 Aktorzy i warunki wstępne

- **Rysownik**: właściciel projektu w TMC Studio (albo członek klubu dla projektu
  organizacji). Rysuje na tablicy w `apps/web`; Studio zapisuje projekt w chmurze
  przez `saveToCloud` (autosave po 2 s albo Cmd+S).
- **Redaktor**: zalogowany w TMC Admin z prawem edycji szkicu (moduł `roles`);
  widzi panel „Rysunek z TMC Studio” w szkicu.
- Szkic istnieje w `storage` (nowy albo otwarty). `Draft.kind` wybiera redaktor przy
  zakładaniu szkicu; panel może tylko **podpowiedzieć** `rondo` dla nazwy zaczynającej
  się od `R-` i `throwin` od `A-` (konwencja z `IMPLEMENTATION_PLAN.md` §7), nigdy
  nie zmienia `kind`, `access` ani tekstów.
- Rysownik zapisał projekt w Studio. Jeśli w Studio jest niezapisana zmiana, panel
  pokazuje czas źródła (`projectUpdatedAt` i `board.updatedAt`) i instrukcję zapisu
  w Studio; Admin nie może wymusić zapisu w drugiej karcie.

### 4.2 Kroki

1. Rysownik w Studio klika „Zapisz” (albo czeka na autosave) i kopiuje link do
   projektu lub UUID z listy projektów w Studio (UUID jest też w wierszu `projects`).
   Sposób skopiowania UUID nie wymaga nowej funkcji Studio.
2. W Adminie, w szkicu, redaktor wkleja link/UUID w pole „Projekt w TMC Studio” i
   klika „Zapisz do szkicu”.
3. Bridge parsuje wejście `parseStudioProjectLink`. Zły format → komunikat
   `bridge.errors.badLink`, nic nie jest zapisywane (`draft` bez zmian).
4. Bridge woła `source.readProject(projectId)` (jedno `SELECT` sesją użytkownika;
   RLS zwraca `null` zarówno dla nieistniejącego, jak i niedostępnego projektu).
   `null` → komunikat `bridge.errors.notFound`, szkic bez zmian; nie czyścimy
   automatycznie `projectId` (jest osobny przycisk „Odłącz projekt”).
5. `validateStudioDocument(row.document)`:
   - błędy → komunikat `bridge.errors.invalid` z liczbą błędów (same ścieżki pól,
     bez treści), szkic bez zmian, `console.warn`/monitoring bez treści;
   - ostrzeżenia → zapis przechodzi, ostrzeżenia idą do monitoringu.
6. `snapshotFromProject(row)` tworzy kopię `board` (bez `lastOpenedAt`) i
   `boardFingerprint`.
7. `classifyPull(draft, snapshot, projectId)`:
   - `same` → komunikat `bridge.info.unchanged`, brak zapisu i brak `revision + 1`;
   - `none` (szkic nie ma jeszcze rysunku) → od razu proponuje zapis;
   - inny wynik → dialog z opisem (§6.2); zapis dopiero po wybraniu „Podmień rysunek”.
8. `draftAfterPull` zwraca nowy `Draft` (`board`, `projectId`, `revision + 1`,
   reszta pól bez zmian). Bridge woła `onApply(next, draft.revision)`.
9. `storage` zapisuje tylko wtedy, gdy aktualny `revision` w magazynie równa się
   przekazanemu `expectedRevision`; sukces → nowy szkic w edytorze (z zachowaniem
   pól tekstowych, które redaktor ma w formularzu), błąd/konflikt → §6.3.
10. Panel renderuje podgląd z `renderBoardSvg(board, { library: draft.kind, setupOnly: draft.access === 'premium', stepIndex: 0, title })` (`@tmc/board-svg`) albo przekazuje `board` do modułu `preview`; `board: null` pokazuje pusty stan „Brak rysunku”.

### 4.3 Co dokładnie trafia do `Draft`

| Pole `Draft`                                                                                                         | Po „Zapisz do szkicu”                                                                                                                                    |
| -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                                                                                                                 | bez zmian (nadaje `storage`)                                                                                                                             |
| `kind`                                                                                                               | bez zmian; opcjonalna podpowiedź z prefiksu `R-`/`A-` w nazwie projektu                                                                                  |
| `revision`                                                                                                           | `+1` tylko przy rzeczywistej zmianie `board`/`projectId`                                                                                                 |
| `title`, `description`, `players`, `zone`, `steps`, `coaching`, `mistakes`, `easier`, `harder`, `variants`, `access` | bez zmian — należą do edytora redakcyjnego; Studio nie ma tych pól w tej postaci (`exerciseDetails` to wolny tekst, a `access` nie istnieje w projekcie) |
| `projectId`                                                                                                          | `row.id` (UUID projektu Studio)                                                                                                                          |
| `board`                                                                                                              | kopia `row.document` po walidacji, bez `lastOpenedAt`; zachowane `updatedAt` źródła                                                                      |

Świadomie nie kopiujemy `exerciseDetails` do pól redakcyjnych: mapowanie
`coachingPoints`/`progression` (tekst) na tablice `coaching[]`/`easier[]` byłoby
stratne i nadpisywało pracę redakcji przy każdym „Zapisz do szkicu”. Jeśli redakcja
chce zacząć od tekstu z projektu, robi to świadomą akcją „Uzupełnij puste pola z
projektu” (poza MVP; tylko puste pola, nigdy nadpisanie).

### 4.4 Diagram sekwencji

```
TMC Studio (apps/web)            Supabase (RLS)                TMC Admin (bridge)
  rysuję na tablicy
  markDirty (changeSeq++)
  autosave 2 s → saveDocument
  saveToCloud → validateBoardDocument
  enqueueCloudWrite → updateProject ──► projects.document (prywatny)
                                                          │
                                   redaktor wkleja link/UUID w szkicu
                                   parseStudioProjectLink
                                   readProject(id) ──SELECT──► projects
                                            ◄── wiersz albo null (RLS)
                                   validateStudioDocument → snapshot
                                   classifyPull → dialog (jeśli zmiana)
                                   onApply(next, draft.revision)
                                   storage (CAS na revision) ──► Draft zapisany
                                   renderBoardSvg → podgląd rysunku
```

### 4.5 Powrót do rysowania w Studio (poza MVP, punkt integracji)

Dzisiejsze Studio nie ma trasy, która otworzyłaby szkic Admina ani projekt po UUID
(§2.4), więc pierwszy przepływ to „rysuj w Studio → zapisz do szkicu”. Gdy redakcja
będzie chciała poprawić rysunek szkicu, który nie ma jeszcze projektu (albo projekt
jest poza jej kontem), potrzebny jest osobny PR w `apps/web` (punkty 10–11 w §9):

- `parseContentImportPath` rozszerzone o `/import/draft/<uuid>` (albo
  `?project=<uuid>` dla powiązanego projektu); teksty w
  `packages/ui/src/locales/{en,pl,es}.ts`;
- odczyt szkicu przez sesję użytkownika z rolą redakcyjną (RPC z §5.3 lub osobna
  funkcja czytająca tylko `Draft`, nigdy `projects` kluczem serwisowym);
- `ProjectSeed` typu `exercise`: `board` z `draft.board`, `exerciseDetails` z pól
  szkicu (`players`, `zone`/`category`, `objective`, `organization`, `coachingPoints`,
  `progression`, `durationMinutes` domyślnie 12 — jak w `buildExerciseSeed`),
  `name` z `kind` i kodu;
- po utworzeniu projektu i kolejnym „Zapisz do szkicu” bridge zwiąże `projectId` z
  nowym projektem i wykryje ewentualny konflikt z rysunkiem już obecnym w szkicu
  (§6.2, `diverged`);
- otwarcie projektu ze szkicu, gdy w Studiu jest brudny projekt, przechodzi bramkę
  z §7.1 (najpierw zapis, potem `loadFromCloud`).

Do tego czasu panel pokazuje „Otwórz w Studio” tylko jako link do nowej karty
(`https://tmcstudio.app/board`) i informację, że rysunek trzeba wybrać w Studiu.

## 5. Przekazanie prywatnego projektu redakcji

### 5.1 Zasady

- Projekt w Studio zostaje **prywatny**: nigdy nie ustawiamy `is_public = true`
  i nie dopisujemy wiersza `project_shares`. Nie ma „współdzielenia projektu” jako
  mechanizmu redakcji.
- Redakcja dostaje **kopię** rysunku (snapshot) w szkicu Admina. Dalsza praca
  redakcji (teksty, dostęp, publikacja) dzieje się na szkicu i podlega rolom Admina
  (moduł `roles`), a nie RLS `projects`.
- `service_role` nie występuje w kodzie frontendu (CLAUDE.md pkt 5). Skrypt
  `scripts/content/import.ts` może dalej czytać `projects` swoim kluczem w CI —
  to istniejąca ścieżka arkusza, niezwiązana z Adminem.
- Każdy odczyt projektu w Adminie przechodzi przez `StudioProjectSource` sesją
  użytkownika. Brak dostępu i brak wiersza wyglądają tak samo (`null`), więc UI nie
  ujawnia, czy cudzy prywatny projekt istnieje.

### 5.2 Wariant A (MVP, bez migracji): to samo konto, szkic wspólny w Adminie

Najtańszy wariant, zgodny z „najpierw najtańsze rozwiązanie, które działa”:

1. Rysownik (właściciel projektu) loguje się w Adminie **tym samym kontem** co
   w Studio i tworzy/otwiera szkic.
2. „Zapisz do szkicu” czyta projekt przez RLS (właściciel albo członek klubu) i
   zapisuje snapshot w `Draft` (§4).
3. Redakcja dostaje dostęp do **szkicu** przez moduł `roles`. Nie potrzebuje dostępu
   do wiersza `projects`; projekt pozostaje prywatny, a `projectId` w szkicu służy
   tylko do późniejszego odświeżenia rysunku przez osobę, która ma dostęp do projektu.

To wystarcza dla pracy „Krystian rysuje, redakcja pisze”. Ograniczenie: osoba bez
dostępu do projektu nie może sama kliknąć „Zapisz do szkicu” ani otworzyć projektu
w Studio.

### 5.3 Wariant B (inne konto): jednorazowe przekazanie snapshotu

Gdy projekt rysuje inne konto niż osoba pracująca nad szkicem, właściciel projektu
generuje jednorazowy kod, a redaktor go „przejmuje”. To wymaga migracji
(koordynator, po „tak” Krystiana) i funkcji RPC. Bez migracji panel działa w
wariancie A.

Tabela `public.studio_handoffs` (NOWA, tylko `service_role` i RPC):

| Kolumna               | Typ                                                                                     | Uwagi                                          |
| --------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `id`                  | `uuid primary key default gen_random_uuid()`                                            |                                                |
| `owner_id`            | `uuid not null references profiles(id) on delete cascade`                               | kto przekazał                                  |
| `project_id`          | `uuid references projects(id) on delete set null`                                       | powiązanie, nie daje dostępu                   |
| `project_name`        | `text not null`                                                                         | kopia nazwy                                    |
| `project_description` | `text`                                                                                  | kopia opisu                                    |
| `project_updated_at`  | `timestamptz not null`                                                                  | czas źródła z chwili przekazania               |
| `document`            | `jsonb not null`                                                                        | kopia `projects.document` (walidacja jak §4)   |
| `code_hash`           | `text not null`                                                                         | SHA-256 znormalizowanego kodu, nigdy jawny kod |
| `status`              | `text not null default 'pending'` + `check (status in ('pending','claimed','revoked'))` |                                                |
| `expires_at`          | `timestamptz not null`                                                                  | domyślnie +15 minut                            |
| `claimed_by`          | `uuid references profiles(id) on delete set null`                                       | kto przejął                                    |
| `claimed_at`          | `timestamptz`                                                                           |                                                |
| `revoked_at`          | `timestamptz`                                                                           |                                                |
| `created_at`          | `timestamptz not null default now()`                                                    |                                                |

RLS: włączone, **brak polityk** (domyślny zakaz). Uprawnienia tabeli:
`REVOKE ALL ... FROM anon, authenticated`; dostęp tylko przez funkcje
`SECURITY DEFINER` z `SET search_path = ''`, sprawdzeniem `auth.uid()` i jawnym
`REVOKE ALL ... FROM PUBLIC, anon` + `GRANT EXECUTE ... TO authenticated`
(CLAUDE.md pkt 2). Indeks częściowy na `code_hash` dla `status = 'pending'`.

Funkcje:

- `create_studio_handoff(p_project_id uuid, p_ttl_seconds integer default 900)`:
  - sprawdza właściciela: `projects.user_id = auth.uid()` (dla projektu
    organizacji też tylko właściciel; samo członkostwo klubu nie wystarcza do
    przekazania dalej);
  - kopiuje `document`, `name`, `description`, `updated_at` do wiersza, generuje
    10-znakowy kod `[A-Z2-9]` (`gen_random_bytes` po stronie bazy), zapisuje tylko
    `code_hash = encode(sha256(convert_to(kod, 'UTF8')), 'hex')`, zwraca
    `handoff_id`, `code`, `expires_at` (kod jawny wraca tylko w tej odpowiedzi);
  - sprawdza `jsonb_typeof(document) = 'object'` i rozmiar
    `pg_column_size(document) <= 5 * 1024 * 1024` (`MAX_DOCUMENT_BYTES`); pełna
    walidacja `validateBoardDocument` zostaje po stronie klienta (RPC nie powtarza
    walidatora TS);
  - **nie zmienia** `projects` (żadnego `UPDATE`, `is_public` ani `project_shares`).
- `claim_studio_handoff(p_code text)` → wiersz snapshotu (`project_id`,
  `project_name`, `project_description`, `project_updated_at`, `document`):
  - sprawdza rolę redakcyjną po stronie bazy: wspólna funkcja
    `public.is_content_editor()` (źródło: moduł `roles`; np. `app_metadata`
    ustawiane tylko przez `service_role` albo tabela ról — do uzgodnienia z
    `adm21-roles`); UI nie jest jedyną bramką;
  - `SELECT ... FOR UPDATE` po `code_hash` i `status = 'pending'`; odrzuca wygasły
    (`expires_at <= now()`) i już przejęty; w jednej transakcji ustawia
    `status = 'claimed'`, `claimed_by = auth.uid()`, `claimed_at = now()`;
  - kod działa raz; ponowne przejęcie = błąd; właściciel może wygenerować nowy kod.
- `revoke_studio_handoff(p_handoff_id uuid)` — właściciel cofa oczekujący kod.

Bridge po `claimHandoff(code)` robi dokładnie to samo co w §4.3–4.4 (walidacja,
`classifyPull`, `onApply`), tylko wiersz pochodzi z RPC zamiast `SELECT` z
`projects`. `createHandoff` jest dostępne w panelu przy powiązanym projekcie;
`claimHandoff` w panelu szkicu bez dostępu do projektu.

### 5.4 Wariant C: plik JSON (fallback bez migracji)

Studio eksportuje dokument przyciskiem eksportu (`exportBoardToFile` →
`exportDocument` z `packages/core/src/serialization.ts`), a Admin może przyjąć plik
`.json` w bridge (odczyt `File`, `validateBoardDocument`, ten sam
`snapshotFromProject`). To działa offline i bez żadnej nowej tabeli; nie przenosi
`projectId` (szkic zostaje bez powiązania). Do rozważenia w MVP, jeśli redakcja ma
projekt w innej przeglądarce lub koncie. Nie dodajemy nowego formatu wymiany:
plik to ten sam `BoardDocument`.

### 5.5 Czego nie robimy

- Nie używamy `project_shares` (RLS bez polityk) ani `is_public`.
- Nie przekazujemy `service_role` do przeglądarki ani nie tworzymy funkcji Netlify
  czytającej `projects` kluczem serwisowym dla Admina — to obejście RLS.
- Nie zapisujemy `drills`/`drill_assets` z bridge (to rola modułu `publish`, z
  własną walidacją i statusami).

## 6. Konflikty

### 6.1 Skąd wiemy, że coś się zmieniło

- **`projects.version` nie służy do konfliktów** (§2.1): Studio go nie podbija.
- **`projects.updated_at` nie wystarcza**: `loadFromCloud` zapisuje `lastOpenedAt`
  przez `updateProject`, a trigger `projects_updated_at` podbija datę także wtedy,
  gdy nikt nie zmienił rysunku. Ten czas pokazujemy w UI jako „projekt zmieniony”
  wyłącznie informacyjnie.
- **`document.updatedAt` też nie wystarcza**: `saveDocument`/`saveToCloud` stemplują
  nowy czas przy każdym zapisie, także bez zmiany elementów. Służy do pokazania
  „kiedy zapisano”, nie do wykrywania różnicy.
- **Zmianę wykrywa fingerprint treści** `boardFingerprint(board)`:
  - kanoniczny JSON `BoardDocument` (posortowane klucze obiektów, stabilna
    kolejność tablic) bez pól `lastOpenedAt` i `updatedAt` na najwyższym poziomie;
  - SHA-256 przez `crypto.subtle.digest` (przeglądarka i Node 22 w testach; bez
    nowych zależności);
  - dwa rysunki o tym samym fingerprintcie są dla redakcji tym samym rysunkiem,
    nawet jeśli różni je czas otwarcia albo ponowny zapis.
- `Draft` nie ma osobnego pola z fingerprintem źródła (kontrakt wspólny jest
  ustalony). Fingerprint liczymy z `draft.board` i z aktualnego wiersza projektu
  przy każdym porównaniu; `draft.board` jest z założenia ostatnio przyjętym
  snapshotem (bridge jest jedynym miejscem, które go podmienia).

### 6.2 Przypadki

| Przypadek                                                                         | Wykrycie                                                                                         | Zachowanie                                                                                                                                                                                       |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Brak zmian w projekcie od ostatniego pobrania                                     | `fingerprint(draft.board) === fingerprint(remote)`                                               | `same`: komunikat „Brak zmian”, brak zapisu, `revision` bez zmian                                                                                                                                |
| Szkic nie ma rysunku                                                              | `draft.board === null`                                                                           | `none`: od razu proponuje „Zapisz rysunek do szkicu”; po zgodzie `revision + 1`                                                                                                                  |
| Projekt zmieniony, szkic ma starszy rysunek z tego projektu                       | fingerprint różny, `draft.projectId === project.id`, `remote.updatedAt >= draft.board.updatedAt` | `remote-newer`: dialog „Projekt zmienił się w Studio”, przyciski „Podmień rysunek” (jedyna akcja zapisująca), „Zostaw obecny”, „Otwórz w Studio” (nowa karta). Domyślnie nic nie jest zapisywane |
| Szkic ma nowszy rysunek niż projekt                                               | fingerprint różny, `draft.board.updatedAt > remote.updatedAt`                                    | `local-newer`: dialog ostrzega, że podmiana cofnie rysunek w szkicu; „Zostaw obecny” jest domyślne. Przydatne, gdy Admin przyjął plik JSON albo podmienił rysunek z innego źródła                |
| Szkic jest powiązany z innym projektem niż wklejony                               | `draft.projectId !== null` i różne od `project.id`                                               | `diverged`: zawsze dialog z nazwami obu źródeł; podmiana wymienia `projectId` i `board` razem i wymaga potwierdzenia                                                                             |
| Rysunek w szkicu zmieniony poza bridge (plik JSON, przyszły upload) i projekt też | fingerprint różny, nie da się ustalić wspólnej bazy                                              | `diverged`: jak wyżej, bez automatycznego rozstrzygania; nie ma automatycznego merge geometrii                                                                                                   |
| Dwa zapisy tego samego szkicu (dwie karty, dwie osoby)                            | `expectedRevision` różne od `revision` w `storage`                                               | CAS odmawia zapisu; §6.3                                                                                                                                                                         |
| Projekt usunięty między pobraniem a kolejnym kliknięciem                          | `readProject` → `null`                                                                           | komunikat „Nie znaleziono projektu lub brak dostępu”; szkic bez zmian (snapshot zostaje); „Odłącz projekt” czyści tylko `projectId`, `board` zostaje                                             |
| Projekt niewidoczny przez RLS (cudzy prywatny)                                    | `readProject` → `null`                                                                           | jak wyżej; UI nie różnicuje „brak” i „brak dostępu”                                                                                                                                              |
| Zły dokument w projekcie                                                          | `validateBoardDocument` → `ok: false`                                                            | zapis zablokowany; w Studio taki dokument też nie trafiłby do chmury, więc zwykle oznacza dane z importu lub ręcznej edycji w bazie                                                              |
| `PGRST116` w Studio (projekt usunięty w trakcie edycji)                           | Studio samo tworzy nowy projekt z nowym `id`                                                     | szkic nadal wskazuje stary `projectId`; następne pobieranie zwróci `null`; trzeba wkleić link nowego projektu                                                                                    |
| Brak sieci / błąd Supabase                                                        | wyjątek adaptera                                                                                 | komunikat `bridge.errors.network`, szkic bez zmian, można ponowić; nigdy nie zapisujemy pustego `board`                                                                                          |

Zasada nadrzędna: **żadna zmiana `board` ani `projectId` nie dzieje się bez
kliknięcia użytkownika**. Brak automatycznego odświeżania w tle i brak
automatycznego merge.

### 6.3 Zapis szkicu i konflikt `revision`

`storage` jest właścicielem zapisu szkicu. Kontrakt, który bridge wymaga (do
potwierdzenia z modułem `storage` przy integracji):

```ts
// storage: zapisz cały szkic tylko wtedy, gdy w magazynie jest jeszcze expectedRevision
saveDraft(next: Draft, expectedRevision: number):
  | { ok: true; draft: Draft }
  | { ok: false; reason: 'conflict'; current: Draft }
  | { ok: false; reason: 'error' };
```

Przebieg:

1. Bridge liczy `next = draftAfterPull(draft, snapshot)` z `revision = draft.revision + 1`.
2. `onApply(next, draft.revision)` (w `storage`: porównanie i zapis w jednej
   transakcji lub pod blokadą; jeśli magazyn lokalny — synchroniczne porównanie
   przed zapisem, bez `await` pomiędzy porównaniem a zapisem).
3. `ok: true` → edytor dostaje nowy `Draft`; formularz zachowuje teksty (bridge ich
   nie zmienił).
4. `reason: 'conflict'` → bridge pokazuje dialog: „Szkic został zapisany w innej
   karcie” z czasem i fingerprintem obu wersji. Opcje: „Wczytaj najnowszy szkic”
   (podmienia stan edytora, tylko po potwierdzeniu; niezapisane pola tekstowe giną
   świadomie), „Zostaw moje pola i ponów” (ponowny pull z nowym `expectedRevision`,
   tylko gdy `current.board` nie jest nowszym rysunkiem), „Anuluj”.
5. `reason: 'error'` → komunikat błędu, stan formularza bez zmian, można ponowić.

Bridge nie zapisuje pól tekstowych `Draft` i nie podbija `revision` sam; `revision`
zmienia wyłącznie udany zapis w `storage`. Dzięki temu licznik nie rozjeżdża się z
magazynem.

## 7. Brak utraty otwartego projektu

### 7.1 Po stronie TMC Studio (tablica)

Store ma jeden otwarty dokument, a `loadFromCloud` podmienia cały jego stan (§2.3).
Dlatego moduł bridge:

- **czyta** wyłącznie `projects` (`SELECT`), nigdy nie woła `loadFromCloud`,
  `newDocument`, `updateProject`, `createProject`, `deleteProject`,
  `persistCloudProjectId` ani `saveToLocalStorage`;
- nie dotyka kluczy `localStorage` Studio: `tmc-studio-board` (`STORAGE_KEY`),
  `tmc-studio-cloud-project` (`CLOUD_PROJECT_STORAGE_KEY`) i `tmc-content-import`
  (`PENDING_KEY` w `contentImport.ts`). Admin na osobnej domenie i tak ma osobny
  origin, a kontrakt zabrania tego także w testach i na wspólnym originie w dev;
- nie czyści `autoSaveTimer` ani kolejki `enqueueCloudWrite` — autosave otwartego
  projektu działa dalej, a 2-sekundowe opóźnienie zapisu jest widoczne w UI jako
  czas źródła (`projectUpdatedAt`, `board.updatedAt`);
- „Zapisz do szkicu” jest tylko odczytem wiersza; jeśli rysownik właśnie edytuje
  projekt, w bazie jest ostatni zapisany stan (z autosave lub Cmd+S), a kolejne
  kliknięcie po zapisie w Studiu wykryje zmianę fingerprintem (§6.2);
- „Otwórz w Studio” otwiera **nową kartę** (`target="_blank"`,
  `rel="noopener noreferrer"`), nigdy nie nawiguje karty Admina z niezapisanym
  szkicem.

Jeśli w przyszłości dojdzie trasa Studia otwierająca szkic albo projekt po UUID
(§9, punkt „Studio — opcjonalna trasa”), musi ona przejść tę samą bramkę co zmiana
projektu w `selectProject`:

1. Gdy `cloudProjectId && isDirty`: najpierw `const ok = await saveToCloud()`, a gdy `!ok` — toast i powrót bez otwierania; dopiero potem `loadFromCloud(id)`. Obecny
   `selectProject` nie sprawdza wyniku `saveToCloud` (ryzyko nadpisania niezapisanej
   zmiany, gdy zapis padnie); nowa trasa musi to sprawdzać, a poprawka
   `selectProject` należy do PR dodającego trasę.
2. Gość albo kopia lokalna bez `cloudProjectId`: nie podmieniaj dokumentu bez
   potwierdzenia; respektuj `guestImportSeq`, `changeSeq` i
   `checkProjectCreation` (`apps/web/src/lib/projectImport.ts`), tak jak import
   ćwiczenia.
3. Odczyt nieudany (`not_found`, `locked`, błąd sieci): zostań na obecnym projekcie,
   pokaż toast, nie wołaj `newDocument()` i nie kasuj kopii lokalnej.
4. Po udanym otwarciu: `loadFromCloud`/`createProject`, dopiero wtedy zamień adres
   na `/board` (`history.replaceState`), jak przy `/import/*` w `AppShell`.
5. Test: otwarty brudny projekt A, link do projektu B → A jest najpierw zapisany;
   gdy zapis A się nie uda, B się nie otwiera, A zostaje na tablicy z `isDirty`.

### 7.2 Po stronie TMC Admin (szkic)

- Pull nigdy nie nadpisuje pól tekstowych formularza: `draftAfterPull` zmienia tylko
  `board`, `projectId`, `revision`; edytor dostaje nowy `Draft` i sam decyduje, co
  zaktualizować w stanie formularza.
- Anulowanie dialogu konfliktu, błąd walidacji, `null` z RLS i konflikt `revision`
  zostawiają otwarty szkic i wszystkie niezapisane pola bez zmian.
- `onApply` jest wołane tylko z akcji użytkownika (przycisk „Zapisz do szkicu” albo
  potwierdzenie w dialogu); panel nie odpala pull w `useEffect` na montowaniu.
- Otwarcie Studia z panelu nie resetuje formularza ani nie przeładowuje strony
  Admina (nowa karta); po powrocie do karty Admina szkic jest taki sam.
- Ochrona niezapisanych zmian szkicu przy zamykaniu karty/nawigacji należy do
  `shell`/`editor`; bridge nie omija jej i nie zapisuje szkicu w tle.
- `revision` rośnie tylko po udanym zapisie w `storage` (§6.3), więc odświeżenie
  strony w trakcie pull nie zostawia „dziury” w numeracji ani nie nadpisuje
  nowszego szkicu.

## 8. Testy

### 8.1 Jednostkowe (Vitest, `apps/admin/src/bridge/__tests__/`)

`studioProject.test.ts`:

- `parseStudioProjectLink`: UUID (małe i wielkie litery → małe), link
  `https://tmcstudio.app/board?project=<uuid>`, `?projectId=`, `?id=`, ścieżka
  `/board/<uuid>`, `#<uuid>`; odrzuca inny origin, zwykły tekst, za krótki UUID
  (te same przypadki co `projectId()` w `scripts/content/import.test.ts`);
- `validateStudioDocument`: `steps: []`, brak `pitchConfig`, `NaN` w pozycji,
  element bez `id`, dokument > `MAX_DOCUMENT_BYTES` → `ok: false` (jak w
  `packages/core/src/validation.test.ts`); poprawne dokumenty z
  `content/samples/boards/*.json` → `ok: true`;
- `boardFingerprint`: ten sam dokument z innym `lastOpenedAt` i `updatedAt` → ten
  sam fingerprint; zmiana pozycji zawodnika albo kolejności kroków → inny; stabilny
  niezależnie od kolejności kluczy w obiekcie;
- `snapshotFromProject`: usuwa `lastOpenedAt`, nie mutuje wejścia, zachowuje
  `updatedAt` i `projectId`;
- `draftAfterPull`: teksty, `kind`, `access`, `id` bez zmian; `revision + 1`;
  `projectId` ustawione; brak zmian przy `same`;
- `classifyPull`: wszystkie przypadki z tabeli §6.2 (w tym `projectId` null, inny
  projekt, `board` null, remis czasu);
- `texts.ts`: `pl`, `en`, `es` mają identyczny zestaw kluczy (test kompletności jak
  `apps/web/src/i18n.completeness.test.ts`, ale w module).

`studioHandoff.test.ts`:

- `normalizeHandoffCode`: spacje/myślniki, małe litery, znaki spoza `[A-Z2-9]`,
  długość ≠ 10 → `null`; poprawny kod → kanoniczna postać.

`bridge.contract.test.ts` (test statyczny plików modułu, bez zależności):

- brak importu z `apps/web` (poza `@tmc/core`, `@tmc/board-svg`, `react`);
- brak wywołań zapisu projektów (`updateProject`, `createProject`, `deleteProject`),
  brak `service_role`, `is_public`, `project_shares`, `loadFromCloud`,
  `newDocument`, `persistCloudProjectId`;
- brak `useEffect` wołającego `readProject` bez akcji użytkownika (test źródła:
  wywołanie tylko w `useStudioBridge` z handlera przycisku).

Test `storage` na fake w pamięci: `saveDraft` z nieaktualnym `expectedRevision`
zwraca `conflict` z aktualnym szkicem i nic nie zapisuje; dwa równoległe `onApply`
— tylko pierwszy przechodzi.

### 8.2 Baza (pgTAP, po migracji wariantu B)

Plik `supabase/tests/database/studio_handoff.test.sql` (uruchamiany `pnpm test:db`
po `pnpm db:start`, w CI job „DB Tests”). Przypadki:

- `anon` i zwykły `authenticated` nie mają uprawnień do tabeli `studio_handoffs`
  (`has_table_privilege`), nie mogą wywołać `create_studio_handoff`,
  `claim_studio_handoff`, `revoke_studio_handoff` bez wymaganej roli;
- właściciel tworzy przekazanie swojego projektu: w wierszu jest `code_hash`, nie ma
  jawnego kodu; `status = 'pending'`; `expires_at` w przyszłości;
- obcy użytkownik nie może utworzyć przekazania cudzego projektu;
- po `create` wiersz `projects` się nie zmienił (`is_public`, `updated_at`, liczba
  wierszy w `project_shares` bez zmian);
- `claim` przez konto bez roli redakcyjnej kończy się błędem;
- `claim` przez redaktora zwraca snapshot i ustawia `claimed`, `claimed_by`,
  `claimed_at`; drugi `claim` tym samym kodem kończy się błędem;
- `claim` po `expires_at` i po `revoke_studio_handoff` kończy się błędem;
- redaktor nie widzi wiersza `projects` po `claim` (SELECT nadal zwraca 0 wierszy),
  a `drill_editorial` nadal tylko `service_role`.

### 8.3 E2E Playwright (po integracji Admina)

Plik `e2e/admin-studio-bridge.spec.ts` (konfiguracja `e2e/playwright.config.ts`,
lokalny Supabase z `pnpm db:start`; bez sekretów produkcyjnych). Scenariusze:

1. **Rysunek → szkic**: projekt `exercise` w `projects` (właściciel = konto testowe),
   Admin → szkic → wklej link → „Zapisz do szkicu”: podgląd SVG pokazuje rysunek,
   `projectId` widoczny, teksty szkicu bez zmian, `revision` = 1.
2. **Odświeżenie po zmianie w Studio**: zmień element w projekcie i zapisz (albo
   zaktualizuj `projects.document` z nowym `updatedAt`), w Adminie kliknij ponownie:
   dialog „Projekt zmienił się w Studio”; anulowanie zostawia stary rysunek;
   „Podmień rysunek” daje `revision` = 2 i nowy podgląd; teksty szkicu zostają.
3. **Brak zmian**: drugie kliknięcie bez zmian w projekcie → komunikat „Brak zmian”,
   `revision` bez zmian.
4. **Zły dokument**: wiersz projektu z `steps: []` → komunikat błędu, szkic bez zmian.
5. **Brak dostępu**: cudzy prywatny projekt (właściciel = inne konto) → „Nie znaleziono
   projektu lub brak dostępu”, szkic bez zmian; ten sam link po `is_public = true`
   daje odczyt (kontrola testu, nie funkcja).
6. **Konflikt szkicu**: dwie karty Admina z tym samym szkicem; pierwsza zapisuje
   rysunek, druga klika „Zapisz do szkicu” → modal konfliktu, teksty drugiej karty
   zostają, brak nadpisania.
7. **Otwarty projekt Studio**: w karcie Studio otwarty projekt A z niezapisaną
   zmianą; w karcie Admina „Zapisz do szkicu” dla A; po powrocie do Studio A nadal
   ma zmianę, a po 2 s autosave zapisuje; `cloudProjectId` i klucz
   `tmc-studio-cloud-project` bez zmian. Wariant z zapisem nieudanym: nowa trasa
   otwierająca B nie podmienia A (test dla funkcji z §7.1 pkt 1–5, jeśli trasa
   powstanie).
8. **Wariant B**: konto właściciela tworzy kod, konto redaktora go przejmuje, szkic
   dostaje rysunek; kod drugi raz → błąd; projekt nadal prywatny (SELECT z konta
   redaktora = 0 wierszy).

### 8.4 Testy istniejące do utrzymania

- `packages/core/src/validation.test.ts` (walidator wspólny),
- `scripts/content/import.test.ts` (gramatyka `projectId` i linków Studio),
- `apps/web/src/lib/contentImport.test.ts` i `projectImport.test.ts` (import
  opublikowanych ćwiczeń bez regresji).

### 8.5 Ręczna checklista przed merge

1. `pnpm db:start` (jeśli testujemy wariant B albo E2E); lokalny Supabase.
2. `pnpm --dir apps/admin exec vitest run src/bridge` — testy modułu.
3. `pnpm --dir apps/admin typecheck` i `pnpm --dir apps/admin lint` (skrypty
   pakietu po integracji; nazwa pakietu do potwierdzenia w `apps/admin/package.json`).
4. `pnpm test:db` — pgTAP, tylko gdy w PR jest migracja wariantu B.
5. `pnpm e2e -- admin-studio-bridge` albo `pnpm e2e` — scenariusze z §8.3.
6. `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build` — bramka wspólna
   (`CLAUDE.md`, Definition of Done).
7. Sprawdzić w DevTools, że nie ma żądań z `service_role` ani zapisów do
   `project_shares`; w `localStorage` Studio nie zmieniły się klucze z §7.1.

### 8.6 Czego testy nie mogą robić

- Nie łączą się z produkcją (`pgacjczecyfnwsaadyvj`) ani nie używają prawdziwych
  danych redakcyjnych z Dysku; fikstury to `content/samples/boards/*.json` albo
  projekty tworzone w lokalnym Supabase.
- Nie zawierają sekretów ani tokenów w repo i w raportach.

## 9. Konkretne punkty integracji

| #   | Punkt                             | Plik / obiekt                                                                                                                            | Co musi być prawdą                                                                                                                                                                                                                                                                                                  |
| --- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Kontrakt typów                    | `apps/admin/src/types.ts` (tworzy `shell`)                                                                                               | bridge importuje `type { Draft, Lang } from './types'`; nie tworzy własnego `types.ts` ani kopii typów; brakujące moduły dochodzą przy integracji                                                                                                                                                                   |
| 2   | Moduł bridge                      | `apps/admin/src/bridge/StudioBridge.tsx`, `useStudioBridge.ts`, `studioProject.ts`, `studioHandoff.ts`, `texts.ts`, `Bridge.module.css`  | eksport: `StudioBridgePanel` (props z §3) + funkcje czyste; UI tylko `react`, `@tmc/core`, `@tmc/board-svg`; własne teksty PL/EN/ES w `texts.ts` (`Record<Lang, …>`), bez edycji `packages/ui/src/locales`                                                                                                          |
| 3   | `shell`                           | routing/układ Admina                                                                                                                     | umieszcza `StudioBridgePanel` w widoku szkicu; podaje `lang`, `draft`, adapter `StudioProjectSource`; nawiguje tylko w obrębie Admina, Studio otwiera w nowej karcie                                                                                                                                                |
| 4   | `editor`                          | formularz szkicu (ADM-21)                                                                                                                | przekazuje aktualny `Draft`, obsługuje `onApply` (scala `board`, `projectId`, `revision` bez resetu pól tekstowych), pokazuje statusy/dialogi bridge; nie zapisuje szkicu z pominięciem `storage`                                                                                                                   |
| 5   | `storage`                         | trwałość szkiców (ADM-21)                                                                                                                | `saveDraft(next, expectedRevision)` z CAS na `revision` i zwrotem `conflict.current`; monotoniczny `revision`; brak zapisów do `projects`; brak zależności od UI bridge                                                                                                                                             |
| 6   | `roles`                           | role Admina (ADM-21)                                                                                                                     | prawo edycji szkicu vs tylko podgląd (panel ukrywa akcje zapisu); serwerowa funkcja `public.is_content_editor()` użyta w `claim_studio_handoff`; role Admina nie dają dostępu do `projects`                                                                                                                         |
| 7   | `preview`                         | podgląd szkicu (ADM-21)                                                                                                                  | renderuje `draft.board` przez `renderBoardSvg` (`@tmc/board-svg`) z `library: draft.kind`, `setupOnly: draft.access === 'premium'`, `stepIndex: 0`; pusty stan dla `board: null`                                                                                                                                    |
| 8   | `publish`                         | publikacja szkicu (ADM-21)                                                                                                               | bierze `draft.board` (po `validateBoardDocument`) do `drill_assets.board_document`, a `draft.projectId` do `source_project_id`; nie czyta ponownie `projects`; nie omija statusów `drills` (`draft`/`in_progress`/`ready`/`archived`)                                                                               |
| 9   | Adapter danych (poza bridge)      | `shell` / `storage` / `roles`                                                                                                            | `StudioProjectSource` robi wyłącznie `SELECT` z `projects` sesją użytkownika (RLS), zwraca `null` przy braku wiersza i dostępu; `StudioHandoffSource` (gdy wariant B) woła RPC; żadnych `service_role`, `is_public`, `project_shares` w kodzie frontendu                                                            |
| 10  | Studio (opcjonalnie, przyszły PR) | `apps/web/src/lib/contentImport.ts` (`parseContentImportPath`, `ContentImportRequest`, `importContent`), `apps/web/src/app/AppShell.tsx` | trasa `/import/draft/:id` albo `?project=<uuid>`: czyta szkic/projekt sesją użytkownika, tworzy lub otwiera projekt `exercise` z `board`; przed `loadFromCloud` sprawdza wynik zapisu brudnego projektu (§7.1); nowe teksty w `packages/ui/src/locales/{en,pl,es}.ts`; `/import/*` już przekierowuje na `/spa.html` |
| 11  | Baza (opcjonalny wariant B)       | `supabase/migrations/<ts>_add_studio_handoffs.sql` + `supabase/tests/database/studio_handoff.test.sql`                                   | tylko przez koordynatora, po „tak” Krystiana; tabela `studio_handoffs` bez polityk, `REVOKE`, funkcje `SECURITY DEFINER` z `SET search_path = ''`, `auth.uid()`, `REVOKE ... FROM PUBLIC, anon`; `pnpm test:db` zielone; advisor security bez nowych ostrzeżeń; brak zmian w `netlify/functions`                    |
| 12  | Import arkusza (bez zmian)        | `scripts/content/import.ts`, `scripts/content/database.ts`, `scripts/content/input.ts`                                                   | dalej czyta `projects.document` po UUID/linku kluczem `service_role` w CI; format `BoardDocument` i `source_project_id` spójne z draftem; nie wymaga Admina, żeby opublikować ćwiczenie z arkusza                                                                                                                   |
| 13  | Dokumentacja                      | `docs/content-sites/WORKFLOWS.md`                                                                                                        | przy wdrożeniu, które zmienia widoczny przepływ (nowa trasa Studia, przekazywanie), opisz go w tym samym PR; sam ten projekt nie zmienia zachowania opisanego w `WORKFLOWS.md`                                                                                                                                      |

## 10. Ryzyka i otwarte decyzje

- **Wybór wariantu przekazania (Krystian / koordynator)**: A (to samo konto, bez
  migracji) wystarcza dla pracy „jedna osoba rysuje i redaguje”. Jeśli redakcja ma
  rysować na cudzych projektach, potrzebny jest wariant B z migracją i rolą
  serwerową. Do decyzji przed integracją `roles` + `storage`.
- **Brak `is_content_editor()` w bazie**: do czasu ustalenia z `adm21-roles` wariant
  B nie może wejść na produkcję; sam przycisk w UI to za mało.
- **`projects.version` nie działa jak licznik**: jeśli kiedyś potrzebna będzie
  atomowa kontrola równoległych zapisów w samym Studio, trzeba dodać trigger
  podbijający `version` i warunkowy `UPDATE ... WHERE version = ...` — to osobna
  zmiana w migracjach i `apps/web` (nie w bridge).
- **Domena Admina**: jeśli Admin będzie na subdomenie `tmcstudio.app`, sesja
  Supabase i `localStorage` są osobne per origin (tak jak między stronami treści).
  Bridge i tak nie dotyka kluczy Studio; przy testach E2E trzeba jawnie zalogować
  konto w obu aplikacjach.
- **Rozmiar `document`**: `MAX_DOCUMENT_BYTES` to 5 MB, a kopia w `studio_handoffs`
  podwaja rozmiar na czas oczekiwania kodu. Kod wygasa po 15 min; wariant B powinien
  mieć prosty cleanup (np. usuwanie wygasłych oczekujących wierszy przy tworzeniu
  kolejnego albo zadanie cykliczne) — do dopisania w migracji.
- **Prywatność w Adminie**: szkic jest widoczny dla ról Admina; nie wolno kopiować
  do `Draft` pól `drill_editorial` („Źródło / inspiracja”, „Notatki”) ani danych z
  prywatnych arkuszy. Bridge kopiuje wyłącznie `BoardDocument`.
