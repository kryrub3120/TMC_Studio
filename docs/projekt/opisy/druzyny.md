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

## Zostaje (PR 3)
Wspólna praca na żywo, bazy Sztab i Klub, koordynator, zaproszenia z drużyną, limity w TMC Admin, cennik,
lżejsza lista projektów (bez całych dokumentów), usunięcie starych tabel `teams`, `team_members` i starych pól.

## Co może się zepsuć i co tego pilnuje
| Ryzyko | Test |
| --- | --- |
| Ktoś zobaczy cudzą drużynę albo wrzuci projekt do cudzego klubu | `supabase/tests/database/squads.test.sql` |
| Zniknie skład z ustawień | `squadSync.test.ts`, `squadData.test.ts` |
| Zapis z drugiego urządzenia skasuje zmiany | `documentMerge.test.ts`, `documentSlice.cloudSave.integration.test.ts`, `sharedPlan.test.ts` |
