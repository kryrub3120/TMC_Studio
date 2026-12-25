# Przejęcie koordynacji — zacznij tutaj

Na hasło **„przejmuj koordynację”** przeczytaj ten plik w całości. Repo ma wystarczyć: nowe konto nie widzi
czatu projektu, plików projektu ani prywatnych makiet poprzedniego konta.

_Stan na 2026-12-25 18:00 (UTC+0), `main` = 314bed3 (#371), ostatnie wydanie 0.23.0. Aktualizuj po każdym większym scaleniu._

## 1. Co czytać, po kolei

1. **Otwarte PR-y** (`gh api 'repos/kryrub3120/TMC_Studio/pulls?state=open&per_page=50'`): w opisie każdego szukaj
   „Stan i następny krok”. To najświeższe notatki.
2. Ten plik.
3. `AGENTS.md`, `CLAUDE.md`, `docs/EDITOR_RULES.md`, `docs/agents/LESSONS.md`.
4. `docs/agents/COORDINATOR.md`, `docs/agents/STATE.md`, `TASKS.md`. STATE i TASKS mogą być starsze niż PR-y.
5. Opisy wdrożeń i źródła makiet: `docs/handoff/`.

Potem odpisz Krystianowi po polsku, krótko: co do scalenia, co w toku, czego potrzebujesz od niego.

## 2. Co się działo po wydaniu 0.23.0

Krystian przetestował 0.23.0 na komputerze (29 uwag). Poprawki weszły do `main` w pięciu PR-ach:

| PR | Co |
| --- | --- |
| #367 | Efekty i boisko: podpis (Caption) i tekst, chmurki, usuwanie obrysów, kształty obszaru, „Do druku” jako wygląd boiska, samouczek nie startuje sam |
| #368 | Górny pasek, bez „ławki składu”, biblioteka otwiera boisko |
| #369 | Nazwy nad pionkami, strefy w 2,5D, numery kroków, zapis pojedynczego kroku |
| #370 | Nowy panel udostępniania |
| #371 | PDF konspektu „Karta treningu” (A4 pionowo), „Zapisz jako mój strój” |

Są w `CHANGELOG.md` pod „Unreleased”. **O nowym numerze wersji nikt jeszcze nie decydował.**
Panel TMC Admin jest cały w `main` (#352, #355–#358, #360, #361). [Production smoke](https://github.com/kryrub3120/TMC_Studio/actions/workflows/production-smoke.yml)
z 25.12 na 314bed3 zielony.

**Otwarte:**
- #372, szkic: publiczna strona animacji `/a/:id` (uwaga 21). **Nie scalać przed tekstami od prawnika**, bo scalenie
  wgrywa migrację na produkcyjną bazę.
- #343 (skróty rysowania otwierają Focus) i #337: stare szkice, prawdopodobnie do zamknięcia.
- Dependabot: #115, #117, #309, #311–#313 (po starcie). #121–#124: nie scalać.

**W toku od 25.12** (osobne wątki; wynik będzie w ich PR-ach lub trzeba zacząć od nowa): materiał dla prawnika,
sprawdzenie żywej strony po zmianach, nowa lista testów edytora na fizycznym iPadzie.

## 3. Znane braki i tematy na później

- **Błąd bez poprawki:** przekazanie klubu innemu opiekunowi kończy się błędem bazy.
- Nowy układ edytora jest wdrożony (`docs/handoff/uklad-edytora.md`). Telefon i samouczek zostają na starym pasku.
- **Newsletter:** wysyłka wyłączona, brakuje strumienia Broadcast w Postmarku i `POSTMARK_BROADCAST_STREAM` w Netlify.
  Rekomendacja (Krystian jeszcze nie zdecydował): zostać przy Postmarku, plan Basic (15 USD/mies.) kupić tuż przed
  startem sprzedaży.

Z audytu edytora (23.12) czekały na nowy układ albo start sprzedaży:

1. Pierwsze 30 sekund: gotowa animacja na start, krótkie wprowadzenie bez klawiszy na iPadzie, puste boisko z przykładem.
2. Jeden styl okien: potwierdzenia, reset hasła i ekran powrotu z logowania nadal w starym stylu.
3. Oś animacji: osobny czas każdego kroku zapisany w projekcie.
4. Właściwości przy zawodniku: numer, nazwisko i kolor na górze, reszta w menu radialnym.
5. Wspólna biblioteka planu Team (wymaga zmian w bazie, po starcie).
6. Drobne: „Eksportuj SVG” w menu daje zwykły obrazek w pliku SVG; sprawdzić, czy naprawdę dajemy
   „Priorytetowe wsparcie” z cennika.

(Link do animacji z tego audytu to #372.)

## 4. Czeka na Krystiana

- Rysunek R-001 i kolejne ćwiczenia (w bazie 0 prawdziwych; potem import robi koordynator).
- Prawnik i księgowa; Supabase Pro; zakup LIVE ze zwrotem.
- Przegląd nowego panelu TMC Admin; włączenie w nim kodu z telefonu (Bezpieczeństwo → Włącz kod, potem drugie urządzenie).
- Testy na żywej stronie i na fizycznym iPadzie (#250).
- Do 17.01.2027: odnowić domenę potencjaldosportu.pl.
- Repo: ma zostać **prywatne** po zmianach. 25.12 nadal publiczne, więc bez sekretów i danych użytkowników.
- Lista „tylko Krystian”: `docs/agents/COORDINATOR.md` §7. Start sprzedaży: `TASKS.md`, „Blokuje start sprzedaży”.

## 5. Stałe ustalenia

- Projektowanie (makiety) na Opusie, wykonanie na Sonnecie, w osobnych wątkach.
- Przed przebudową UI klikalna makieta z opcjami A/B/C; Krystian wybiera.
- Scalanie należy do Krystiana (albo jego wyraźne „scal N”). Produkcja i migracje po jego „tak”.
- Boisko jest najważniejsze. Każdą zmianę sprawdzaj na komputerze, iPadzie, telefonie **i w trybie do druku**.
- Komunikacja po polsku, krótko.

## 6. Decyzje z 23–24.12

- Edytor: styl z Focusa jako jedyny układ; biblioteka z lewej; prawy przycisk = menu radialne.
- Droga do Pro: opcja A (pasek pod animacją), **bez darmowej próby** 2,5D.
- Udostępnianie: film i link z góry za darmo, 2,5D tylko w Pro.
- PDF z paneli „Ćwiczenie” i „Konspekt” bez Pro. Pro sprzedają animacje.
- Konto Free: najwyżej 3 konspekty z paska, tak jak w bibliotece.
- Pulpit admina: opcja A.

- PDF konspektu: „Karta treningu”, A4 pionowo. „Ławka składu” usunięta.

## 7. Notatki na bieżąco

Po każdym większym kroku wątek dopisuje w opisie swojego PR sekcję „Stan i następny krok” (2–4 zdania).
Po większym scaleniu koordynator aktualizuje ten plik. Bez haseł, kluczy, prywatnych adresów i danych
użytkowników: **repo jest publiczne**.
