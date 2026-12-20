# Rondopedia, Throwinpedia i Tactics Made Clear — zadania wdrożeniowe

Kolejność wykonania planu z [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md). Zasada z `CLAUDE.md`: nie zaczynaj
etapu N+1, dopóki zadania oznaczone **P0** z etapu N nie są zamknięte. Każde zadanie = osobny PR do `main`,
merge robi Krystian po zielonym CI.

Właściciele zgodnie z podziałem z dokumentu „00 Integracja” na Dysku: **Claude** = baza, migracje, architektura;
**Codex** = zadania opisane poniżej przez PR; **VS Code** (OpenRouter, np. DeepSeek) = drobne UI i teksty;
**Krystian** = decyzje, treść, konta zewnętrzne (Stripe, Netlify, Supabase dashboard).
Od 2026-12-10 Gemini jest wstrzymany (brak limitów): tłumaczenia ES i research przejmuje Claude.
Przegląd i merge PR-ów po zielonym CI robi Claude (decyzja Krystiana z 2026-12-10).

**Stan 2026-12-16.** ✅ = zmergowane do `main` (PR): C1-1 #24/#25, C1-2 #27, C1-3 #32, C1-4 #34, C2-1/C2-2 #28, C2-3 #30,
C2-4 #38, C3-1 #35, C3-2 #41, C3-3 #40, C4-1 #42, C4-8 #43, C4-6/C4-7/C4-12 #44, C5-1 #48, C7-1/C7-2 #49, C5-2 #54, C4-3 #55,
C6-2 #56, C5-3 #60 (migracja na produkcji), C4-2/C4-4/C4-9/C4-10/C7-5 przez #64, C5-5 #65, C4-5/C4-11 #67,
C5-6 #69, C6-5 #71/#72, C5-7 #74, C6-4 #79 (zakup z mockiem Stripe), analityka i zgoda #80, C7-3 #82, C5-4 #78 (migracja na produkcji). C6-1: produkty i ceny LIVE założone 2026-12-16
(ID w `WORKFLOWS.md` §5), w kodzie w PR #85, który mergujemy wieczorem razem z testem zakupu LIVE. C8-2: straż „Premium nie w HTML/API” na produkcji (job Premium content guard).
Strony prawne C7-4 mają teksty TMC Studio (#50), czekają na prawnika.

**Kolejka 2026-12-16 od 11:20.** Każdy agent we własnym `git worktree`. Codex A: E2E ścieżek użytkownika (C8-2),
audyt C1-4 i C3-1 zakończony. Codex B: zgodność z projektem i telefon, potem dostępność (axe).
VS Code: slug bloga ES w ASCII → Lighthouse ≥ 95. Claude: przegląd i merge, Stripe LIVE (`WORKFLOWS.md` §5),
CHANGELOG (C8-4).
Krystian (na koniec, przed C8-1): C3-4.

Rozmiar: S ≈ do pół dnia agenta, M ≈ 1–2 dni, L ≈ 3+ dni.

## Jak dać zadanie agentowi

```
Przeczytaj AGENTS.md, CLAUDE.md i docs/content-sites/IMPLEMENTATION_PLAN.md (sekcje podane w zadaniu).
Zrób zadanie <ID> z docs/content-sites/TASKS.md. Wygląd: artboardy <nazwy> na kanwie
https://claude.ai/artifact/JMLeJquybspTmwBL9VGKm4 (desktop 1440 i telefon 390).
Spełnij wszystkie kryteria odbioru i Definition of Done z CLAUDE.md. Otwórz PR do main, nie merguj.
```

Wspólne kryteria odbioru każdej podstrony (nie powtarzam ich w zadaniach):

- Układ zgodny z artboardem desktop i 390 px; brak poziomego przewijania od 360 px.
- Teksty w `apps/<app>/src/site.ts` (strony) albo `packages/ui/src/locales` (tylko TMC Studio), w PL i EN; ES gdy jest tłumaczenie.
- `title`, `description`, `canonical`, `hreflang`, OG; strony techniczne z `noindex`.
- Dostępność: kontrast AA, focus widoczny, przyciski z etykietami, nawigacja klawiaturą.
- `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build` zielone.

---

## C0. Decyzje i przygotowanie treści (Krystian)

| ID | Zadanie | Wynik |
| --- | --- | --- |
| C0-1 **P0** | Decyzje D1–D8 z planu §17 | wpis w „Dzienniku decyzji” na Dysku |
| C0-2 **P0** | W obu arkuszach dodać kolumnę „Dostęp” (Darmowe / Premium) z listą rozwijaną | kolumna AC w „Moje ronda” i „Moje auty” |
| C0-3 | W arkuszu rond dodać zakładkę „Kolekcje” (kolumny: §6 pkt 6 planu) | zakładka z 1 przykładem |
| C0-4 | Ustalić zasadę wpisywania list: punkty, błędy, progresje rozdzielane średnikiem | notka w nagłówku arkusza |
| C0-5 | Usunąć albo poprawić wiersz „R-001 (przykład)” (ID musi być `R-001`) | poprawny ID |

## C1. Fundament stron

| ID | Kto | Rozmiar | Zadanie | Kryteria odbioru |
| --- | --- | --- | --- | --- |
| C1-1 **P0** ✅ | Krystian | S | Merge PR #24 i #25; w Netlify dwie witryny (base `apps/rondo`, `apps/auty`) i domeny (`docs/CONTENT_SITES.md`) | rondopedia.com i throwinpedia.com pokazują szkielet po HTTPS, `www` przekierowuje |
| C1-2 **P0** ✅ | VS Code | S | Kolory v2 i logo: akcenty `#FF6B2C` / `#2B5BFF` zamiast `#E8930C` / `#2563EB`, logo SVG i favicony z [Marka] do `brand/` i `apps/*/public` | kolory jak w planie §14; logo czytelne w 16 px; kontrast AA tekstu akcentowego (`#C2410C`, `#2B5BFF` na białym) |
| C1-3 **P0** ✅ | Codex | M | `site-kit`: tłumaczone segmenty adresów (tabela §3), `hreflang` per podstrona, sitemap ze stronami dynamicznymi, `robots.txt` blokujący `/account`, `/print`, `/login`, `_redirects` z aliasów | testy w `routes.test.ts` dla każdej trasy z §3 w 3 językach; sitemap waliduje się |
| C1-4 **P0** ✅ | Codex | M | Wspólne komponenty `site-kit`: nagłówek (gość / zalogowany z „Moje konto”), stopka z „Pomoc i prawo”, dolny pasek na telefonie, karta ćwiczenia, chipy, dolny arkusz filtrów, paywall, licznik planów, baner „narysowano w TMC Studio” | strona `/_kit` (tylko w trybie dev) pokazuje wszystkie stany; zgodność z [R-Start], [T-Start], [R-Rondo] |

## C2. Baza danych (Claude)

| ID | Kto | Rozmiar | Zadanie | Kryteria odbioru |
| --- | --- | --- | --- | --- |
| C2-1 **P0** ✅ | Claude | M | Migracja z `schema-draft.sql` → `supabase/migrations/<ts>_add_content_library.sql` (+ seed słowników). Bucket `content-thumbs` | `pnpm test:db` zielone; `supabase db push` na prod dopiero po review Krystiana; advisor security bez nowych ostrzeżeń |
| C2-2 **P0** ✅ | Claude | M | pgTAP `supabase/tests/database/content_access.test.sql` | przypadki: anon czyta darmowe `drill_contents`/`drill_assets`, nie czyta Premium; authenticated bez subskrypcji nie czyta Premium; `rondo_premium` czyta Premium rond, nie autów; `pass` czyta oba; `past_due` czyta; `canceled` nie; nikt poza service_role nie czyta `drill_editorial` i `subscribers`; draft niewidoczny; `saved_drills`/plany tylko własne; 4. plan Free → `plan_limit_reached`, z Premium przechodzi; authenticated nie może wstawić `entitlements` |
| C2-3 ✅ | Claude | S | Typy TS z bazy (`supabase gen types`) do `packages/content/src/db.types.ts` | typy kompilują się w `apps/rondo`, `apps/auty`, `apps/web` |
| C2-4 ✅ | Claude | S | `label_es` dla wszystkich słowników (migracja danych) | żaden `label_es` nie jest pusty; Krystian zatwierdza w PR |

## C3. Import i diagramy

| ID | Kto | Rozmiar | Zadanie | Kryteria odbioru |
| --- | --- | --- | --- | --- |
| C3-1 **P0** ✅ | Codex | M | `packages/content`: parsery z planu §6 (listy, kroki `1)`, role `7 – …`, czas, slug z transliteracją, słowniki po etykiecie PL, statusy) | testy jednostkowe na prawdziwych wierszach R-001, A-001, A-002 (kopie w `__fixtures__`), w tym błędne ID i nieznana etykieta |
| C3-2 **P0** ✅ | Codex | M | `scripts/content/import.ts` (`pnpm content:import --file … [--apply] [--reslug]`): walidacja, raport, upsert, kopiowanie diagramu z `projects`, tłumaczenia z `content/translations`, build hooki. GitHub Action `content-import.yml` (`workflow_dispatch`, sekrety `SUPABASE_SERVICE_ROLE_KEY`, `NETLIFY_BUILD_HOOK_RONDO`, `NETLIFY_BUILD_HOOK_AUTY`) | domyślnie `--dry-run`; drugi import tego samego pliku nic nie zmienia; klucz `service_role` nigdzie poza CI i `.env.content` (w `.gitignore`) |
| C3-3 **P0** ✅ | Codex | L | `packages/board-svg`: `BoardDocument` → SVG (boisko, zawodnicy z numerami, piłka, strzałki podań przerywane, biegi ciągłe, strefy, numery kroków), tryb `setupOnly`, PNG dla OG (`@resvg/resvg-js` w Node) | testy snapshot na 3 dokumentach; działa bez DOM; wygląd jak diagramy na [R-Rondo] i [T-Aut] |
| C3-4 **P0** | Krystian | S | Narysować R-001, A-001, A-002 w TMC Studio, wkleić linki, uzupełnić „Dostęp”, status „Gotowe”; pierwszy import `--dry-run`, potem `--apply` | 3 ćwiczenia w bazie, miniatury w buckecie |
| C3-5 | Claude | S/ćw. | Tłumaczenia EN i ES jako `content/translations/{code}.{en,es}.json` (kształt: `packages/content/src/translations.ts`). Premium NIE w repo (publiczne): Dysk „TMC Centrum sterowania/Tłumaczenia Premium”, import czyta je przez `--translations <katalog>`. Zrobione: R-001, A-001 (repo), A-002 (Dysk) | `validateTranslationFile` bez błędów; `missingTranslationFields` puste względem wiersza z arkusza |

## C4. Strony publiczne

Rondopedia (`apps/rondo`):

| ID | Kto | Rozmiar | Podstrona | Kryteria odbioru (poza wspólnymi) |
| --- | --- | --- | --- | --- |
| C4-1 **P0** ✅ | Codex | M | Start [R-Start] | 3 pytania (zawodnicy, wiek, cel) filtrują indeks `/data/index.<locale>.json` bez przeładowania; wynik w adresie |
| C4-2 **P0** ✅ | Codex | M | Biblioteka [R-Biblioteka] | filtry ze słowników (zawodnicy, wiek, cel, rodzaj, poziom, pozycyjne, dostęp), aktywne pigułki, sortowanie, filtry w adresie, dolny arkusz na telefonie, pusty wynik z podpowiedzią |
| C4-3 **P0** ✅ | Codex | L | Karta ronda [R-Rondo] + Premium [R-Premium] | darmowe w całości w HTML; Premium: w HTML tylko zajawka (test E2E: brak tekstu kroków i `board_document`), po zalogowaniu z dostępem pełna treść z bazy; przyciski Zapisz, Do planu, Druk, Otwórz w TMC Studio |
| C4-4 ✅ | Codex | M | Kolekcje [R-Kolekcje] + Kolekcja [R-Kolekcja] | kolejność z `collection_items`, „Dlaczego tutaj”, przycisk „Zrób z tego plan treningu” (C5-3) |
| C4-5 ✅ | Codex | M | Blog [R-Blog] + Artykuł [R-Artykul] | Markdown z frontmatter, `::drill{code}`, spis treści, ramka autora, RSS |
| C4-6 **P0** ✅ | VS Code | S | Cennik [Cennik] | 3 plany + Pass, przełącznik miesiąc/rok, FAQ; ceny z jednego pliku konfiguracyjnego (po D2) |
| C4-7 ✅ | VS Code | S | 404 [R-404] | wyszukiwarka + 3 propozycje, `noindex` |

Throwinpedia (`apps/auty`):

| ID | Kto | Rozmiar | Podstrona | Kryteria odbioru (poza wspólnymi) |
| --- | --- | --- | --- | --- |
| C4-8 **P0** ✅ | Codex | M | Start [T-Start] | mapa 4 stref z podziałem 36/69/131 (viewBox 200), wybór strefy, celu i rodzaju filtruje wyniki |
| C4-9 **P0** ✅ | Codex | M | Strefa [T-Strefa] | 4 strony stref w 3 językach; filtry: strona, cel, rodzaj rozwiązania, kierunek, poziom, wiek, dostęp; „Wiele stref” na każdej stronie |
| C4-10 **P0** ✅ | Codex | L | Schemat autu [T-Aut] + Premium [T-Premium] | sygnał, ustawienie, przewijanie kroków (diagram podświetla krok), role, warianty, zabezpieczenie, ćwiczenie treningowe; Premium jak w C4-3 |
| C4-11 ✅ | Codex | S | Blog [T-Blog], [T-Artykul] | jak C4-5 |
| C4-12 **P0** ✅ | VS Code | S | Cennik [T-Cennik], 404 [T-404] | jak C4-6, C4-7 |

## C5. Konto i narzędzia

| ID | Kto | Rozmiar | Zadanie | Kryteria odbioru |
| --- | --- | --- | --- | --- |
| C5-1 **P0** ✅ | Codex + Krystian | M | Logowanie [R-Login], [T-Login], [S-Login]: link na e-mail i Google; callback; powrót na stronę, z której przyszło logowanie. Krystian dodaje redirect URLs w Supabase i sprawdza szablon e-maila (plan §8) | E2E: magic link na lokalnym Supabase (Inbucket) loguje i wraca pod `next`; brak haseł |
| C5-2 **P0** ✅ | Codex | M | Zapisywanie + Moje konto [R-Konto], [T-Konto] (Zapisane / Plany / Subskrypcja / Ustawienia) | serduszko działa na liście i karcie; stan po odświeżeniu; gość dostaje zachętę do logowania |
| C5-3 **P0** ✅ | Codex | L | Plan treningu [R-Plan] | dodawanie z zapisanych i „Pasują do celu”, własny blok, kolejność (przeciąganie + przyciski), ± minuty, suma czasu, licznik „2 z 3”, komunikat przy `plan_limit_reached` |
| C5-4 ✅ | Codex | L | Plan autów na mecz [T-Plan] | jeden schemat na strefę, sygnały z ostrzeżeniem o konflikcie (ten sam sygnał w 2 strefach), ściąga sygnałów, ćwiczenia na tydzień |
| C5-5 **P0** ✅ | Codex | M | Druk A4 [R-Druk], [T-Druk] + druk planu | podgląd 1:1 z A4, Kolor/Oszczędny, QR, jedna strona A4 w Chrome i Safari |
| C5-6 ✅ | Codex | M | `apps/web`: trasa `/import/drill/:code` i eksport planu (plan §7, decyzja D6) | ćwiczenie otwiera się jako projekt `exercise` z wypełnionymi `exerciseDetails`; gość i limity Free działają jak dziś; teksty w `packages/ui/src/locales`; test E2E |
| C5-7 ✅ | Claude | S | `export-account-data` + rozszerzenie testów `delete-account` | JSON zawiera nowe tabele; po usunięciu konta brak wierszy w nowych tabelach i w `subscribers` |

## C6. Płatności

| ID | Kto | Rozmiar | Zadanie | Kryteria odbioru |
| --- | --- | --- | --- | --- |
| C6-1 **P0** | Claude | S | Produkty i ceny w Stripe (po D2). **Tryb testowy zrobiony 2026-12-10**: 3 produkty × 2 cykle, PLN + EUR/USD jako waluty ceny, ID w `CONTENT_PRICE_DETAILS_TEST` (`netlify/functions/_contentStripeConfig.ts`, wybór po `STRIPE_SECRET_KEY` sk_test_/sk_live_). **Live 2026-12-16**: produkty skopiowane „Copy to live mode”, ID w `CONTENT_PRICE_DETAILS_LIVE` (PR #85). Zostaje (wieczorem z Krystianem): webhook live + `customer.subscription.created` i `trial_will_end`, produkty w portalu klienta, Stripe Tax, merge #85, zakup 19 zł i zwrot | 3 produkty × 2 cykle × PLN/EUR/USD; `pnpm test:functions` (content-stripe-config) |
| C6-2 **P0** ✅ | Claude | M | **Zrobione 2026-12-11** (zgoda na Regulamin Tactics Made Clear, bezwzględne adresy powrotu, portal wraca na stronę treści). `create-checkout` (`product`, `cycle`, próba 7 dni raz na produkt, istniejący klient Stripe, allowlista `success_url`), `create-portal-session` (`return_url`), CORS dla 3 domen | `pnpm test:functions` z przypadkami: druga próba odrzucona, obcy origin odrzucony |
| C6-3 **P0** ✅ | Claude | M | Webhook → `entitlements` + przeliczanie `subscription_tier` ze wszystkich subskrypcji; `trial_will_end`, `payment_failed` | testy: Pass → `pro`; anulowanie Passa przy aktywnym TMC Pro zostawia `pro`; Team ma pierwszeństwo; idempotencja po `stripe_webhook_events` |
| C6-4 **P0** ✅ | Codex | M | Paywall i odblokowanie w przeglądarce, CTA z cennika, powrót po płatności ([S-Sukces] lub baner na stronie treści) | E2E w trybie testowym Stripe: zakup Rondopedia Premium odblokowuje R-Premium, nie T-Premium |
| C6-5 ✅ | Codex | S | Szablony Postmark 2, 3, 4, 6 z [Emaile] | podgląd w Postmark; zmienne z planu; linki z UTM |

## C7. Tactics Made Clear (sklep)

| ID | Kto | Rozmiar | Zadanie | Kryteria odbioru |
| --- | --- | --- | --- | --- |
| C7-1 **P0** ✅ | Codex | S | `apps/store` w `site-kit` (po D1), akcent mięta, witryna Netlify, domena (DNS już w Netlify) | tacticsmadeclear.store z HTTPS z nowej aplikacji |
| C7-2 **P0** ✅ | Codex | M | Start [Store], O mnie [S-Omnie], Pass [Cennik] | O mnie tylko z faktów z planu §1.7 i D8; formularz kontaktowy przez funkcję (bez ujawniania adresu e-mail) |
| C7-3 ✅ | Codex | M | E-book [S-Ebook]: lista oczekujących, funkcje `subscribe` i `confirm-subscription`, e-mail 5 | double opt-in, rate limit, wersja zgody zapisana, wypis z linku |
| C7-4 **P0** | Krystian + VS Code | M | Prawne [Prawne]: treści po prawniku, kapitał zakładowy, linki w stopkach 3 stron | 5 dokumentów w PL (wiążące) + EN |
| C7-5 ✅ | Codex | M | Konto i płatności [S-Konto] | lista subskrypcji z `entitlements` + TMC, portal Stripe, eksport danych, usunięcie konta z potwierdzeniem |

## C8. Start

| ID | Kto | Zadanie | Kryteria odbioru |
| --- | --- | --- | --- |
| C8-1 **P0** | Krystian + Claude | Treść minimum (D7) i tłumaczenia | liczby z D7 w statusie „Gotowe” |
| C8-2 **P0** | Codex | QA: pełne E2E, Lighthouse ≥ 95 SEO/a11y, test „Premium nie w HTML” na wszystkich stronach Premium | raport w PR |
| C8-3 **P0** | Krystian | Jedna prawdziwa płatność LIVE i zwrot; Search Console + sitemap dla 3 domen; cele Plausible | potwierdzenie w Dzienniku decyzji |
| C8-4 | Claude | `CHANGELOG.md`, wersje, odhaczenie w checkliście launchu, aktualizacja `docs/INDEX.md` | |

## C10. Kolejka agentów przed startem (2026-12-20)

Poza rysunkami ćwiczeń (C3-4, C8-1), edytorem i płatnościami (C6-1, C8-3). DeepSeek: issue z etykietą
`agent:deepseek` (workflow `deepseek-agent.yml`, gałąź `agent/deepseek/issue-N`). Codex: `scripts/agents/dispatch.sh`
na Macu, prompty w plikach projektu `prompty/codex-2026-12-20.md`. PR otwiera i przegląda Claude, scala Krystian.

| ID | Kto | Rozmiar | Zadanie | Kryteria odbioru |
| --- | --- | --- | --- | --- |
| DS-6 | DeepSeek | S | „Guest” po polsku i hiszpańsku w oknie limitu gościa (#182) | test: `pl.limits` i `es.limits` bez słowa „Guest” |
| DS-7 | DeepSeek | S | `security.txt` bez prywatnego Gmaila, kontakt w domenie `tacticsmadeclear.store` (#183) | test pliku: jeden `Contact`, ważne `Expires` |
| DS-8 | DeepSeek | S | `CHANGELOG.md` → `[Unreleased]` z PR-ów po `v1.0.0` (#184) | każda linia z numerem PR; bez nie scalonych |
| CX-1 | Codex | S | „Szybki start” nie wraca po odświeżeniu ćwiczenia z importu | E2E: import → reload → brak samouczka |
| CX-2 | Codex | S | Kolory drużyn w podglądzie ćwiczenia jak na tablicy (`board-svg` opcja `teamColors`) | strony bez zmian; test z `teamSettings` |
| CX-3 | Codex | M | Smoke zalogowanego trenera na produkcji (TMC, Rondopedia, Throwinpedia) | 3/3 z sekretami, skip bez nich |
| SMK | Claude | S | Sekrety `SMOKE_TEST_*` z konta testowego, pierwszy zielony „Production smoke” | job zielony |
| DEP | Claude | S | Zamknąć #118 i #119 (Dependabot, czerwone) z `ignore this major version` | brak czerwonych PR-ów zależności |
| RMS | Claude | S | Usunąć przykłady R-90x/A-90x po pierwszych 10 prawdziwych ćwiczeniach | brak „Przykład:” na stronach |
| C8-4 | Claude | S | Wydanie: wersje, CHANGELOG z DS-8, `docs/INDEX.md` | tag wydania |

## C9. Po starcie — duże skoki wersji zależności

Zamknięte PR-y Dependabota z 2026-12-16 (`@dependabot ignore this major version`). Nie robimy ich przed startem:
każdy to major z breaking changes, a część wymaga migracji kodu albo zmiany konfiguracji CI. Kolejność od
najmniejszego ryzyka. Każde zadanie = osobny PR do `main`, zielone CI, merge robi Krystian.

| ID | Kto | Rozmiar | Zadanie | Kryteria odbioru |
| --- | --- | --- | --- | --- |
| C9-1 | Claude | S | `actions/checkout` 4 → 7, `actions/setup-node` 4 → 7, `actions/upload-artifact` 4 → 7, `supabase/setup-cli` 1 → 3 w `.github/workflows/*` | wszystkie joby CI zielone; `deploy-migrations.yml` i `production-smoke.yml` przechodzą na `workflow_dispatch`; brak `set-output`/`save-state` |
| C9-2 | Claude | S | `tauri-apps/tauri-action` 0 → 1 w `.github/workflows/desktop-release.yml` | `Desktop Release` zielony na tagu testowym; artefakty macOS/Windows/Linux się budują |
| C9-3 | Claude | M | `@netlify/functions` 5 → 7 (breaking: osobny typ kontekstu dla functions/edge/servers) | `pnpm test:functions` zielone; `netlify/functions/*` kompiluje się bez `any`; deploy preview 4 witryn zielony |
| C9-4 | Claude | M | `eslint-plugin-react-hooks` 4 → 7 (nowe reguły React Compiler: `setState` w efekcie, funkcje nieczyste w renderze) | `pnpm lint` zielone bez `eslint-disable` w `packages/site-kit` i `apps/*`; poprawki w kodzie, nie w konfiguracji |
| C9-5 | Claude | L | `typescript` 5.9 → 7.0 (przepisanie kompilatora, brak wsparcia dla części starych flag) | `pnpm typecheck` i `pnpm build` zielone we wszystkich pakietach; `tsconfig.json` bez usuniętych opcji; `@typescript-eslint` 6 → 8 w tym samym PR |
