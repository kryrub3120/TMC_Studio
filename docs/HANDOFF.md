# Przejęcie koordynacji — zacznij tutaj

Na hasło **„przejmuj koordynację”** przeczytaj ten plik w całości. Repo ma wystarczyć: nowe konto nie widzi
czatu projektu, plików projektu ani prywatnych makiet poprzedniego konta.

_Stan na 2026-12-23 06:05 (UTC+0), `main` = f0a7a05 (#345). Aktualizuj po każdym większym scaleniu._

## 1. Co czytać, po kolei

1. **Otwarte PR-y** (`gh api 'repos/kryrub3120/TMC_Studio/pulls?state=open&per_page=50'`): w opisie każdego szukaj
   „Stan i następny krok”. To najświeższe notatki.
2. Ten plik.
3. `AGENTS.md`, `CLAUDE.md`, `docs/EDITOR_RULES.md`, `docs/agents/LESSONS.md`.
4. `docs/agents/COORDINATOR.md`, `docs/agents/STATE.md`, `TASKS.md`. STATE i TASKS mogą być starsze niż PR-y.
5. Opisy wdrożeń i źródła makiet: `docs/handoff/`.

Potem odpisz Krystianowi po polsku, krótko: co do scalenia, co w toku, czego potrzebujesz od niego.

## 2. Stan PR-ów (23.12 rano)

W `main` z ostatniej nocy: #354, #353, #344, #342, #350, #340, #345 (wcześniej #338, #339, #347, #348).

**Zostało do nocnego scalenia** (robi wątek „Połącz nowy edytor bez regresji”): #341 (konto i ustawienia po prawej),
potem #346 (skróty i Pomoc; zawiera #341). Jeśli nie ma ich w `main`, sprawdź ich opisy.

**Szkice bez zgody na scalenie:**

| PR | Co |
| --- | --- |
| #362 | Nazwa projektu nie znika na górnej belce |
| #351 | Udostępnianie animacji na X (pasek z filmem i opisem) |
| #352 → #355 → #356 → #357 → #358 → #360 → #361 | TMC Admin, etapy 1–7. Każdy stoi na poprzednim |
| #343 | Skróty rysowania otwierają Focus (z innego projektu, może być zbędny po #339) |
| #349 | **PRÓBA, nie scalać.** Wspólny podgląd. **Aktualna kolejność i konflikty są w jego opisie.** |

#337 jest nieaktualny, można zamknąć.

## 3. Nowy układ edytora

Zatwierdzony (`docs/handoff/uklad-edytora.md`). #359 jest scalony **tylko do wspólnej gałęzi #349**, nie do `main`.
Nowy PR do `main` powstanie po #346. Dolny pasek robi wątek „Połącz dolny pasek z Focusem”.
Udostępnianie i panel admina: opisy w `docs/handoff/udostepnianie.md` i `panel-admin.md`, stan w PR-ach wyżej.

**Znany błąd bez poprawki:** przekazanie klubu innemu opiekunowi kończy się błędem bazy.

## 4. Czeka na Krystiana

- Testy na żywej stronie po nocnych scaleniach; lista testów w opisie #349.
- Zgoda na scalenie szkiców z tabeli (sugerowana kolejność w #349: #362, #351, układ).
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
