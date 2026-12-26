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

- **Chirurgiczne zmiany** (Krystian, 26.12): zasady w [`AGENTS.md` §3a](../AGENTS.md). Obowiązują każdego agenta.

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

## 4. Stan po 26.12.2026 (wieczór)

- **Na main i na produkcji:** #400–#408, #410 (z migracją), #411, #412, #397. Wcześniej #378–#399.
- **Wydanie 0.24.0:** #415 (wersja, lista zmian, „Co nowego”).
- **Otwarte:** #414 (Social Media; bez zgody na scalenie i migrację). Dependabot po starcie. #121–#124 nie scalać.
- **Teraz:** Krystian testuje produkcję (Mac i telefon). Uwagi zbiera koordynator.
- **Niesprawdzone:** prawdziwy Safari, iPad i iPhone; nagłówek kraju Netlify dla blokady UK; przekazanie klubu w przeglądarce.

### Lista do testów na tmcstudio.app (0.24.0)

Mac:
1. `/changelog` pokazuje 0.24.0.
2. Klik w zawodnika (także w Focusie): boisko stoi. Esc i „wstecz” zamykają po jednej rzeczy.
3. „Zapisz obraz / PDF”: PDF jednego kroku, JPG; „Zapisz film”. W widoku do druku tło pliku jest białe.
4. Udostępnij: link na górze, otwórz w oknie prywatnym. Konto → Udostępnione linki: wyłącz i sprawdź, że nie działa.
5. Konspekt: dodaj ćwiczenie, `Shift+F`, przenieś na zajęty dzień.
6. Biblioteka: jeden klik pokazuje, dwa otwierają.
7. Napis: prawy klik → „Kolor”; zmień dla wszystkich i dla jednego.
8. Z `/board?utm_source=rondopedia.com&lang=pl`: drzwi pytają przed wyjściem.

Telefon (pionowo):
1. Góra: menu, nazwa, „Zapisz”, „Udostępnij”. „Wstecz” zamyka menu.
2. Dół w dwóch rzędach: „Ruch +”, a „−” pyta przed usunięciem.
3. Szybkie podwójne „Dodaj” nie wstawia samo piłki.
4. Przeciągany zawodnik ma pierścień i numer nad palcem.
5. Menu → „Dodaj do konspektu”; konspekt na cały ekran.
6. Otwórz link do animacji. Zapisz obraz: znak TMC pod boiskiem.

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

- Z kontroli żywej strony (25.12): górny pasek na telefonie (ma wejść w porcji 2 telefonu); w konsoli gościa
  „Failed to sync preferences to cloud: Not authenticated”. Niesprawdzone: konta Free i Pro (chmura, zapis MP4/GIF,
  2,5D, herb w PDF), płatność, post na X, prawdziwy Safari i iPad.
- Newsletter: wysyłka wyłączona (brak strumienia Broadcast w Postmarku i `POSTMARK_BROADCAST_STREAM`);
  rekomendacja: Postmark Basic tuż przed startem, decyzji brak.
- Po sześciu tematach: gotowa animacja na start i krótkie wprowadzenie; jeden styl pozostałych okien; osobny czas
  każdego kroku; numer, nazwisko i kolor na górze właściwości zawodnika; wspólna biblioteka Team (po starcie);
  sprawdzić „Eksportuj SVG” i „Priorytetowe wsparcie” z cennika.

## 8. Uwagi z testów

Krystian nagrywa ekran z głosem, Gemini robi z tego „NOTATKĘ Z TESTÓW TMC”, a Krystian wkleja ją koordynatorowi.
