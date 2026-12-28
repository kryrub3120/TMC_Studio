# TASKS — zaległości i plan

**Co dzieje się teraz (tematy w toku, PR-y, kolejność scalania): tylko [`docs/HANDOFF.md`](docs/HANDOFF.md).**

Krótka, aktualna lista „co teraz”. Pełny plan etapów C0–C10 z kryteriami: `docs/content-sites/TASKS.md`.
Fakty o projekcie: `docs/agents/STATE.md`. Zasady koordynacji: `docs/agents/COORDINATOR.md`.

Kto: **K** = koordynator (model, który prowadzi projekt), **CX** = Codex, **DS** = DeepSeek (Actions),
**KR** = Krystian. Status: ✅ zrobione, 🔄 w toku / PR otwarty, ⏳ czeka na kogoś, ○ do zrobienia.
Aktualizuj przy każdym kamieniu (osobny mały PR `docs(agents): …`).

_Statusy na 2026-12-25 21:00 (UTC+0). DeepSeek Flash = domyślny wykonawca._

## Edytor TMC Studio — widok A (0.22.0)

| ID | Zadanie | Kto | Status |
| --- | --- | --- | --- |
| #336 | Boczne menu, Focus na komputerze, ćwiczenie i konspekt z PDF, 2,5D na laptopie | CX + DS | ✅ main |
| #344, #342, #350, #340, #345 | Paski składu, konspektu i biblioteki, droga do Pro, przycisk Widok | K | ✅ main |
| #341, #346, #362, #351, #365, #364 | Panel konta, skróty i Pomoc, nazwa projektu, udostępnianie, menu kołowe, dolny pasek | K | ✅ main |
| 0.23.0 | Wersja, „Co nowego”, Pomoc, strona główna | K | ✅ |
| T-023 | Testy 0.23.0 na komputerze (29 uwag) | KR | ✅ |
| #367–#371 | Poprawki po testach 0.23.0 (CHANGELOG „Unreleased”) | K | ✅ main |
| 0.24.0 | Wersja, „Co nowego”, lista zmian i opisy | K | ✅ |
| 0.25.0 | Wersja, „Co nowego”, dokumentacja i przekazanie | K | 🔄 PR otwarty |
| T-025 | Testy 0.25.0 na produkcji (lista w `docs/HANDOFF.md` §4) | KR | ⏳ |
| #352–#361 | Nowy panel TMC Admin; przegląd przez KR | K / KR | ✅ main, przegląd 🔄 |
| NEWS | Wysyłka newslettera: strumień Broadcast w Postmarku + zmienna w Netlify | KR | ⏳ |
| #372 | Publiczna strona animacji; nie scalać przed tekstami prawnika | KR | ⏳ |
| LAW | Teksty prawne na stronie (#376); wysłać prawnikowi przygotowany materiał | KR | ⏳ |
| LIVE | Kontrola żywej strony zrobiona (docs/HANDOFF.md §2); decyzja o naprawach | KR | ⏳ |
| IPAD | Testy wg docs/agents/IPAD_TESTY_25-12.md | KR | ⏳ |
| A-TEST | Testy widoku A na laptopie i iPadzie, uwagi na czat projektu (agenci nie testują za KR) | KR | ✅ zastąpione przez T-023 |
| A-PDF | PDF z paneli bez Pro; konspekt z paska liczy się do limitu 3 w Free; główną wartością Pro mają być animacje | KR | ✅ decyzja 23.12 |
| A-NEXT | Po testach: edycja zawodników, własne formacje, panel właściwości, oś animacji | K | ○ (tematy: docs/HANDOFF.md §3) |

Na main są #185, #188, #189, #191, #192 i #193. Po #169 poprawka #194 przywróciła przekierowanie /download na tablicę.

## Teraz — iPad i pozostałe poprawki audytowe

| PR | Zadanie | Kto | Status |
| --- | --- | --- | --- |
| #250 | iPad — testy na fizycznym urządzeniu według docs/agents/IPAD_MORNING.md i IPAD_QA.md (#252 zamknięte) | KR | ⏳ |
| #277 | DeepSeek Flash jako domyślny wykonawca (COORDINATOR, HANDOFF, AGENTS) | CX | ✅ main |
| #278 | Cofnij przywraca grupy po zmianie kroku | CX + DS | ✅ main |
| #279 | TMC Admin: prywatne szkice w chmurze (migracja na prod 21.12 18:58 ✅) | CX | ✅ main |
| DS-33 (#280) | CHANGELOG [Unreleased] po #226 (C8-4) | DS | ✅ main (#283, #284) |
| #251 | Audyt pól dotykowych 44 px (raport TOUCH_TARGETS.md) | DS | ✅ main (#283, #284) |
| #287 | TopBar i SmartBottomBar — pola dotykowe 44 px | DS + K | ✅ main |
| #288 | Prawy panel na tablecie — pola dotykowe 44 px | DS + K | ✅ main |
| #299 | iPad: pasek, drugi palec, grupy | CX + DS | ✅ main |
| #302 | Formacje — numery według pozycji w formacjach | CX + DS | ✅ main |
| #303 | Focus na iPadzie | CX | ✅ main |
| #262 | Zmiana kroku zamyka menu. Obrót ekranu zachowuje tryb rysika i markera. Blokada chroni numer i tekst. | CX + DS | ✅ main |
| #260 | AV-13 — kontrast banera cookies i podkreślenie linku | CX + DS | ✅ main |
| #259 | Pinch przy blokadzie widoku, klawiatura numeryczna i test zapisu kresek | CX + DS | ✅ main |
| #258 | iPad — etykiety narzędzi i rozdzielenie skrótów od zoomu | CX | ✅ main |
| #257 | AV-7 — Pass w oknie ulepszenia | CX + DS | ✅ main |
| #121–124 | szkice identyfikacji | — | ⛔ nie scalać (drafty referencyjne) |
| #115, #117, #120 | Dependabot major (pnpm/action-setup 6, @types/node 26, konva 10) | — | ⛔ po starcie (C9) |
| #118, #265 | Dependabot tailwind 4, @sentry/react 11 — zamknięte komendą ignore major (22.12) | K | ✅ |

## Wyniki integracji

20.12 po 19:00 scalono #232 (SEO i ścieżki mobilne), #233 (języki Studio) oraz #235 (odnośniki do importu).
21.12 scalono #249 i #245. Na produkcji WebKit potwierdził otwarcie edytowalnej tablicy z R-904 i A-903.
Scalono #240, #241, #242, #246 i #248. Zmiany dotyczą sklepu, tłumaczeń, fontów i Pass w publicznym cenniku.
Tablica dotykowa #253, #254, #255 i #256 jest na main. Produkcja 4/4 w przebiegu 50730756105. W WebKit z profilem iPada sprawdzono menu i włączenie trybu rysika w pionie i poziomie. Wielodotyk i Pencil wymagają weryfikacji sprzętowej.


20.12 18:38 scalone #219, #220, #225, #226 (Codex).

20.12 scalone #190, #197, #198, #201–203, #206–207 i #209. AV-3 i AV-10 sprawdzone przy 390 px na produkcji.
Po zielonym CI scalono #212–216. W lokalnej próbie połączenia AV-4/5/8/9 przeszły build, typy, testy pakietów, 28 scenariuszy Studio i 14 scenariuszy stron oraz 27 testów dostępności.


20.12 Codex sprawdził na produkcji A-903 i R-904 w Chromium 390×844. Podglądy w Studio załadowane, widoczna nazwa źródła, kliknięcie prowadzi do właściwej karty. Lokalnie 36/36 scenariuszy importu, biblioteki i przejść na tablicę.

## Następne

| ID | Zadanie | Kto | Status |
| --- | --- | --- | --- |
| RMS | Usunąć mocki R-901…904 / A-901…904 po pierwszych 10 prawdziwych ćwiczeniach (`content/samples/README.md`) | K | ⏳ czeka na treść |
| C8-4 | Wydanie stron: wersje, CHANGELOG z DS-8, `docs/INDEX.md`, tag (tag wypycha agent na Macu) | K | 🔄 changelog i indeks uzupełnione po DS-14 (#211), wersje i tagi po akceptacji zakresu wydania |
| PLAUS | Google Analytics zamiast Plausible i Umami (#420); dane widać w GA | KR / K | ✅ |
| LEGAL@ | Alias `legal@tacticsmadeclear.store` nie istnieje (strony go podają) + przekierowanie `support@` na Gmail | KR „tak”, K w DirectAdmin | ⏳ |

## Defensopedia (trzecia biblioteka, decyzja KR 21.12)

| ID | Zadanie | Kto | Status |
| --- | --- | --- | --- |
| DEF-1 | Baza, strona `apps/defenso`, 10 przykładów | K | ✅ PR 295, 21.12 |
| DEF-2 | Uruchomienie według `docs/CONTENT_SITES.md` (Launching Defensopedia) | K | ✅ strona działa od 21.12, adres logowania w Supabase dodany 22.12 |
| DEF-3 | TMC Admin: obsługa rodzaju `defence` w szkicach i rolach | CX | ✅ PR 307, 22.12 |
| ADM-1 | TMC Admin: „Opublikuj” wysyła ćwiczenie prosto na stronę (`apps/admin/README.md`, Publikacja) | K | ✅ kod na main (#315); hooki i podłączenie panelu w Netlify według `apps/admin/README.md` |
| DEF-4 | Treść merytoryczna: opisy działów i prawdziwe ćwiczenia | KR | ⏳ |
| DEF-5 | Pass obejmuje Defensopedię (KR, 21.12). Osobna cena Premium 19 zł / 190 zł, zakup „Wkrótce” (#307) | KR | ✅ |

## Audyt 20.12 — pozostałe AV

| ID | Zadanie | Kto | Status |
| --- | --- | --- | --- |
| AV-1 | Sprzedaż Premium bibliotek tylko, gdy jest treść | KR | ✅ decyzja 20.12: zostaje otwarta, bez zmian |
| AV-7 | Pass w cenniku i oknie ulepszenia TMC Studio | CX | ✅ cennik #248 i okno #257 |
| AV-11 | Kadrowanie diagramów kart do obrysu elementów | CX | ○ po starcie |
| AV-13 | Kontrast landingu i cennika TMC | CX + DS | ✅ baner #260; test axe kontrastu landingu i cennika w 3 językach przy 390 i 1440 px (#266, `e2e/studio-contrast.spec.ts`) w każdym CI |
| AV-16 | ES: ceny TMC w EUR zamiast USD | KR decyduje | Pro 9/90 i Team 29/290 EUR (decyzja 28.12), czeka na ceny w Stripe |

Zrobione: AV-3, AV-10 (#197), AV-4 (#212), AV-9 (#213), AV-5 (#214), AV-8 (#215). AV-2, AV-6, AV-15, AV-12, AV-14 wdrożone (#240–242, #245, #246).

## Blokuje start sprzedaży (P0)

| ID | Zadanie | Kto | Status |
| --- | --- | --- | --- |
| C3-4 / C8-1 | Narysować ćwiczenia w TMC Studio + linki w arkuszach (cel D7: 30 rond, w tym 8 Premium, oraz 20 autów, w tym 6 Premium) | KR | ⏳ (w bazie prod 0 prawdziwych ćwiczeń) |
| IMPORT | Import ćwiczeń: „Content import” `apply: false` (raport braków) → `apply: true` po „tak”; tłumaczenia EN/ES (Premium tylko na Dysku) | K | ⏳ po C3-4 |
| C8-3 | Prawdziwy zakup LIVE 19 zł + zwrot (pierwszy zakup = 7 dni próby) | KR | ⏳ |
| C7-4 | Prawnik: regulamin, prywatność, kapitał zakładowy (nowe teksty na stronie od 2026-12-25, czekają na przegląd) | KR | ⏳ |
| VAT | Księgowa: VAT/OSS (fakturowanie zaakceptowane wg KR 2026-12-26; OSS i UK do potwierdzenia) | KR | ⏳ |
| UK | Rejestracja VAT w UK (do czasu numeru zakupy z UK zablokowane); po numerze: Stripe Tax GB i usunąć `netlify/functions/_ukBlock.ts` | KR | ⏳ |
| KSEF | Faktury dla firm z polskim NIP wystawiać w KSeF, od 2027-01-01 bez wyjątków (`docs/STRIPE_TAX_SETUP.md`) | KR | ⏳ |
| SB-PRO | Supabase Pro przed startem (ochrona wyciekniętych haseł tylko na Pro) | KR | ⏳ |

## Po starcie

- C9-1…C9-5: duże skoki zależności (actions/*, tauri-action, @netlify/functions 7, react-hooks 7, TypeScript 7).
- DMG macOS: Apple Developer Program, podpis, notaryzacja, naprawa buildu, autoaktualizacja (przywrócić stronę pobierania po #194).
- Sekwencje marketingowe (`docs/content-sites/emails/SEQUENCES.md`) — po wyborze narzędzia i zgodzie prawnika.
