# Rondopedia (`@tmc/rondo`)

Biblioteka rond z diagramami, progresjami i kartami A4 do druku. Osobna marka (pomarańcz `#FF6B2C`)
na domenie **rondopedia.com**, zbudowana na wspólnym `packages/site-kit` i wspólnym backendzie TMC
(Supabase, Netlify Functions na `tmcstudio.app`).

Strony są prerenderowane przy buildzie: angielski pod `/`, polski pod `/pl/`, hiszpański pod `/es/`.

## Uruchomienie lokalne

```bash
pnpm install
pnpm --filter @tmc/site-kit build   # jednorazowo: aplikacja importuje z dist pakietu
pnpm --filter @tmc/rondo dev        # http://localhost:5173
```

Podgląd komponentów wspólnego kita: `/_kit`, `/pl/_kit`, `/es/_kit` (tylko w dev).

Bez `VITE_SUPABASE_URL` i `VITE_SUPABASE_ANON_KEY` dev działa, ale biblioteka pokaże stan błędu:
indeks `/data/index.<lang>.json` powstaje dopiero przy buildzie (`writeLibraryIndexes`). Oba klucze
ustaw w `.env.local` (projekt dev), żeby zobaczyć treść.

## Build

```bash
pnpm turbo run build --filter=@tmc/rondo   # buduje też zależności (site-kit, ui, core, board-svg)
pnpm --filter @tmc/rondo preview           # podgląd zbudowanego dist/
```

Build czyta Supabase kluczem `anon` i zapisuje HTML, `sitemap.xml`, `robots.txt` oraz indeks
wyszukiwarki. Zła `VITE_SUPABASE_URL` = nieudany deploy. Netlify: base directory `apps/rondo`,
komenda build i katalog publikacji z `netlify.toml`.

## Gdzie są teksty

| Co | Plik |
| --- | --- |
| Teksty stron, nagłówki, meta, stopka (EN/PL/ES) | `src/site.ts` |
| Teksty kart ronda, biblioteki, kolekcji | `src/site.ts` (`rondoCardCopy`, `rondoLibraryCopy`, `rondoCollectionCopy`) |
| Artykuły bloga | `content/blog/{en,pl,es}/<slug>.md` (frontmatter: `title`, `description`, `date`, `translations`, `aliases`) |
| Kolory marki | `src/index.css` (`--color-accent*`) |

Teksty interfejsu TMC Studio są w `packages/ui/src/locales` i nie dotyczą tej witryny.

## Zasady i reszta dokumentacji

- Jak działa całość (konto, biblioteka, Premium, płatności, e-maile, produkcja):
  [`docs/content-sites/WORKFLOWS.md`](../../docs/content-sites/WORKFLOWS.md)
- Wspólny kit, publikowanie stron, konfiguracja Netlify: [`docs/CONTENT_SITES.md`](../../docs/CONTENT_SITES.md)
- Plan i zadania: [`docs/content-sites/IMPLEMENTATION_PLAN.md`](../../docs/content-sites/IMPLEMENTATION_PLAN.md),
  [`docs/content-sites/TASKS.md`](../../docs/content-sites/TASKS.md)
- Zasady repo i Definition of Done: [`AGENTS.md`](../../AGENTS.md), [`CLAUDE.md`](../../CLAUDE.md)
