# Rondopedia, Throwinpedia i Tactics Made Clear — plan wdrożenia

Stan: plan z 2026-12-10, nic z tego nie jest jeszcze w kodzie poza szkieletem stron z PR #25.
Kolejność prac i kryteria odbioru: [`TASKS.md`](./TASKS.md). Szkic bazy: [`schema-draft.sql`](./schema-draft.sql).

| Źródło | Gdzie |
| --- | --- |
| Projekt wszystkich podstron (desktop + telefon), mapa stron, model danych | Kanwa „Rondopedia, Throwinpedia i Tactics Made Clear – projekt stron”: https://claude.ai/artifact/JMLeJquybspTmwBL9VGKm4 (strony kanwy: Przegląd i mapa, Rondopedia, Throwinpedia, Tactics Made Clear, Wspólne) |
| Dane ćwiczeń | Dysk: „Rondo – baza (arkusz)” → zakładka „Moje ronda”; „Auty w ataku – baza (arkusz)” → „Moje auty”; zakładki „Słowniki” |
| Decyzje i podział pracy agentów | Dysk: „00 Integracja – zasady, decyzje i sposób pracy (CZYTAJ NAJPIERW)” |
| Szkielet stron | PR #25: `packages/site-kit`, `apps/rondo`, `apps/auty`, `docs/CONTENT_SITES.md` |
| Zasady repo | `CLAUDE.md`, `AGENTS.md` (PR #24), `docs/DB_CONVENTIONS.md` |

Nazwy artboardów z kanwy podaję w nawiasach kwadratowych, np. [R-Rondo]. Każda podstrona ma swój artboard.

---

## 1. Zasady produktu (nie zmieniać bez decyzji Krystiana)

1. **Darmowe najpierw.** Każde darmowe ćwiczenie jest w całości dostępne bez logowania: opis, diagram, progresje,
   punkty coachingowe, błędy. Nic z darmowych ćwiczeń nie jest ucinane ani zasłaniane.
2. **Darmowe konto = narzędzia, nie treść.** Zapisywanie, karta A4 do druku, plan treningu / plan autów na mecz.
3. **Premium = osobne ćwiczenia i kolekcje** (z wideo, plany sezonu). Nigdy wycięte kawałki darmowych ćwiczeń.
4. **Jedno konto** (Supabase TMC) na wszystkich trzech stronach i w TMC Studio. Jeden klient Stripe na osobę.
5. **Każda strona to osobna marka** (domena, SEO, kolory, logo), wspólny backend, wspólny wygląd elementów.
6. **Treść własna.** Zakładka „Katalog” (cudze materiały) nigdy nie trafia na strony. Opisy własnymi słowami,
   diagramy rysowane w TMC Studio z dopiskiem „narysowano w TMC Studio – spróbuj”.
7. **O mnie:** tylko fakty zawodowe. Bez telefonu, adresu, daty urodzenia. Bez liczb z analiz klubów bez zgody klubu.

## 2. Architektura

```
kryrub3120/TMC_Studio (monorepo pnpm + Turborepo)
├─ apps/web            TMC Studio (tmcstudio.app) + Netlify Functions (Stripe, Postmark, konto)
├─ apps/rondo          Rondopedia (rondopedia.com)            ← PR #25
├─ apps/auty           Throwinpedia (throwinpedia.com)        ← PR #25
├─ apps/store          Tactics Made Clear (tacticsmadeclear.store)   ← NOWE (decyzja D1)
├─ packages/site-kit   wspólny layout, routing, prerender, sitemap   ← PR #25, rozbudowa
├─ packages/content    NOWE: typy treści, zapytania Supabase, mapowanie słowników, parsery arkusza
├─ packages/board-svg  NOWE: BoardDocument → SVG (miniatury, karta, druk, OG) bez Konvy
└─ supabase/           migracje i testy pgTAP (wspólny projekt pgacjczecyfnwsaadyvj)
```

- **Strony publiczne** są generowane statycznie przy buildzie (prerender z PR #25). Build czyta Supabase
  kluczem `anon` (tylko dane publiczne) i zapisuje HTML w 3 językach + `sitemap.xml` + indeks wyszukiwarki
  `/data/index.<locale>.json`. Wyszukiwarka i filtry działają w przeglądarce na tym indeksie, bez zapytań do bazy.
- **Funkcje konta** (zapisane, plany, druk, Premium) to część SPA tej samej aplikacji: po zalogowaniu przeglądarka
  pyta Supabase bezpośrednio, a RLS pilnuje dostępu.
- **Premium nie trafia do statycznego HTML.** Dla ćwiczenia Premium build generuje tylko zajawkę (tytuł, opis
  1–2 zdania, fakty, miniaturę samego ustawienia). Pełna treść i diagram są w `drill_contents` / `drill_assets`
  i przeglądarka pobiera je dopiero z sesją, która ma dostęp.
- **Netlify Functions zostają na tmcstudio.app** (jeden webhook Stripe, jeden zestaw sekretów). Strony treści
  wołają `https://tmcstudio.app/.netlify/functions/*` z nagłówkiem `Authorization: Bearer <JWT>`. Do allowlisty
  w `netlify/functions/_cors.ts` dochodzą trzy domeny (+ `www`).
- **Odświeżanie treści:** po imporcie skrypt woła Netlify build hooki obu stron. Bez ISR, bez serwera.

## 3. Mapa stron i adresy

Angielski w katalogu głównym, polski pod `/pl/`, hiszpański pod `/es/` (jak w PR #25). Segmenty stron
indeksowanych są tłumaczone. Strony techniczne (konto, logowanie, druk) mają segment angielski z prefiksem języka
i `noindex`. Filtry w adresie: klucze angielskie, wartości to kody słowników (`?age=u12_u13&goal=possession&players=6`).
Strony z filtrami mają `canonical` do strony bez filtrów.

### Rondopedia (rondopedia.com)

| Podstrona | EN | PL | ES | Dostęp | Artboard |
| --- | --- | --- | --- | --- | --- |
| Start: wyszukiwarka 3 pytań + wyniki | `/` | `/pl/` | `/es/` | publiczna | [R-Start], [R-Start-m] |
| Biblioteka z filtrami | `/rondos/` | `/pl/ronda/` | `/es/rondos/` | publiczna | [R-Biblioteka], [R-Biblioteka-m] |
| Karta ronda (darmowe) | `/rondos/{slug}/` | `/pl/ronda/{slug}/` | `/es/rondos/{slug}/` | publiczna | [R-Rondo], [R-Rondo-m] |
| Karta ronda (Premium) | j.w. | j.w. | j.w. | zajawka / pełna z dostępem | [R-Premium] |
| Kolekcje | `/collections/` | `/pl/kolekcje/` | `/es/colecciones/` | publiczna | [R-Kolekcje] |
| Kolekcja | `/collections/{slug}/` | `/pl/kolekcje/{slug}/` | `/es/colecciones/{slug}/` | publiczna | [R-Kolekcja] |
| Blog / artykuł | `/blog/`, `/blog/{slug}/` | `/pl/blog/…` | `/es/blog/…` | publiczna | [R-Blog], [R-Artykul], [R-Artykul-m] |
| Premium i cennik | `/premium/` | `/pl/premium/` | `/es/premium/` | publiczna | [Cennik], [Cennik-m] |
| Logowanie | `/login` | `/pl/login` | `/es/login` | techniczna | [R-Login], [R-Login-m] |
| Moje konto (zapisane, plany, subskrypcja, ustawienia) | `/account` | `/pl/account` | `/es/account` | konto | [R-Konto], [R-Konto-m] |
| Plan treningu | `/account/plans/{id}` | `/pl/account/plans/{id}` | … | konto | [R-Plan], [R-Plan-m] |
| Karta A4 do druku | `/print/{code}` | `/pl/print/{code}` | … | konto | [R-Druk] |
| 404 | `404.html` | | | techniczna | [R-404] |

Na kanwie w [Mapa] druk ma adres `/print/{slug}`. W kodzie używamy kodu (`/print/r-001`), bo jest taki sam we
wszystkich językach i nie zmienia się po poprawce tytułu.

Etap 2 (SEO): statyczne strony zbiorcze `/rondos/age/{age}/` i `/rondos/goal/{goal}/` (np. „ronda dla U12”).

### Throwinpedia (throwinpedia.com)

| Podstrona | EN | PL | ES | Dostęp | Artboard |
| --- | --- | --- | --- | --- | --- |
| Start: mapa stref + wyniki | `/` | `/pl/` | `/es/` | publiczna | [T-Start], [T-Start-m] |
| Strefa | `/zones/{high\|middle\|low\|ultra-low}/` | `/pl/strefy/{wysoka\|srednia\|niska\|ultraniska}/` | `/es/zonas/{alta\|media\|baja\|ultrabaja}/` | publiczna | [T-Strefa], [T-Strefa-m] |
| Schemat autu | `/throw-ins/{slug}/` | `/pl/auty/{slug}/` | `/es/saques/{slug}/` | publiczna / Premium | [T-Aut], [T-Aut-m], [T-Premium] |
| Blog / artykuł | `/blog/…` | `/pl/blog/…` | `/es/blog/…` | publiczna | [T-Blog], [T-Artykul] |
| Premium i cennik | `/premium/` | `/pl/premium/` | `/es/premium/` | publiczna | [T-Cennik] |
| Logowanie | `/login` | … | … | techniczna | [T-Login] |
| Moje konto | `/account` | … | … | konto | [T-Konto] |
| Plan autów na mecz | `/account/match-plans/{id}` | … | … | konto | [T-Plan], [T-Plan-m] |
| Karta A4 | `/print/{code}` | … | … | konto | [T-Druk] |
| 404 | `404.html` | | | techniczna | [T-404] |

Strefa „Wiele stref” (`several`) nie ma własnej strony; schematy z nią pokazują się na każdej stronie strefy
z etykietą „kilka stref”.

### Tactics Made Clear (tacticsmadeclear.store)

| Podstrona | EN | PL | ES | Dostęp | Artboard |
| --- | --- | --- | --- | --- | --- |
| Start: integrator (3 narzędzia, Pass, e-booki, O mnie) | `/` | `/pl/` | `/es/` | publiczna | [Store], [Store-m] |
| O mnie | `/about/` | `/pl/o-mnie/` | `/es/sobre-mi/` | publiczna | [S-Omnie], [S-Omnie-m] |
| E-book | `/ebooks/{slug}/` | `/pl/e-booki/{slug}/` | `/es/ebooks/{slug}/` | publiczna | [S-Ebook], [S-Ebook-m] |
| Pass i cennik | `/pass/` | `/pl/pass/` | `/es/pass/` | publiczna | [Cennik] |
| Dokumenty prawne | `/legal/{terms\|privacy\|cookies\|refunds\|company}/` | `/pl/prawne/{regulamin\|prywatnosc\|cookies\|zwroty\|dane-firmy}/` | `/es/legal/…` | publiczna | [Prawne], [Prawne-m] |
| Konto i płatności | `/account` | … | … | konto | [S-Konto], [S-Konto-m] |
| Po zakupie | `/welcome` | … | … | techniczna | [S-Sukces] |
| Logowanie | `/login` | … | … | techniczna | [S-Login] |
| 404 | `404.html` | | | techniczna | [S-404] |

Wersja polska dokumentów prawnych jest wiążąca; EN i ES to tłumaczenia z dopiskiem o tym.

### Wspólne dla wszystkich stron

- `hreflang` dla każdej podstrony, dla której istnieje tłumaczenie (`drill_translations.is_complete`), plus
  `x-default` = EN. Jeśli ćwiczenie nie ma wersji ES, strona ES nie powstaje i nie ma jej w `hreflang`.
- `sitemap.xml` z wszystkimi stronami publicznymi i datą `updated_at`. `robots.txt` blokuje `/account`, `/print`, `/login`.
- Stare slugi z `drill_slug_aliases` trafiają do `_redirects` jako 301.
- `www` → domena główna (Netlify). Obrazy OG generowane przy imporcie (`packages/board-svg` → PNG).
- Dane strukturalne: `BreadcrumbList` wszędzie, `Article` dla bloga, `Person` na O mnie, `Product`+`Offer` na cenniku.
  Dla kart ćwiczeń bez `HowTo` (Google go już nie pokazuje); wystarczy dobry `title`, `description` i OG.

## 4. Model danych

Szczegóły kolumn, ograniczeń i polityk: [`schema-draft.sql`](./schema-draft.sql). Wszystko w istniejącym projekcie
Supabase, schemat `public`, migracja tylko plikiem i `supabase db push`.

| Tabela | Po co | Kto czyta | Kto pisze |
| --- | --- | --- | --- |
| `dictionary_terms` | słowniki z zakładek „Słowniki” (kod + PL/EN/ES) | wszyscy | migracja / import |
| `drills` | jedno ćwiczenie (rondo albo aut): kod, status, dostęp, cele, wiek, poziom | wszyscy (opublikowane) | import |
| `drill_editorial` | „Źródło / inspiracja”, „Notatki”, wiersz arkusza | nikt poza service_role | import |
| `rondo_details` | format, rodzaj ronda, pozycyjne, liczba graczy, kształt pola, czas | wszyscy | import |
| `throwin_details` | strefa, strona, rodzaj rozwiązania, kierunek, zawodnicy w akcji | wszyscy | import |
| `drill_translations` | slug, tytuł, zajawka, pole, sprzęt, SEO w danym języku | wszyscy | import |
| `drill_contents` | pełna treść: opis, kroki, role, sygnał, coaching, błędy, progresje, warianty | darmowe: wszyscy; Premium: z dostępem | import |
| `drill_assets` | dokument TMC Studio (diagram) i link do wideo | j.w. | import |
| `drill_slug_aliases` | stare slugi do przekierowań | wszyscy | import |
| `collections` (+ `_translations`, `_items`) | kolekcje rond, kolejność, „Dlaczego tutaj” | wszyscy | import |
| `saved_drills` | zapisane ćwiczenia | właściciel | właściciel |
| `training_plans` (+ `_items`) | plan treningu (ronda) i plan autów na mecz | właściciel | właściciel (limit Free) |
| `entitlements` | subskrypcje Premium / Pass ze Stripe | właściciel | webhook Stripe |
| `subscribers` | newsletter i listy e-booków (double opt-in) | nikt poza service_role | funkcja `subscribe` |
| `profiles` (istnieje) | `subscription_tier`: Pass ustawia `pro` w TMC Studio | jak dziś | webhook |
| `projects` (istnieje) | kopia ćwiczenia po „Otwórz w TMC Studio” | jak dziś | aplikacja TMC |

Mapowanie kolumn arkusza → baza:

| „Moje ronda” | Baza | | „Moje auty” | Baza |
| --- | --- | --- | --- | --- |
| ID | `drills.code` | | ID | `drills.code` |
| Status | `drills.status` (mapa w §6) | | Status | `drills.status` |
| Nazwa PL / Name EN / Nazwa ES | `drill_translations.title` (pl/en/es) | | Nazwa PL / EN / ES | `drill_translations.title` |
| Format | `rondo_details.format` | | Strefa | `throwin_details.zone` |
| Rodzaj ronda | `rondo_details.rondo_type` | | Strona | `throwin_details.side` |
| Cel główny | `drills.main_goal` | | Rodzaj rozwiązania | `throwin_details.solution_type` |
| Cele dodatkowe | `drills.extra_goals` + `drill_translations.tags` | | Cel główny / Cele dodatkowe | `drills.main_goal` / `extra_goals` + `tags` |
| Liczba graczy | `rondo_details.players` | | Zawodnicy w akcji | `throwin_details.players_in_action` |
| Wiek / Poziom | `drills.age_groups` / `level` | | Wiek / Poziom | `drills.age_groups` / `level` |
| Kształt pola | `rondo_details.field_shape` | | Sygnał (kod) | `drill_contents.signal` |
| Wymiary pola / Sprzęt | `drill_translations.area` / `equipment` | | Ustawienie wyjściowe | `drill_contents.setup` + `roles` |
| Opis i zasady (PL) / Description (EN) | `drill_contents.description` | | Przebieg krok po kroku (PL/EN) | `drill_contents.steps` |
| Progresja – łatwiej / trudniej | `drill_contents.easier` / `harder` | | Warianty / decyzje | `drill_contents.variants` |
| Punkty coachingowe / Typowe błędy | `coaching_points` / `mistakes` | | Zabezpieczenie | `drill_contents.safety` |
| Czas (seria / przerwa) | `rondo_details.work_min/rest_min/sets` + `duration_note` | | Ćwiczenie treningowe | `drill_contents.practice` |
| Wideo (link) | `drill_assets.video_url`, `drills.has_video` | | Punkty coachingowe / Typowe błędy | `coaching_points` / `mistakes` |
| Diagram (plik / link) | `drill_assets.board_document` (kopia projektu TMC) | | Wideo / Diagram TMC Studio | `drill_assets` |
| Źródło / inspiracja, Notatki | `drill_editorial` | | Źródło, Notatki | `drill_editorial` |
| Pozycyjne? | `rondo_details.positional` | | Kierunek wrzutu | `throwin_details.throw_direction` |
| Innowacyjność | `drills.innovation` | | Innowacyjność | `drills.innovation` |
| **brak → dodać kolumnę „Dostęp”** (Darmowe / Premium) | `drills.access` | | **brak → dodać „Dostęp”** | `drills.access` |

## 5. Dostęp i RLS

| Treść | Gość | Darmowe konto | Premium biblioteki | Pass |
| --- | --- | --- | --- | --- |
| Darmowe ćwiczenie w całości (z diagramem i wideo, jeśli jest) | ✓ | ✓ | ✓ | ✓ |
| Ćwiczenie Premium | zajawka | zajawka | ✓ w swojej bibliotece | ✓ |
| Zapisywanie | — | ✓ | ✓ | ✓ |
| Karta A4 / PDF | — | ✓ (darmowe ćwiczenia) | ✓ | ✓ |
| Plan treningu / plan na mecz | — | do 3 planów na bibliotekę (D3) | bez limitu | bez limitu |
| Otwórz w TMC Studio | jako gość (1 projekt lokalnie) | TMC Free | TMC Free | TMC Pro |

Zasady techniczne:

- Każda tabela ma RLS. Tabele bez polityki dla `anon`/`authenticated` (`drill_editorial`, `subscribers`) są
  dostępne tylko dla `service_role` (skrypt importu lokalnie/CI, funkcje Netlify).
- `has_library_access(library)` to `SECURITY DEFINER` z `SET search_path = ''`, sprawdzeniem `auth.uid()` i
  `REVOKE … FROM PUBLIC, anon` (CLAUDE.md, pkt 2). Polityki Premium są wyłącznie `TO authenticated`.
- Okres łaski 3 dni po `current_period_end` i status `past_due` dają dalej dostęp (Stripe ponawia płatność).
- Limit planów pilnuje trigger w bazie (`plan_limit_reached`), a UI pokazuje to wcześniej licznikiem „2 z 3 planów”.
- Po migracji: advisor Supabase (security) i testy pgTAP (lista w TASKS, C2-2).

## 6. Import z arkuszy

Skrypt `scripts/content/import.ts` (pakiet `@tmc/content`), uruchamiany przez Krystiana lokalnie albo w GitHub
Actions (`workflow_dispatch`). Klucz `service_role` tylko w sekretach CI albo w lokalnym `.env.content` (w `.gitignore`).

1. **Wejście:** CSV pobrany z zakładki „Moje ronda” / „Moje auty” (Plik → Pobierz → CSV). Etap 2: odczyt prosto
   z Google Sheets API kontem serwisowym tylko do odczytu.
2. **Walidacja (tryb `--dry-run` domyślnie):**
   - ID musi pasować do `R-\d{3}` / `A-\d{3}`; wiersze typu „R-001 (przykład)” są pomijane z ostrzeżeniem.
   - Słowniki mapowane po etykiecie PL (bez rozróżniania wielkości liter, z normalizacją myślników `-`/`–`);
     nieznana etykieta = błąd wiersza. Wiele wartości oddzielonych przecinkiem (Wiek, Cele dodatkowe).
   - „Cele dodatkowe” spoza słownika (np. „komunikacja”) idą do `tags` jako tekst, z ostrzeżeniem.
   - Listy (punkty coachingowe, błędy, progresje, warianty) dzielone po `;` albo nowej linii; jeśli ich nie ma,
     po `, ` z ostrzeżeniem. Zalecenie dla arkusza: rozdzielać średnikiem.
   - „Przebieg krok po kroku” dzielony po `1)`, `2)`… na `steps[]`. „Ustawienie wyjściowe” dzielone po `;`
     na `roles[]` (`„7 – narożnik 16”` → `{ no: "7", task: "narożnik 16" }`).
   - „Czas (seria / przerwa)” → `work_min` (górna wartość zakresu), `rest_min`; pełny tekst do `duration_note`.
   - Status „Gotowe” wymaga: tytułu PL, opisu PL, celu głównego, wieku, poziomu, dostępu i diagramu.
3. **Zapis:** upsert po `code`; tłumaczenia po `(drill_id, locale)`. Slug z tytułu (transliteracja ą→a, ł→l…),
   po publikacji stały; zmiana tytułu nie zmienia sluga, chyba że z flagą `--reslug` (wtedy wpis do `drill_slug_aliases`).
4. **Diagram:** kolumna „Diagram” zawiera link lub ID projektu TMC Studio. Import kopiuje `projects.document`
   do `drill_assets.board_document`, waliduje `validateBoardDocument` (`@tmc/core`) i renderuje miniaturę
   (`packages/board-svg`): darmowe = pierwszy krok w całości, Premium = samo ustawienie bez strzałek.
   Miniatury i obrazy OG trafiają do publicznego bucketu `content-thumbs`.
5. **Tłumaczenia:** arkusz ma po angielsku tylko nazwę, opis i przebieg. Resztę (EN i ES) przygotowuje Gemini jako
   pliki `content/translations/{code}.{en,es}.json` w PR; Krystian zatwierdza w review. Import łączy arkusz z tymi
   plikami i ustawia `is_complete` tylko, gdy wszystkie pola danego języka są wypełnione.
6. **Kolekcje:** nowa zakładka „Kolekcje” w arkuszu rond: ID (K-001), Nazwa PL/EN, Dostęp, Wiek, Opis PL/EN,
   Ronda (kody po przecinku w kolejności), Dlaczego tutaj (PL, po `;` w tej samej kolejności).
7. **Raport:** liczba nowych/zmienionych/pominiętych wierszy, lista ostrzeżeń z numerem wiersza. Na końcu
   (bez `--dry-run`) wywołanie build hooków Netlify obu stron.

Mapa statusów: „Do klasyfikacji” → `draft`, „W opracowaniu” → `in_progress`, „Gotowe” → `ready`,
„Duplikat / odrzucone” → `archived`. Publicznie widać tylko `ready`.

## 7. Diagramy i TMC Studio

- **Rysowanie:** Krystian rysuje ćwiczenie w TMC Studio (projekt typu ćwiczenie, nazwa zaczyna się od kodu,
  np. „R-001 Dziadek 4v2”). Link wkleja do kolumny „Diagram”.
- **Wyświetlanie:** `packages/board-svg` renderuje `BoardDocument` do SVG (boisko `#2D8A3E`, nasi w kolorze marki,
  rywale navy, podania przerywane białe, numery kroków jak na [T-Aut]). Ten sam renderer służy do: karty ćwiczenia,
  przewijania kroków autu, karty A4, miniatur i OG. Bez Konvy, bez `window` (działa w prerenderze i w Node).
- **„Otwórz w TMC Studio”:** link `https://tmcstudio.app/import/drill/{code}?lang=pl&utm_source=…`. Nowa trasa
  w `apps/web`:
  1. pobiera `drill_assets` + `drill_contents` + `drill_translations` (ta sama baza; RLS daje Premium tylko z dostępem),
  2. tworzy projekt `projectType: 'exercise'` z `exerciseDetails`:
     `durationMinutes` = sets × (work + rest) albo 12, `players` = format + liczba, `category` = rodzaj ronda /
     rodzaj rozwiązania, `objective` = cel główny + dodatkowe, `organization` = opis + pole + ustawienie,
     `coachingPoints` = punkty, `progression` = „Łatwiej: … / Trudniej: …” albo warianty, `equipment` = sprzęt,
  3. gość: projekt lokalny (limit gościa 1), Free: zwykłe limity i `LimitReachedModal`.
  Wszystkie nowe teksty w `packages/ui/src/locales/{en,pl,es}.ts` (CLAUDE.md, pkt 4).
- **Eksport planu treningu do TMC:** sesja (`projectType: 'session'`). Problem: plan z 4 rondami utworzyłby
  4 projekty ćwiczeń i przekroczył limit TMC Free (3 na typ). Rekomendacja (decyzja D6): sesja z osadzonym
  `previewDocument` dla każdej pozycji bez tworzenia osobnych ćwiczeń, co wymaga, by
  `SessionExerciseItem.projectId` był opcjonalny (zmiana w `@tmc/core` + test walidacji).

## 8. Konto i logowanie

- Ten sam Supabase Auth: Google (PKCE, jak w `docs/AUTH_FLOW.md`) i link na e-mail (magic link). Bez haseł na
  stronach treści.
- Sesja jest osobna na każdej domenie (localStorage per origin). Na każdej stronie logujesz się osobno tym samym
  kontem; [R-Login] mówi to wprost („To samo konto co TMC Studio”). Wspólne logowanie między domenami to etap 2.
- Supabase → URL Configuration: dodać `https://rondopedia.com/auth/callback`, `https://throwinpedia.com/auth/callback`,
  `https://tacticsmadeclear.store/auth/callback` (+ `/pl/`, `/es/` nie są potrzebne: język wraca w parametrze `next`).
- Szablon e-maila logowania w Supabase jest jeden na projekt, więc musi być neutralny („Tactics Made Clear”)
  z nazwą strony, z której przyszło logowanie. Czy szablon Supabase pozwala na warunek po `RedirectTo`, trzeba
  sprawdzić w C5-1; jeśli nie, zostaje jeden neutralny wygląd [Emaile, 1].
- **Usunięcie konta:** istniejąca funkcja `delete-account` już anuluje wszystkie subskrypcje klienta Stripe;
  nowe tabele mają `ON DELETE CASCADE` od `profiles`. Dopisać test, że po usunięciu nie zostają wiersze
  w `saved_drills`, `training_plans`, `entitlements`. Listy mailingowe: usunięcie po e-mailu w tej samej funkcji.
- **Eksport danych** ([S-Konto] → Dane i prywatność): nowa funkcja `export-account-data` zwraca JSON z profilem,
  zapisanymi, planami, subskrypcjami i zapisami na listy.

## 9. Płatności (Stripe, to samo konto LIVE co TMC Studio)

Produkty (nowe, ceny to PROPOZYCJA do decyzji D2):

| Produkt Stripe | `metadata.product` | Miesięcznie | Rocznie | Co daje |
| --- | --- | --- | --- | --- |
| Rondopedia Premium | `rondo_premium` | 19 zł | 190 zł | ronda i kolekcje Premium, plany bez limitu |
| Throwinpedia Premium | `throwin_premium` | 19 zł | 190 zł | auty Premium, plany na mecz bez limitu |
| Tactics Made Clear Pass | `pass` | 49 zł | 490 zł | obie biblioteki + TMC Studio Pro |

- Ceny wielowalutowe (`currency_options`: PLN, EUR, USD); kwoty EUR/USD do ustalenia razem z cenami.
- 7 dni próby (`subscription_data.trial_period_days`) raz na osobę i produkt: funkcja sprawdza, czy w
  `entitlements` był już ten produkt. Zwrot bez pytań 14 dni od pierwszej płatności (ręcznie w Stripe, opis w Regulaminie).
- `create-checkout` dostaje parametr `product` + `cycle`, używa istniejącego `profiles.stripe_customer_id`
  (jeden klient na osobę), `success_url` tylko z allowlisty originów: `https://{domena}/{lang}/welcome?product=…`
  (strony treści przekierowują na [S-Sukces] lub własny baner po powrocie).
- `create-portal-session` przyjmuje `return_url` z tej samej allowlisty, żeby [R-Konto] / [T-Konto] / [S-Konto]
  otwierały portal Stripe bez przechodzenia na inną domenę.
- **Webhook** (`stripe-webhook.ts`): dla cen z nowych produktów zapisuje/aktualizuje wiersz w `entitlements`
  (upsert po `stripe_subscription_id`). `subscription_tier` w `profiles` liczony od nowa ze **wszystkich**
  aktywnych subskrypcji klienta: `team` > `pro` (TMC Pro albo Pass) > `free`. Dzisiaj tier ustawia pojedyncze
  zdarzenie; bez tej zmiany anulowanie Passa zdjęłoby komuś opłacone TMC Pro. Test na ten przypadek obowiązkowy.
- Nowe zdarzenia: `customer.subscription.trial_will_end` → e-mail „próba kończy się za 3 dni”,
  `invoice.payment_failed` → e-mail „płatność nie przeszła” (dziś tylko log).
- Stripe Tax jak w `docs/STRIPE_TAX_SETUP.md`. Faktury i historia płatności z portalu Stripe.

### Co się nie zmienia w sprzedaży TMC Studio

- Plany TMC Pro i Team, ich ceny Stripe, cennik i checkout na tmcstudio.app działają dalej bez zmian. Ktoś, kto chce
  tylko TMC Studio, kupuje je jak dziś i nie widzi nic z nowych stron.
- Aplikacja TMC czyta dalej wyłącznie `profiles.subscription_tier`. Premium bibliotek nie zmienia tieru; Pass ustawia `pro`.
  TMC Pro sam nie daje Premium bibliotek (opcjonalny rabat na Pass dla klientów TMC Pro = osobna decyzja).
- Stan kodu z 2026-12-10: `create-checkout` przyjmuje tylko cztery ceny TMC (allowlista), a webhook dla nieznanej ceny
  rzuca błąd, więc nowych produktów nie da się kupić ani nie zepsują tieru, dopóki nie wejdą zmiany z C6-2/C6-3.
  Kolejność: najpierw wdrożony webhook z `entitlements`, potem nowe ceny w allowliście checkoutu.
- (Zrobione w C6-3: webhook liczy tier ze wszystkich subskrypcji.) Wcześniej `findActiveSubscriptionForCustomer` brał pierwszą aktywną znaną subskrypcję; po dodaniu Passa trzeba było wybierać
  najwyższy tier (`team` > `pro`), co jest częścią C6-3.
- Portal Stripe: do konfiguracji portalu dodać nowe produkty (zmiana planu miesiąc/rok), inaczej pozwoli tylko anulować.

## 10. E-maile (Postmark, nadawca z domeny tacticsmadeclear.store)

Wygląd i treść: [Emaile]. Szablony jako pliki w repo (`docs/EMAIL_DELIVERY_AND_TEMPLATES.md`), aliasy w Postmark.

| # | E-mail | Wyzwalacz | Strumień |
| --- | --- | --- | --- |
| 1 | Link do logowania | Supabase Auth (SMTP Postmark) | transactional |
| 2 | Powitanie z 3 krokami | pierwszy `checkout.session.completed` dla produktu | transactional |
| 3 | Próba kończy się za 3 dni | `customer.subscription.trial_will_end` | transactional |
| 4 | Płatność nie przeszła | `invoice.payment_failed` | transactional |
| 5 | Potwierdź zapis (e-book / newsletter) | funkcja `subscribe` | transactional |
| 6 | Konto usunięte | `delete-account` | transactional |

Newsletter (wysyłki zbiorcze) dopiero po decyzji o narzędziu; wtedy osobny strumień `broadcast` z wypisem jednym kliknięciem.

## 11. Newsletter i e-booki

- [S-Ebook] „50 rond na cały sezon”: etap 1 = lista oczekujących z wyborem języka. Funkcja Netlify `subscribe`
  (rate limit jak `_rateLimit.ts`, honeypot), zapis do `subscribers` z wersją treści zgody, e-mail #5 z tokenem,
  potwierdzenie `confirm-subscription?token=…` ustawia `confirmed_at`. Wypis: link z tokenem w każdym mailu.
- Etap 2 = sprzedaż: płatność jednorazowa Stripe, tabela `ebook_purchases`, prywatny bucket `ebooks`,
  pobranie przez podpisany URL ważny 10 minut. Nie budować przed decyzją o premierze e-booka.

## 12. Blog

- Markdown w repo: `apps/{rondo,auty}/content/blog/{locale}/{slug}.md` z frontmatter (`title`, `description`,
  `date`, `author`, `tags`, `cover`, `translations` – slugi w innych językach).
- Osadzanie ćwiczenia w tekście: `::drill{code="R-001"}` → karta jak w [R-Artykul] (dane z bazy przy buildzie).
- Prerender jak reszta stron, RSS `/blog/rss.xml`, autor zawsze z ramką z [R-Artykul] (fakty z §1.7).
- Teksty pisze Krystian; drobne poprawki i formatowanie VS Code; tłumaczenia ES Gemini.

## 13. Druk A4

- Trasa `/print/{code}` w SPA, wymaga darmowego konta. Arkusz A4 (794 × 1123 px przy 96 dpi), `@page { size: A4; margin: 12mm }`.
- Przełącznik „Kolor / Oszczędny” (oszczędny: białe boisko, linie szare) i przyciski „PDF” / „Drukuj” (oba
  `window.print()`; PDF to „Zapisz jako PDF” przeglądarki).
- Treść karty: [R-Druk] (fakty, opis, coaching, błędy, progresje, miejsce na notatki, QR do strony ćwiczenia)
  i [T-Druk] (sygnał, diagram z numerami kroków, wszystkie kroki, role). QR generowany w przeglądarce (`qrcode`, MIT).
- Druk planu: ta sama trasa dla planu (`/print/plan/{id}`), jedna kartka na plan treningu / plan meczowy.

## 14. Wygląd

- Kolory v2 (kanwa [Marka]): wspólne navy `#0B1220`, slate `#475569`, linie `#E2E8F0`, tło `#F6F7F9`, font Inter.
  Rondopedia pomarańcz `#FF6B2C` (tekst `#C2410C`, tło `#FFF1EA`); Throwinpedia kobalt `#2B5BFF` (na ciemnym
  `#8FA8FF`, tło `#EEF2FF`); TMC / sklep mięta `#12CFA0` (tekst `#087A5E`, na ciemnym `#2EE6A6`).
- **Zmiana względem PR #25:** szkielet ma bursztyn `#E8930C` i niebieski `#2563EB`; trzeba podmienić na kolory v2
  (zadanie C1-2).
- Logo: granatowy zaokrąglony kwadrat z symbolem + wordmark „Rondo|pedia”, „Throwin|pedia” z „pedia” w kolorze
  marki. Pliki SVG do wyeksportowania z artboardu [Marka] do `brand/rondopedia/`, `brand/throwinpedia/`.
- Komponenty wspólne w `packages/site-kit` (nagłówek z „Moje konto”, stopka z „Pomoc i prawo”, dolny pasek
  na telefonie, karta ćwiczenia, chipy filtrów, dolny arkusz filtrów na telefonie, paywall, licznik planów,
  baner „narysowano w TMC Studio”). Każdy artboard ma wersję 390 px tam, gdzie układ się zmienia.

## 15. Analityka i jakość

- Plausible (bez cookies) na każdej domenie. Zdarzenia: `search`, `filter`, `drill_view`, `save`, `print`,
  `plan_create`, `open_in_tmc`, `paywall_view`, `checkout_start`, `checkout_success`, `subscribe`.
- Sentry w części SPA (konto, plany, Premium); statyczne strony bez Sentry.
- Budżet wydajności: strona ćwiczenia < 100 kB JS przy pierwszym wejściu, LCP < 2 s na 4G, Lighthouse ≥ 95 (SEO, a11y).
- Testy: unit (parsery importu, routing, mapowanie słowników, `board-svg`), pgTAP (RLS i limit planów),
  E2E Playwright (gość widzi darmowe w całości i zajawkę Premium; Free zapisuje i drukuje; 4. plan zablokowany;
  checkout w trybie testowym Stripe odblokowuje Premium).

## 16. Prawo

- Jeden komplet dokumentów na tacticsmadeclear.store ([Prawne]): Regulamin, Polityka prywatności, Cookies,
  Zwroty i odstąpienie, Dane firmy. Strony treści linkują do nich w stopce.
- Do uzupełnienia przed startem płatności: kapitał zakładowy spółki na stronie, akceptacja treści przez prawnika,
  decyzja prawnika o banerze zgody dla Plausible (działa bez cookies).
- Treści cudze: tylko linki w „Katalogu”, nic publicznie. Zdjęcia i klipy klubów tylko za zgodą.

## 17. Otwarte decyzje (Krystian)

| # | Decyzja | Rekomendacja |
| --- | --- | --- |
| D1 | Sklep tacticsmadeclear.store: nowy `apps/store` w monorepo czy dotychczasowe repo `tacticsmadeclear.store` | `apps/store` w monorepo (wspólny site-kit, jedno CI); stare repo zarchiwizować po starcie |
| D2 | Ceny Premium i Pass (PLN, EUR, USD) | 19 / 190 zł, Pass 49 / 490 zł; EUR/USD ustalić razem |
| D3 | Limit darmowego konta | 3 plany na bibliotekę, zapisane bez limitu |
| D4 | Hosting wideo Premium | Vimeo z ograniczeniem domen albo Bunny Stream; YouTube „niepubliczny” tylko dla darmowych |
| D5 | Język startu | PL + EN na start; ES po tłumaczeniu min. 20 ćwiczeń |
| D6 | Eksport planu do TMC Studio | sesja z osadzonymi podglądami (zmiana `SessionExerciseItem.projectId` na opcjonalny) |
| D7 | Minimalna treść na start | Rondopedia 30 rond (w tym 8 Premium), Throwinpedia 20 autów (w tym 6 Premium) |
| D8 | O mnie: aktualne role, zdjęcie, link do Google Scholar | do potwierdzenia przez Krystiana |

## 18. Ryzyka

- **Treść jest wąskim gardłem.** Dziś w arkuszach są 1 rondo (przykład) i 2 auty. Bez ~30/20 ćwiczeń strony nie
  mają sensu w SEO. Plan zakłada, że wypełnianie arkuszy idzie równolegle od C2.
- **Premium w statycznym HTML** to najczęstszy błąd w takich serwisach. Test E2E: pobrać HTML strony Premium
  bez sesji i sprawdzić, że nie zawiera tekstu kroków ani `board_document`.
- **Tier w `profiles` liczony od jednego zdarzenia** (§9). Bez przeliczania ze wszystkich subskrypcji Pass psuje TMC Pro.
- **Logowanie na trzech domenach** to tarcie. Akceptowalne w v1; mierzyć `login` na każdej domenie.
- **Wspólna baza z TMC Studio:** migracja dotyka produkcji. Dlatego tylko pliki migracji, pgTAP i advisor (CLAUDE.md).
