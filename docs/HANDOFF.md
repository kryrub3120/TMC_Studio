# Przekazanie pracy — zacznij tutaj

Dla każdego, kto przejmuje pracę: Claude (konto A lub B), Codex, inny agent.
To **jedyne miejsce z bieżącym stanem**. Czytaj w całości.
Konto A = projekt „PROJEKT INTEGRACJA”; konto B = drugie konto Claude Krystiana.

## 1. Start (przed jakąkolwiek zmianą)

1. `git fetch origin`, potem otwarte PR-y
   (`gh api 'repos/kryrub3120/tmc_studio/pulls?state=open&per_page=50'`). W opisie każdego czytaj „Stan i następny krok”.
2. Ten plik **z `origin/main`**. Jeśli otwarty jest PR zmieniający `docs/HANDOFF.md`, jego wersja jest nowsza.
3. `AGENTS.md`, `CLAUDE.md`, `docs/EDITOR_RULES.md`, `docs/agents/LESSONS.md`.
   Wygląd i stan każdego ekranu: [`docs/projekt/README.md`](projekt/README.md). Nowa makieta trafia tam, nie na osobną stronę.
4. Odpisz Krystianowi po polsku, krótko: co do scalenia, co w toku, co robisz dalej, czego potrzebujesz.

## 2. Zasady pracy na zmianę

- **Hasło „przejmij koordynację”** (albo „przejmuj koordynację”): jesteś koordynatorem. Wpisz się w §3.
  Bez tego hasła robisz tylko zadanie, które dostałeś.
- **Temat zajęty** to taki, który ma otwarty PR albo świeżą gałąź. Nie zaczynaj go drugi raz. Przejmujesz tylko,
  gdy Krystian przełączył się na Ciebie; jeśli ostatni commit ma mniej niż 2 godziny, najpierw go zapytaj.
- **Przejęcie cudzej gałęzi:** pracuj dalej na niej. Jeśli możesz pisać tylko na własną, zacznij od `git merge` tamtej,
  otwórz nowy PR i napisz w nim, który zastępuje. Stary zamknij.
- **Zajmij temat od razu:** gałąź i **szkic PR** po pierwszym commicie, w opisie „Stan i następny krok”.
- **Wypychaj często**, także niedokończone (po każdym kroku, najrzadziej co pół godziny). Limit może skończyć się
  w każdej chwili, a to, co nie jest na GitHubie, dla następnego nie istnieje. Gdy nie możesz wypchnąć
  (np. sandbox Codexa), powiedz to Krystianowi.
- **Po każdym kroku** dopisz w opisie swojego PR: co zrobione, co zostało, czego nie sprawdzono.
- **Makiety i pliki** potrzebne do wykonania wrzucaj od razu do PR-u, do `docs/handoff/makiety/<temat>/`
  (źródła albo PDF). Krystian nie przekleja ich między kontami. Link `claude.ai/artifact/…` działa tylko na koncie,
  które go utworzyło.
- **Repo jest publiczne:** żadnych haseł, kluczy, prywatnych adresów, danych użytkowników ani treści Premium.
  Także w opisach PR i komentarzach.

### Kto zmienia ten plik (żeby nie było konfliktów)

Tylko **koordynator**, w osobnym małym PR `docs(handoff): …` (nigdy razem z kodem), najwyżej jeden otwarty naraz.
Przed edycją `git merge origin/main`. PR-y z funkcjami tego pliku nie dotykają: ich stan żyje w opisie PR.
Aktualizuj po scaleniu, po nowej decyzji Krystiana i przed końcem sesji. Nieaktualne usuwaj, nie dopisuj historii
(historia jest w `CHANGELOG.md` i w gicie).

## 3. Kto koordynuje

**Claude na koncie A** — od 26.12.2026, 15:33 czasu polskiego (na koncie B, projekt „INTEGRATOR TMC 2”, skończył się limit).
_26.12.2026, wydanie 0.23.0 + „Unreleased”. Bieżący stan scaleń i testów sprawdzaj w GitHubie; §4 jest starszy niż ta część._

Stan przy przekazaniu:

- **Scalone 26.12:** #394, #395, #396, #398, #399.
- **Zgoda Krystiana na scalenie po zielonych testach (26.12, 14:46):** #400, #401, #402, #403, #405 i przyszły PR „Save image / PDF”.
  Scalaj po kolei.
- **Bez zapisanej zgody, czekają na „scal”:** #404, #406, #407, #408. #397 (UK) osobno.
- **Projekt całej aplikacji:** [`docs/projekt/`](projekt/README.md) (#406), stan każdego ekranu i uwagi Krystiana.
- **Zasady kliknięć przyjęte** (26.12, 15:27, „Tak, wszystko po kolei”): [opis](projekt/opisy/klikniecia.md). Najpierw uciekające
  boisko na laptopie i podwójne dotknięcia, potem Esc, wstecz i reszta, w małych PR-ach.
- **Przyjęte, a PR nie widać:** okno „Save image / PDF” z linkiem na górze Udostępnij
  (`docs/handoff/makiety/zapis-pdf/`), pytanie przed wyjściem przy drzwiach do Rondopedii, jeden zielony w edytorze.

## 4. Zakres bieżącej tury i dalsze prace

Kolejność tej tury to #381 → #383 → #391 → #388 → #387 → #386 → #385 → #389, potem dokumentacja #390.
Przed zamknięciem tury potwierdź wdrożenie w Netlify. Dalsze etapy z ostatniej kolumny są poza tą turą.

| Temat | PR, gałąź | Zrobione | Następny krok i reszta |
| --- | --- | --- | --- |
| Cofanie ([makieta](handoff/makiety/cofanie/makieta.pdf)) | #381 `claude/project-thread-np7iab` | rejestr warstw, pytanie o wyjście, drzwi przy powrocie, `CloseButton` | na main, ostatni etap po innych tematach: wszystkie okna i paski, Esc, „← nazwa” i X w prawym górnym rogu, „Wróć do Rondopedii” w menu telefonu |
| Link do animacji | #372 na `main` (z migracją); poprawka #391 `claude/project-thread-jj45kf` | strona `/a/:id` i link z panelu udostępniania; #391 naprawia 404 i podgląd linku | lista „Udostępnione” w panelu konta i szkic zapisów do regulaminu (nie publikować bez zgody) |
| Regulamin i FAQ | #388 `claude/project-thread-j7kc6s` | teksty gotowe | prawnik przegląda po publikacji |
| Telefon w pionie ([makieta](handoff/makiety/telefon/makieta.pdf)) | #383 `claude/project-thread-f2iq6z` | porcja 1 z 3: dolny pasek, „Ruch −” z pytaniem | na main, porcja 2 górny pasek; porcja 3 koło przy krawędzi i jasny motyw |
| Napisy, opcja B ([makieta](handoff/makiety/napisy/makieta.pdf)) | #387 `claude/project-thread-uc3wqh` | część 1 z 2: ciemne napisy, dwie czcionki, większe litery | część 2 personalizacja (kolor, tło, wielkość, „Wszystkie / Tylko ten”, styl na koncie) |
| Konspekt i lewe menu ([makieta](handoff/makiety/konspekt/makieta.pdf)) | #386 `claude/project-thread-vyqf0b` | porcje 1 i 2 z 5, listy, kalendarz i dolny pasek (nazwa, termin, status zapisu) | porcja 3 według makiety |
| Film według boiska ([makieta](handoff/makiety/film/makieta.pdf)) | #380 na `main`; #385 `claude/project-thread-j8cj0e` | część 1 z 4: kadr; #385: „Co zapisać?” w kolumnie, boisko w pliku | „Wygląd pliku” (Kolor / Do druku / Czarno-białe) i przyciski w 2D; „Drukuj” i komunikaty |
| PDF i znak TMC ([makieta](handoff/makiety/pdf-znak/makieta.pdf)) | #382 na `main`; #389 `claude/project-thread-hxv36j` | część 1 z 3: znak w PDF, tablica A4; #389: układ konspektu, PDF ćwiczenia, „Drukuj” = ten sam PDF | znak pod boiskiem na PNG/JPG/SVG/GIF/MP4 |
| Blokada zakupów z UK | jeszcze bez PR; łatka w komentarzu pod #388 | kod gotowy, testy jednostkowe, typy, lint i build przeszły; E2E nie | po scaleniu #388: `git apply`, osobny szkic PR, scalenie za zgodą Krystiana |

Makiety to wydruki PDF klikalnych plansz: układ, teksty i stany są na nich, klikanie nie działa.
**Inne otwarte:** Dependabot #115, #117, #309, #311–#313 po starcie. #121–#124 nie scalać.

### „Scalono, zweryfikuj to” (tmcstudio.app, Mac i telefon)

Krystian testuje turami i chce jedną listę. Podglądów nie używa. Wyślij jedną listę po wdrożeniu całej kolejki na produkcję.

Zakres weryfikacji
1. #378: `V` włącza Wzrok; skróty z Option; nowe napisy i chmurki nie nachodzą; Esc zamyka menu „Eksport”.
2. #380: film, GIF i obraz mają kształt widocznego boiska; podpis i znak pod boiskiem (Mac i telefon).
3. #382: „Zapisz PDF” daje A4, jeden krok na stronę, ze znakiem i linkiem na każdej stronie.
4. #372: Udostępnij → „Link do animacji”; otwórz link w oknie prywatnym i na telefonie; nazwy zawodników ukryte,
   dopóki ich nie włączysz; wyłącz link i sprawdź, że przestał działać (podgląd i adres po #391).
5. #381: otwórz https://tmcstudio.app/board?utm_source=rondopedia.com&lang=pl, kliknij w trawę, cofnij: pytanie
   „Wrócić do Rondopedii?”; „Zostań”, cofnij dwa razy: wychodzisz. Jako gość: „Zaloguj się”, cofnij: znika tylko okno.
6. #383 (telefon w pionie): dwa rzędy pod boiskiem; „Ruch +” dodaje krok; „−” pyta „Usunąć ruch?”; Udostępnij u góry.

7. #387 i #385. Porównaj kolory tekstów w 2,5D, w trybie do druku i w eksporcie. Obrót w pliku nie obraca tablicy.
8. #386. Dodaj ćwiczenie, zmień nazwę i termin konspektu, sprawdź zapis oraz wyszukiwanie w kalendarzu.
9. #389. Porównaj pobrany PDF z wydrukiem na Macu. Na telefonie „Drukuj” zapisuje plik.
10. #388. Sprawdź spójność informacji o KSeF w FAQ i regulaminie.

## 5. Decyzje Krystiana

- **Scalanie (od 26.12, 14:07):** każdy PR osobno, po „scal” Krystiana. Krystian sprawdza na tmcstudio.app
  i testuje turami: daj **jedną** wspólną listę „Scalono, zweryfikuj to” na turę.
  Jedna lista na Maca i telefon obejmuje również napisy, konspekt, eksport i PDF.
- **Link do animacji (26.12):** scalić #372 z migracją i nazwami zawodników (domyślnie ukryte, włącza trener), bez
  czekania na prawnika (zrobione). Szkic zapisów do regulaminu pokazać Krystianowi; nie publikować bez jego zgody.
- **Poza tym:** scalanie należy do Krystiana albo jego „scal N”. Migracje i produkcja zawsze po osobnym „tak”.
- **Zakupy z UK:** zablokować (osobny PR do akceptacji Krystiana).
- Projektowanie (makiety) na Opusie, wykonanie na Sonnecie, w osobnych wątkach. Przed przebudową UI klikalna makieta
  z opcjami A/B/C.
- Boisko jest najważniejsze. Każdą zmianę sprawdzaj na komputerze, iPadzie, telefonie i w trybie do druku.
- Edytor: styl z Focusa jako jedyny układ; biblioteka z lewej; prawy przycisk = menu radialne.
- Pro sprzedają animacje, **bez darmowej próby** 2,5D. Film i link z góry za darmo, 2,5D w Pro.
- PDF ćwiczenia i konspektu bez Pro; Free najwyżej 3 konspekty. Pulpit admina: opcja A.
- Komunikacja po polsku, krótko; przy każdym zadaniu, kto je robi.

## 6. Czeka na Krystiana

- Rysunek R-001 i kolejne ćwiczenia (w bazie 0 prawdziwych; import robi koordynator).
- Prawnik: przegląd tekstów z #376 (materiał przygotowany, według naszej wiedzy niewysłany) i publicznych linków z #372.
- Sprawy księgowe (szczegóły poza repo); Supabase Pro; zakup LIVE ze zwrotem.
- TMC Admin: przegląd panelu i włączenie kodu z telefonu.
- Testy na fizycznym iPadzie (#250, `docs/agents/IPAD_TESTY_25-12.md`).
- Do 17.01.2027: odnowić domenę potencjaldosportu.pl. Repo ma docelowo być prywatne.
- Start sprzedaży: `TASKS.md`, „Blokuje start sprzedaży”. Lista „tylko Krystian”: `docs/agents/COORDINATOR.md` §7.

## 7. Znane braki i tematy na później

- **Błąd:** przekazanie klubu innemu opiekunowi kończy się błędem bazy.
- Z kontroli żywej strony (25.12): górny pasek na telefonie (ma wejść w porcji 2 telefonu); w konsoli gościa
  „Failed to sync preferences to cloud: Not authenticated”. Niesprawdzone: konta Free i Pro (chmura, zapis MP4/GIF,
  2,5D, herb w PDF), płatność, post na X, prawdziwy Safari i iPad.
- Newsletter: wysyłka wyłączona (brak strumienia Broadcast w Postmarku i `POSTMARK_BROADCAST_STREAM`);
  rekomendacja: Postmark Basic tuż przed startem, decyzji brak.
- Po sześciu tematach: gotowa animacja na start i krótkie wprowadzenie; jeden styl pozostałych okien; osobny czas
  każdego kroku; numer, nazwisko i kolor na górze właściwości zawodnika; wspólna biblioteka Team (po starcie);
  sprawdzić „Eksportuj SVG” i „Priorytetowe wsparcie” z cennika.
- O numerze następnej wersji nikt jeszcze nie decydował.

## 8. Uwagi z testów

Krystian nagrywa ekran z głosem, Gemini robi z tego „NOTATKĘ Z TESTÓW TMC”, a Krystian wkleja ją koordynatorowi.
