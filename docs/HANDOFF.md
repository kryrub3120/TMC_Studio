# Przejęcie koordynacji — zacznij tutaj

Na hasło **„przejmuj koordynację”** przeczytaj ten plik w całości. Repo ma wystarczyć: nowe konto nie widzi
czatu projektu, plików projektu ani prywatnych makiet poprzedniego konta.

_Stan na 2026-12-23 13:00 (UTC+0), wydanie 0.23.0. Aktualizuj po każdym większym scaleniu._

## 1. Co czytać, po kolei

1. **Otwarte PR-y** (`gh api 'repos/kryrub3120/TMC_Studio/pulls?state=open&per_page=50'`): w opisie każdego szukaj
   „Stan i następny krok”. To najświeższe notatki.
2. Ten plik.
3. `AGENTS.md`, `CLAUDE.md`, `docs/EDITOR_RULES.md`, `docs/agents/LESSONS.md`.
4. `docs/agents/COORDINATOR.md`, `docs/agents/STATE.md`, `TASKS.md`. STATE i TASKS mogą być starsze niż PR-y.
5. Opisy wdrożeń i źródła makiet: `docs/handoff/`.

Potem odpisz Krystianowi po polsku, krótko: co do scalenia, co w toku, czego potrzebujesz od niego.

## 2. Stan po wydaniu 0.23.0

Cały nowy edytor jest w `main`: paski składu, konspektu i biblioteki, przycisk Widok, panel konta, skróty i Pomoc,
udostępnianie na X, menu kołowe i wspólny dolny pasek. Wersja, „Co nowego”, Pomoc i strona główna to opisują.
Panel TMC Admin jest osobną pracą; aktualny stan w opisach jego PR-ów. #349 to była próba, nie scalać.

## 3. Nowy układ edytora

Wdrożony (`docs/handoff/uklad-edytora.md`). Telefon i samouczek zostają na starym pasku.

**Znany błąd bez poprawki:** przekazanie klubu innemu opiekunowi kończy się błędem bazy.

## 4. Czeka na Krystiana

- Testy wersji 0.23.0 na żywej stronie (komputer, iPad, telefon).
- Repo: po wszystkich zmianach Krystian ustawi je jako **prywatne**. Do tego czasu jest publiczne, więc nie wpisujemy
  sekretów ani danych użytkowników.
- Testy na fizycznym iPadzie (#250).
- Lista „tylko Krystian”: `docs/agents/COORDINATOR.md` §7. Start sprzedaży: `TASKS.md`, „Blokuje start sprzedaży”.

## 5. Stałe ustalenia

- Projektowanie (makiety) na Opusie, wykonanie na Sonnecie, w osobnych wątkach.
- Przed przebudową UI klikalna makieta z opcjami A/B/C; Krystian wybiera.
- Scalanie należy do Krystiana (albo jego wyraźne „scal N”). Produkcja i migracje po jego „tak”.
- Boisko jest najważniejsze. Każdą zmianę sprawdzaj na komputerze, iPadzie, telefonie **i w trybie do druku**.
- Komunikacja po polsku, krótko.

## 6. Decyzje z 23.12

- Edytor: styl z Focusa jako jedyny układ; biblioteka z lewej; prawy przycisk = menu radialne.
- Droga do Pro: opcja A (pasek pod animacją), **bez darmowej próby** 2,5D.
- Udostępnianie: film i link z góry za darmo, 2,5D tylko w Pro.
- PDF z paneli „Ćwiczenie” i „Konspekt” bez Pro. Pro sprzedają animacje.
- Konto Free: najwyżej 3 konspekty z paska, tak jak w bibliotece.
- Pulpit admina: opcja A.

## 7. Notatki na bieżąco

Po każdym większym kroku wątek dopisuje w opisie swojego PR sekcję „Stan i następny krok” (2–4 zdania).
Po większym scaleniu koordynator aktualizuje ten plik. Bez haseł, kluczy, prywatnych adresów i danych
użytkowników: **repo jest publiczne**.
