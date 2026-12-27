# Wydruk sesji, kosz i ikonki (27.12, zatwierdzone)

Makiety (prywatne, konto A): wydruk https://claude.ai/artifact/8yTogz5hCwgavBxQ6VNWAP , kosz, „Dodaj” i ikonki
https://claude.ai/artifact/4rukj6CYRUw1hNwybKUPjY . Zmiana po makiecie: „Dodaj na tablicę” zostaje w **lewym** pasku.

## Kosz w bazie

- `projects.deleted_at`, `projects.deleted_by` (profil, `ON DELETE SET NULL`), migracja `20261227100000_project_trash.sql`.
- Do kosza i z kosza przenosi tylko właściciel; czas i osobę ustawia serwer; nazwy i treści w koszu nie da się zmienić.
- Link dla zawodników nie odpowiada, dopóki projekt jest w koszu.
- `purge_trashed_projects()` co noc (pg_cron) usuwa starsze niż 7 dni.
- Aplikacja sama też ukrywa projekty starsze niż 7 dni.

## Na później („Team i Klub”)

Wspólny kosz z „kto usunął”, bez „Usuń na zawsze”. Liczniki w TMC Admin liczą dziś także projekty w koszu.
