# DS-25 — kontrola szablonów treści przed importem (R-001, A-001, A-002)

Data: 2026-12-20. Zakres: tylko odczyt dokumentacji, CSV w `content/samples` i parsera
w repo. Bez produkcji, importu, danych prywatnych i zmian kodu.

Źródła: `scripts/content/input.ts`, `scripts/content/import.ts`, `scripts/content/report.ts`,
`packages/content/src/sheet-row.ts`, `packages/content/src/sheet-fields.ts`,
`packages/content/src/translations.ts`, `docs/content-sites/WORKFLOWS.md`
(„Raport braków do statusu Gotowe”), `docs/content-sites/IMPLEMENTATION_PLAN.md` §6,
`scripts/content/README.md`, `content/samples/README.md`, `content/translations/README.md`.

## Checklista koordynatora przed dry run

- [ ] Świeży eksport CSV z zakładki **„Moje ronda”** (R-001) i **„Moje auty”** (A-001, A-002);
  nagłówki unikalne, zawierają `ID`, `Nazwa PL`, `Status` i dokładnie jedno z:
  `Opis i zasady (PL)` (ronda) albo `Przebieg krok po kroku (PL)` (auty).
- [ ] `ID` dokładnie `R-001` / `A-001` / `A-002` (nie `R-001 (przykład)`, bez duplikatów).
- [ ] Dla publikacji `Status` = `Gotowe` i `Dostęp` = `Darmowe` albo `Premium`
  (R-001, A-001, A-002 w kopiach testowych mają jeszcze `W opracowaniu`; offline `--report`
  sprawdza wiersz tak, jakby już był `Gotowe`).
- [ ] Uzupełnione pola wymagane dla `Gotowe` — faktyczne nazwy kolumn niżej.
- [ ] Listy (`Punkty coachingowe`, `Typowe błędy`, progresje, `Warianty / decyzje`) rozdzielone
  `;` lub nową linią; przecinek ze spacją daje ostrzeżenie `comma_list`.
- [ ] Diagram: UUID projektu TMC Studio albo link `https://tmcstudio.app/...` z UUID
  (`project` / `projectId` / `id` / ostatni segment ścieżki / hash). Wyjątek dla mocków:
  ścieżka `content/...json` (np. `content/samples/boards/R-901.json`).
- [ ] Tłumaczenia EN/ES: `content/translations/{kod}.{en|es}.json` (R-001, A-001 są w repo);
  dla Premium (A-002) pliki leżą tylko na Dysku i podaje się je przez `--translations <katalog>`;
  nie commitować ich do publicznego repo. Listy, liczba kroków i ról muszą odpowiadać PL.
- [ ] Najpierw offline: `pnpm -s content:import --report ...` + testy pakietów; dopiero potem
  zwykły `--dry-run` osobno dla każdego CSV (dry-run wymaga już Supabase i sprawdza słowniki,
  projekt diagramu, slugi oraz `validateBoardDocument`).

## Stan szablonów R-001, A-001, A-002 (offline, na kopiach `__fixtures__`)

Wynik `pnpm -s content:import --report` na kopiach wierszy z `packages/content/src/__fixtures__`
bez prywatnego katalogu tłumaczeń:

| Kod | Biblioteka / Dostęp | Do uzupełnienia lub poprawy (raport offline) | EN / ES |
| --- | --- | --- | --- |
| R-001 | rondo / Darmowe | `Diagram (plik / link)` (oraz `Status` → `Gotowe` przed publikacją) | OK / OK |
| A-001 | aut / Darmowe | diagram `Diagram TMC Studio (link / ID)`, `Punkty coachingowe`, `Typowe błędy`, `Warianty / decyzje` (oraz `Status` → `Gotowe`) | OK / OK |
| A-002 | aut / Premium | diagram `Diagram TMC Studio (link / ID)`, `Punkty coachingowe`, `Typowe błędy` (oraz `Status` → `Gotowe`) | bez `--translations` raport zgłasza braki; potrzebny prywatny katalog z Dysku |

Dla A-002 bez `--translations` raport pokazuje braki EN: `setup, signal, safety, variants, roles`
oraz ES: `title, description, setup, signal, safety, variants, steps, roles`. To oczekiwane,
bo plików Premium nie ma w repo — po podaniu `--translations` z Dysku trzeba ponownie sprawdzić
`OK`. Po dopisaniu do arkusza brakujących list (np. `Warianty / decyzje` w A-001) trzeba też
uzupełnić odpowiednie pola w plikach EN/ES.

## Faktyczne nazwy wymaganych pól (parser)

### Zawsze wymagane przez `inspectDrillRow` (niezależnie od statusu)

- `ID` — wzór `R-\d{3}` dla ronda, `A-\d{3}` dla autu; błędny ID = wiersz pominięty
  z ostrzeżeniem `invalid_id`.
- `Cel główny` — wymagane; etykieta słownika `rondo_goal` / `throwin_goal`.
- Rondo dodatkowo: `Format` (wzór `\d+(\+\d+)?v\d+(\+\d+)?`), `Rodzaj ronda` (słownik
  `rondo_type`), `Liczba graczy` (liczba całkowita 2–30).
- Auty dodatkowo: `Strefa` (słownik `zone`), `Strona` (słownik `side`),
  `Rodzaj rozwiązania` (słownik `solution_type`).

### Dodatkowo wymagane, gdy `Status` = `Gotowe`

- `Nazwa PL`
- Rondo: `Opis i zasady (PL)`; auty: `Przebieg krok po kroku (PL)`
- `Wiek`, `Poziom`, `Dostęp`
- Rondo: `Diagram (plik / link)`; auty: `Diagram TMC Studio (link / ID)`

### Pola sprawdzane, jeśli wypełnione

- `Status`: `Do klasyfikacji`, `W opracowaniu`, `Gotowe`, `Duplikat / odrzucone`.
- `Dostęp`: `Darmowe` albo `Premium`.
- Słownikowe (nieznana etykieta = błąd wiersza): `Cel główny`, `Cele dodatkowe`, `Wiek`,
  `Poziom`, `Innowacyjność`, ronda `Rodzaj ronda`, `Pozycyjne?`, `Kształt pola`;
  auty `Strefa`, `Strona`, `Rodzaj rozwiązania`, `Kierunek wrzutu`.
  W `Cele dodatkowe` etykiety spoza słownika trafiają do `tags` z ostrzeżeniem `extra_goal_tag`.
- `Format` (rondo), `Liczba graczy` 2–30 (rondo), `Zawodnicy w akcji` 1–11 (auty),
  `Nazwa PL` musi dawać niepusty slug.
- Listy: `Punkty coachingowe`, `Typowe błędy`, `Progresja – łatwiej`, `Progresja – trudniej`,
  `Warianty / decyzje`; separator `;` lub nowa linia.
- `Ustawienie wyjściowe` → role (`7 – rola; 8 – rola`), `Przebieg krok po kroku (PL)` → kroki
  `1) ... 2) ...`, `Czas (seria / przerwa)` → minuty/serie.
- `Raport braków` dodatkowo wymaga: `Dostęp`, diagram, `Punkty coachingowe`, `Typowe błędy`,
  ronda `Progresja – łatwiej` i `Progresja – trudniej`, auty `Warianty / decyzje`.

### Pola plików tłumaczeń (`validateTranslationFile`, `missingTranslationFields`)

- Nazwa pliku: `{kod}.{en|es}.json`; wymagane `code` (wzór `^[RA]-\d{3}$`) i `locale`
  (`en`/`es`); nieznane pola są błędem.
- Teksty: `title`, `summary`, `description`, `setup`, `signal`, `area`, `equipment`,
  `duration_note`, `safety`, `practice`, `seo_title`, `seo_description`.
- Listy: `coaching_points`, `mistakes`, `easier`, `harder`, `variants`, `tags`.
- `steps`: `[{ "n": 1, "body": "..." }, ...]`; `roles`: `[{ "no": "...", "task": "..." }, ...]`.
- Brakujące pole = puste/niewypełnione pole tekstowe obecne po polsku, lista krótsza niż
  polska, inna liczba kroków albo ról; `is_complete` dopiero przy braku braków.

## Istniejące komendy offline bez danych uwierzytelniających

```sh
# Raport braków (Markdown; bez kluczy Supabase, nic nie zapisuje, bez Netlify)
pnpm -s content:import --report \
  --file ~/Downloads/ronda.csv --file ~/Downloads/auty.csv \
  --translations ~/Downloads/tlumaczenia-premium > ~/Downloads/braki.md

# Bez --translations, gdy nie ma prywatnych tłumaczeń
pnpm -s content:import --report --file ~/Downloads/ronda.csv

# Pomoc CLI
pnpm content:import --help

# Testy, typy i lint pakietów parsera/importu (offline)
pnpm --filter @tmc/content test
pnpm --filter @tmc/content typecheck
pnpm --filter @tmc/content lint
pnpm --filter @tmc/content-import test
pnpm --filter @tmc/content-import typecheck
pnpm --filter @tmc/content-import lint
```

`--report` nie łączy się z `--apply`, `--dry-run` ani `--reslug`; nie weryfikuje słowników
z bazy (przyjmuje etykiety bez zmian), istnienia projektu diagramu ani unikalności slugów —
to sprawdza dopiero `--dry-run` z `SUPABASE_URL` i `SUPABASE_SERVICE_ROLE_KEY`.

## Wyniki kontroli offline w tym zadaniu

- `pnpm -s content:import --report` na `content/samples/*.csv`: wszystkie 8 mocków ma `OK / OK / OK`.
- Raport na kopiach R-001, A-001, A-002: braki jak w tabeli powyżej.
- `pnpm --filter @tmc/content test`: 4 pliki / 70 testów zaliczonych; `typecheck` i `lint` czyste.
- `pnpm --filter @tmc/content-import test`: 2 pliki / 8 testów zaliczonych; `typecheck` i `lint` czyste.
- Brak zmian kodu; jedyny plik w tym zadaniu to ten raport.

