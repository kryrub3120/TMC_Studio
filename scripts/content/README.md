# Import biblioteki

Eksportuj zakładkę „Moje ronda”, „Moje auty” albo „Moja obrona” jako CSV.
Wzór kolumn dla obrony: `content/samples/defensopedia-przyklady.csv`. W lokalnym pliku
`.env.content` ustaw `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` i opcjonalnie
`NETLIFY_BUILD_HOOK_RONDO`, `NETLIFY_BUILD_HOOK_AUTY` oraz `NETLIFY_BUILD_HOOK_DEFENSO`.

```sh
pnpm content:import --file /sciezka/moje-ronda.csv
pnpm content:import --file /sciezka/moje-ronda.csv --translations /sciezka/prywatne --apply
```

Pierwsza komenda czyta bazę i pokazuje raport. `--apply` zapisuje zmiany i
uruchamia skonfigurowane buildy Netlify, jeśli dane się zmieniły. Podaj `--reslug`, aby zmienić adresy
opublikowanych ćwiczeń i zapisać aliasy. Import zachowuje opublikowane slugi
przy zwykłej zmianie tytułu.

Import zawsze czyta `content/translations`. Możesz powtórzyć `--translations`.
Jeśli ten sam plik występuje w kilku katalogach, pola z ostatniego katalogu
mają pierwszeństwo. Tłumaczenia Premium i eksporty zawierające pełną treść
Premium przechowuj poza publicznym repozytorium i importuj lokalnie.

Workflow **Content import** na `main` przyjmuje ścieżkę do CSV w repozytorium.
Używa zmiennej repozytorium `SUPABASE_URL` i tych samych sekretów.
Domyślnie uruchamia próbę. Włącz opcję `apply` po sprawdzeniu raportu.

[Raport braków do statusu „Gotowe”](../../docs/content-sites/WORKFLOWS.md#raport-braków-do-statusu-gotowe-c3-2) działa lokalnie z opcją `--report` bez konfiguracji Supabase.
