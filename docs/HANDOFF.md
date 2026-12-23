# Przejęcie koordynacji — zacznij tutaj

Na hasło **„przejmuj koordynację”** przeczytaj ten plik w całości. Repo ma wystarczyć: nowe konto nie widzi
czatu projektu, plików projektu ani prywatnych makiet poprzedniego konta.

_Stan na 2026-12-23 03:30 (UTC+0). Aktualizuj po każdym większym scaleniu._

## 1. Co czytać, po kolei

1. **Otwarte PR-y** (`gh api 'repos/kryrub3120/TMC_Studio/pulls?state=open&per_page=50'`): w opisie każdego szukaj
   „Stan i następny krok”. To najświeższe notatki.
2. Ten plik.
3. `AGENTS.md`, `CLAUDE.md`, `docs/EDITOR_RULES.md`, `docs/agents/LESSONS.md`.
4. `docs/agents/COORDINATOR.md`, `docs/agents/STATE.md`, `TASKS.md`. STATE i TASKS mogą być starsze niż PR-y.
5. Opisy wdrożeń i źródła makiet: `docs/handoff/`.

Potem odpisz Krystianowi po polsku, krótko: co do scalenia, co w toku, czego potrzebujesz od niego.

## 2. W toku (szkice PR)

| PR | Co |
| --- | --- |
| #340 | Przycisk „Widok” zamiast panelu Warstwy (stoi na #344) |
| #341 | Panel konta i ustawień po prawej |
| #342 | Cienki pasek konspektu, jeden konspekt na dzień (po #344; datę brać z ustawień z #341) |
| #343 | Narzędzia rysowania otwierają Focus |
| #344 | Poziomy pasek składu i formacji |
| #345 | Biblioteka jako pasek pod boiskiem |
| #346 | Dymki skrótów, pasek skrótów, nowa Pomoc |
| #350 | Droga do Pro w pasku pod animacją |
| #351 | Udostępnianie animacji na X (pasek z filmem i opisem) |
| #352 | TMC Admin: logowanie Google i hasłem, kod z telefonu, dziennik zmian (etap 1) |
| #354 | **Pilne:** utwardzenie bazy (tabela `profiles`). Scalić przed #352 |
| #349 | **PRÓBA, nie scalać.** Wszystko razem, do podglądu. **Aktualna kolejność scalania jest w jego opisie lub w wątku integracji.** |

W `main` są już #338 (0.22.0), #339 (zasady), #347 (eksport, druk, 2,5D, telefon) i #348 (cennik, okna zakupu).
#337 jest nieaktualny, można zamknąć.

## Plan na noc z 23.12

- **Pilne:** #354.
- Dokończyć bibliotekę (#345) i udostępnianie na X (#351).
- Etap 2 TMC Admin (osobny PR na gałęzi z #352).
- Nowy układ edytora: budowany na gałęzi z #349, w wątku „Wdróż nowy układ edytora”.
- Lista testów na rano: w opisie #349.

**Zgoda Krystiana na scalanie w nocy**, gdy CI będzie zielone: #344, #342, #354, #350, #340, #345, #341, #346 i ten plik
(#353). Scalenie trafia od razu na tmcstudio.app, a #354 uruchamia też migrację na produkcji. #351, #352 i nowe PR
nie były wymienione: przed ich scaleniem zapytaj. #349 nie scalać. Kolejność: opis #349.

## 3. Zatwierdzone, czeka na kod

- **Nowy układ edytora** (`docs/handoff/uklad-edytora.md`): scala się po paskach składu, biblioteki,
  konspektu i panelu konta. Cztery osobne PR-y w kolejności z opisu.
- **Udostępnianie animacji** (`docs/handoff/udostepnianie.md`) i **panel TMC Admin**
  (`docs/handoff/panel-admin.md`): wdrożenie w osobnych wątkach; sprawdź, czy mają już PR.

## 4. Czeka na Krystiana

- Review i scalenie pasków edytora po sprawdzeniu podglądu.
- Repo: po wszystkich zmianach Krystian ustawi je jako **prywatne**. Do tego czasu jest publiczne, więc nie wpisujemy
  sekretów ani danych użytkowników.
- Testy na fizycznym iPadzie (#250) i własna lista testów widoku A.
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
