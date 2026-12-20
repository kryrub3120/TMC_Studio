# TASKS — bieżąca kolejka koordynatora

Krótka, aktualna lista „co teraz”. Pełny plan etapów C0–C10 z kryteriami: `docs/content-sites/TASKS.md`.
Stan projektu: `docs/agents/STATE.md`. Zasady koordynacji: `docs/agents/COORDINATOR.md`.

Kto: **K** = koordynator (model, który prowadzi projekt), **CX** = Codex, **DS** = DeepSeek (Actions),
**KR** = Krystian. Status: ✅ zrobione, 🔄 w toku / PR otwarty, ⏳ czeka na kogoś, ○ do zrobienia.
Aktualizuj przy każdym kamieniu (osobny mały PR `docs(agents): …`).

_Stan na 2026-12-20 23:25 (UTC+0). Koordynację ponownie prowadzi Codex._

Na main są #185, #188, #189, #191, #192 i #193. Po #169 poprawka #194 przywróciła przekierowanie /download na tablicę.

## Teraz — otwarte PR-y do przeglądu i scalenia

| PR | Zadanie | Kto | Status |
| --- | --- | --- | --- |
| #249 | iPad — po imporcie z diagramem otwórz boisko zamiast karty | CX | 🔄 lokalnie 6/6 testów Chromium i WebKit, CI w PR |
| #248 (DS-32) | AV-7 — Pass w publicznym cenniku Studio | DS + K | 🔄 build i 5/5 testów lokalnie, CI w PR |
| #240 (DS-27) | AV-2: hero sklepu bez zmyślonych ćwiczeń | DS | 🔄 CI zielone 20.12, do przeglądu |
| #241 (DS-28) | AV-6: „Save 17%” i plan Free w cenniku PL/ES (ES w USD do AV-16) | DS + K | 🔄 CI zielone 20.12, do przeglądu |
| #242 (DS-29) | AV-15: sklep bez wyłączonego newslettera | DS | 🔄 CI zielone 20.12, do przeglądu (konflikt w apps/store/src/site.ts z #240 — scalać po kolei) |
| #245 (DS-30) | AV-12: import bez powtórzonego skrótu | DS | 🔄 CI zielone 20.12, do przeglądu |
| #246 (DS-31) | AV-14: Inter lokalnie, CSP bez Google Fonts | DS | 🔄 CI zielone 20.12, do przeglądu |
| #121–124 | szkice identyfikacji | — | ⛔ nie scalać (drafty referencyjne) |
| #115, #117, #120 | Dependabot major (pnpm/action-setup 6, @types/node 26, konva 10) | — | ⛔ po starcie (C9) |
| #118, #119 | Dependabot tailwind 4, @sentry/react 11 (CI czerwone) | K | ○ zamknąć z `@dependabot ignore this major version`, dopisać do C9 |

## Wyniki integracji

20.12 po 19:00 scalono #232 (SEO i ścieżki mobilne), #233 (języki Studio) oraz #235 (odnośniki do importu).
Na produkcji WebKit potwierdził adresy importu dla R-904 i A-903. Samo /board nadal pokazuje kartę ćwiczenia do czasu wdrożenia #249.


20.12 18:38 scalone #219, #220, #225, #226 (Codex).

20.12 scalone #190, #197, #198, #201–203, #206–207 i #209. AV-3 i AV-10 sprawdzone przy 390 px na produkcji.
Po zielonym CI scalono #212–216. W lokalnej próbie połączenia AV-4/5/8/9 przeszły build, typy, testy pakietów, 28 scenariuszy Studio i 14 scenariuszy stron oraz 27 testów dostępności.


20.12 Codex sprawdził na produkcji A-903 i R-904 w Chromium 390×844. Podglądy w Studio załadowane, widoczna nazwa źródła, kliknięcie prowadzi do właściwej karty. Lokalnie 36/36 scenariuszy importu, biblioteki i przejść na tablicę.

## Następne

| ID | Zadanie | Kto | Status |
| --- | --- | --- | --- |
| RMS | Usunąć mocki R-901…904 / A-901…904 po pierwszych 10 prawdziwych ćwiczeniach (`content/samples/README.md`) | K | ⏳ czeka na treść |
| C8-4 | Wydanie stron: wersje, CHANGELOG z DS-8, `docs/INDEX.md`, tag (tag wypycha agent na Macu) | K | 🔄 changelog i indeks uzupełnione po DS-14 (#211), wersje i tagi po akceptacji zakresu wydania |
| PLAUS | tmcstudio.app ma kod Plausible bez konta — decyzja: Umami (1 witryna w planie Hobby zajęta) czy usunąć | KR decyduje, K wdraża | ⏳ |
| LEGAL@ | Alias `legal@tacticsmadeclear.store` nie istnieje (strony go podają) + przekierowanie `support@` na Gmail | KR „tak”, K w DirectAdmin | ⏳ |

## Audyt 20.12 — pozostałe AV

| ID | Zadanie | Kto | Status |
| --- | --- | --- | --- |
| AV-1 | Sprzedaż Premium bibliotek tylko, gdy jest treść | KR | ✅ decyzja 20.12: zostaje otwarta, bez zmian |
| AV-7 | Pass w cenniku i oknie ulepszenia TMC Studio | CX | 🔄 cennik #248, okno pozostaje do zrobienia |
| AV-11 | Kadrowanie diagramów kart do obrysu elementów | CX | ○ po starcie |
| AV-13 | Kontrast landingu i cennika TMC | DS | ○ |
| AV-16 | ES: ceny TMC w EUR zamiast USD | KR decyduje | ⏳ |

Zrobione: AV-3, AV-10 (#197), AV-4 (#212), AV-9 (#213), AV-5 (#214), AV-8 (#215). AV-2, AV-6, AV-15, AV-12, AV-14 → DS-27…31.

## Blokuje start sprzedaży (P0)

| ID | Zadanie | Kto | Status |
| --- | --- | --- | --- |
| C3-4 / C8-1 | Narysować ćwiczenia w TMC Studio + linki w arkuszach (cel D7: 30 rond, w tym 8 Premium, oraz 20 autów, w tym 6 Premium) | KR | ⏳ (w bazie prod 0 prawdziwych ćwiczeń) |
| IMPORT | Import ćwiczeń: „Content import” `apply: false` (raport braków) → `apply: true` po „tak”; tłumaczenia EN/ES (Premium tylko na Dysku) | K | ⏳ po C3-4 |
| C8-3 | Prawdziwy zakup LIVE 19 zł + zwrot (pierwszy zakup = 7 dni próby) | KR | ⏳ |
| C7-4 | Prawnik: regulamin, prywatność, kapitał zakładowy | KR | ⏳ |
| VAT | Księgowa: VAT/OSS | KR | ⏳ |
| SB-PRO | Supabase Pro przed startem (ochrona wyciekniętych haseł tylko na Pro) | KR | ⏳ |

## Po starcie

- C9-1…C9-5: duże skoki zależności (actions/*, tauri-action, @netlify/functions 7, react-hooks 7, TypeScript 7).
- DMG macOS: Apple Developer Program, podpis, notaryzacja, naprawa buildu, autoaktualizacja (przywrócić stronę pobierania po #194).
- Sekwencje marketingowe (`docs/content-sites/emails/SEQUENCES.md`) — po wyborze narzędzia i zgodzie prawnika.
