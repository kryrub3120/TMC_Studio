# Defensopedia (`@tmc/defenso`)

Baza ćwiczeń obronnych w dziesięciu działach, od rzutu od bramki rywala do roli bramkarza. Osobna marka
(fiolet `#7A3FF2`) na domenie **defensopedia.com**, zbudowana na wspólnym `packages/site-kit` i wspólnym
backendzie TMC. Strona działa publicznie. Kroki wdrożenia opisuje
[`docs/CONTENT_SITES.md`](../../docs/CONTENT_SITES.md), sekcja „Launching Defensopedia”.

Strony są prerenderowane przy buildzie: angielski pod `/`, polski pod `/pl/`, hiszpański pod `/es/`.

## Uruchomienie lokalne

```bash
pnpm install
pnpm --filter @tmc/site-kit build   # jednorazowo: aplikacja importuje z dist pakietu
pnpm --filter @tmc/defenso dev
pnpm turbo run build --filter=@tmc/defenso
```

Bez `VITE_SUPABASE_URL` i `VITE_SUPABASE_ANON_KEY` dev działa, ale biblioteka nie ma ćwiczeń.

## Gdzie są teksty

| Co | Plik |
| --- | --- |
| Działy: kolejność, nazwy i opisy (EN/PL/ES) | `src/phases.ts` |
| Teksty stron, nagłówki, meta, stopka, karta ćwiczenia | `src/site.ts` |
| Pytania i odpowiedzi | `src/faq-copy.ts` |
| Artykuły bloga | `content/blog/{en,pl,es}/<slug>.md` |
| Kolory marki | `src/index.css` (`--color-accent*`) |

Klucze działów są też słownikiem w bazie (`supabase/migrations`, `defence_phase`). Zmiana nazwy działu
to edycja `src/phases.ts` oraz migracja z etykietą w słowniku (filtry i import). Nowy dział też wymaga migracji.

Teksty interfejsu TMC Studio są w `packages/ui/src/locales` i nie dotyczą tej witryny.

## Zasady i reszta dokumentacji

- Jak działa całość (konto, biblioteka, Premium, płatności, e-maile, produkcja):
  [`docs/content-sites/WORKFLOWS.md`](../../docs/content-sites/WORKFLOWS.md)
- Wspólny kit, publikowanie stron, konfiguracja Netlify: [`docs/CONTENT_SITES.md`](../../docs/CONTENT_SITES.md)
- Plan i zadania: [`docs/content-sites/IMPLEMENTATION_PLAN.md`](../../docs/content-sites/IMPLEMENTATION_PLAN.md),
  [`docs/content-sites/TASKS.md`](../../docs/content-sites/TASKS.md)
- Zasady repo i Definition of Done: [`AGENTS.md`](../../AGENTS.md), [`CLAUDE.md`](../../CLAUDE.md)
