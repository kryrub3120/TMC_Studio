# Drużyny, Team i Klub

Zaakceptowane przez Krystiana 27.12. Makieta zostaje poza repozytorium (repo jest publiczne).

## Model
- Zwykły trener: jedna drużyna, dwa składy po 35. Darmowy: jeden skład, 11 zawodników. Team: to samo, wspólne dla
  do 5 osób. Klub: wiele drużyn ze sztabami, składy bez limitu.
- „Drużyna” ma skład i sesje. Limit dotyczy tylko zapisanych składów, nie kolorów na grafikach.
- Praca klubu zostaje w klubie. Po końcu planu wspólne rzeczy są do odczytu.

## Wdrożone w bazie i aplikacji (PR 2)
- Tabele `squads`, `squad_staff`, `squad_players`, `project_marks`, `project_editing`; prawa i limity w bazie.
- Aplikacja: drużyna trenera (skład 1 = kolor gospodarzy, skład 2 = rywali), sztab bez konta, grupy, miejsce i godzina.
  Zawodnicy w kolorach 3 i 4 zostają w ustawieniach; raz pada pytanie, czy przenieść ich do składu 2.
- Zapis: `projects.version` rośnie przy każdej zmianie treści; zapis idzie tylko na wersję, od której zaczął
  (`lib/documentMerge.ts`), konspekt przez `patch_session`, drużyna przez `save_squad`.

## Wspólna praca (PR 3)
- Klub i Team: zaproszenia z rolą i drużyną, koordynator, drużyny i sztaby w Ustawieniach, limity w TMC Admin,
  zapytanie o wycenę na cenniku (formularz i WhatsApp, `config/clubContact.ts`).
- Bazy: Moje i Team, w Klubie Moje, Sztab i Klub. W górę idzie zawsze kopia, do bazy Klubu bez nazwisk. Kosz
  wspólny z „kto usunął”.
- Na żywo: kanały `squad:<id>` i `org:<id>` (Supabase Realtime, prywatne). Jedna sesja na dzień w drużynie.
  Konspekt piszą wszyscy naraz; pole, w którym ktoś pisze, jest zajęte. Gdy oboje zmienili ten sam tekst, aplikacja
  pyta (Moja, Ta druga, Zostaw obie). Ćwiczenie albo grafikę rysuje jedna osoba, reszta patrzy i może przejąć.
- W drużynie Klubu dowolna liczba zapisanych składów; na boisku są dwa naraz (Ustawienia → Skład: „+ Skład”, wybór gospodarzy i rywali).
- Lista projektów czytana porcjami po 100 bez dokumentów; tablica jest pobierana tylko, gdy zmieniła się jej wersja.

- Klub dodaje wiele drużyn z wklejonej listy (jeden zapis, wszystkie albo żadna); lista drużyn jest zwijana.

## Czego jeszcze nie ma
- Pierwsze wczytanie listy nadal pobiera wszystkie tablice. Pomiar z 27.12: tablica to średnio 7 KB,
  największe konto 130 projektów i około 1 MB przed kompresją. Zalecenie: nie przebudowywać teraz.
- Zmiany nazwy składu, który nie jest na boisku (usunąć go już można: Ustawienia → Skład i stroje).
- Zajęte pole działa w „Więcej o treningu” i w arkuszu konspektu, nie w tabeli zadań sztabu i grupach.
- Zapraszanie wielu trenerów naraz z listy (drużyny z listy już można dodać).
- Włączania dodatkowych modułów Klubu w TMC Admin (baza je przechowuje, modułów jeszcze nie ma).
- Usunięcie starych tabel `teams`, `team_members`, `team_invites` i `profiles.team_id`: osobny PR, bo nie da się go cofnąć.
- Konflikt rysunku po pracy bez internetu: druga wersja zapisuje się jako prywatna kopia, bez okna.

## Co może się zepsuć i co tego pilnuje
| Ryzyko | Test |
| --- | --- |
| Ktoś zobaczy cudzą drużynę albo wrzuci projekt do cudzego klubu | `supabase/tests/database/squads.test.sql` |
| Zniknie skład z ustawień | `squadSync.test.ts`, `squadData.test.ts` |
| Zapis z drugiego urządzenia skasuje zmiany | `documentMerge.test.ts`, `documentSlice.cloudSave.integration.test.ts`, `sharedPlan.test.ts` |
| Ktoś z innego klubu usłyszy zmiany na żywo | `supabase/tests/database/team_club.test.sql` |
| Lista projektów urwie się w połowie albo pokaże starą tablicę | `pages.test.ts`, `projectList.test.ts` |
| Trzeci skład zniknie przy zapisie | `squadData.test.ts` |
