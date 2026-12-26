# Przekazanie pracy — zacznij tutaj

Dla każdego, kto przejmuje pracę: Claude (konto A lub B), Codex, inny agent.
To **jedyne miejsce z bieżącym stanem**. Czytaj w całości.
Konto A = projekt „PROJEKT INTEGRACJA”; konto B = drugie konto Claude Krystiana.

## 1. Start (przed jakąkolwiek zmianą)

1. `git fetch origin`, potem otwarte PR-y
   (`gh api 'repos/kryrub3120/tmc_studio/pulls?state=open&per_page=50'`). W opisie każdego czytaj „Stan i następny krok”.
2. Ten plik **z `origin/main`**. Jeśli otwarty jest PR zmieniający `docs/HANDOFF.md`, jego wersja jest nowsza.
3. `AGENTS.md`, `CLAUDE.md`, `docs/EDITOR_RULES.md`, `docs/agents/LESSONS.md`.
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

**Claude, konto A** — od 2026-12-25 23:12 (godziny: Wyspy Kanaryjskie).
_Stan tego pliku: 2026-12-26 00:40, `main` = 70adce3 (#384), ostatnie wydanie 0.23.0 + „Unreleased”._

## 4. Tematy w toku

Sześć zatwierdzonych makiet („Tak, wdrażamy”). Stan PR sprawdzaj na GitHubie, bo zmienia się częściej niż ten plik.

| Temat | PR / gałąź | Stan | Robi | Makieta w repo |
| --- | --- | --- | --- | --- |
| Film według kształtu boiska | #380, #385 | część 1 na `main`; #385: „Co zapisać?” w kolumnie i boisko w pliku | konto A | [film](handoff/makiety/film/makieta.pdf) |
| PDF A4 i znak TMC na każdym pliku | #382, #389 | część 1 z 3 na `main`; #389: nowy układ konspektu, PDF ćwiczenia, „Drukuj” = ten sam PDF; potem znak na obrazkach i filmach | konto A | [PDF](handoff/makiety/pdf-znak/makieta.pdf) |
| Cofanie: strzałka z nazwą i X | #381 | fundament; **nie scalać**, dopóki pytanie o wyjście do Rondopedii nie działa; konflikt z `main`; na końcu podpięcie wszystkich okien | konto A | [cofanie](handoff/makiety/cofanie/makieta.pdf) |
| Telefon w pionie, „Ruch −” z pytaniem | #383 | porcja 1 (dolny pasek), konflikt z `main`; dalej górny pasek, dopracowanie | konto A | [telefon](handoff/makiety/telefon/makieta.pdf) |
| Napisy na boisku (opcja B, ciemne domyślne + personalizacja) | #387 | część 1 z 2: ciemne napisy, dwie czcionki, większe litery; potem personalizacja | konto A | [napisy](handoff/makiety/napisy/makieta.pdf) |
| Konspekt z listami w lewym menu | #386 | porcja 1 z 5: lewe menu z listami i kalendarzem; dalej dolny pasek konspektu | konto A | [konspekt](handoff/makiety/konspekt/makieta.pdf) |

Makiety to wydruki PDF klikalnych plansz: układ, teksty i stany są na nich, klikanie nie działa.

**Kolejność scalania (osobno, po kolei):** #381 (po poprawce) → #383 → #387 (napisy) → #386 (konspekt) → #385 (film) →
#389 (konspekt i PDF) → cofanie we wszystkich oknach.

**Publiczna strona animacji (#372)** jest na `main` od 26.12, razem z migracją (workflow „Deploy DB migrations” zielony).

**Inne otwarte:** #388 (regulamin i FAQ, osobny wątek). Dependabot #115, #117, #309, #311–#313 po starcie.
#121–#124 nie scalać.

## 5. Decyzje Krystiana

- **Te sześć tematów (26.12):** bez podglądów i bez czekania na „scal”. Scalaj osobno po zielonych testach, Krystian
  sprawdza na tmcstudio.app. Testuje turami: daj **jedną** wspólną listę „Scalono, zweryfikuj to” na turę.
  Tura 1: #378, #380, #382 (scalone), #381, #383 (lista na Maca i telefon). Tura 2: napisy i konspekt.
- **Link do animacji (26.12):** scalić #372 z migracją i nazwami zawodników (domyślnie ukryte, włącza trener), bez
  czekania na prawnika (zrobione). Szkic zapisów do regulaminu pokazać Krystianowi; nie publikować bez jego zgody.
- **Poza tym:** scalanie należy do Krystiana albo jego „scal N”. Migracje i produkcja zawsze po osobnym „tak”.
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
