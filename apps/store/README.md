# Tactics Made Clear (`@tmc/store`)

Sklep i strona marki na domenie **tacticsmadeclear.store**: strona główna, „O mnie”, Pass i cennik,
strona e-booka „50 rond na cały sezon”, konto oraz dokumenty prawne. Zbudowana na wspólnym
`packages/site-kit` i wspólnym backendzie TMC (Supabase, Netlify Functions na `tmcstudio.app`).

Strony są prerenderowane przy buildzie: angielski pod `/`, polski pod `/pl/`, hiszpański pod `/es/`.

## Uruchomienie lokalne

```bash
pnpm install
pnpm --filter @tmc/site-kit build   # jednorazowo: aplikacja importuje z dist pakietu
pnpm --filter @tmc/store dev        # http://localhost:5173
```

Bez `VITE_SUPABASE_URL` i `VITE_SUPABASE_ANON_KEY` dev działa, ale logowanie i konto nie łączą się
z bazą. Oba klucze ustaw w `.env.local` (projekt dev).

## Build i testy

```bash
pnpm turbo run build --filter=@tmc/store   # buduje też zależności (site-kit, ui)
pnpm --filter @tmc/store preview           # podgląd zbudowanego dist/
pnpm --filter @tmc/store test              # testy czytają zbudowane dist/
```

Testy (`src/ebook-build.test.ts`, `src/legal-build.test.ts`) sprawdzają wygenerowany HTML, więc
uruchamiaj je po buildzie. Netlify: base directory `apps/store`, komenda build i katalog publikacji
z `netlify.toml`.

## Gdzie są teksty

| Co | Plik |
| --- | --- |
| Teksty stron, nawigacja, meta, stopka (EN/PL/ES) | `src/site.ts` (`storeCopy`) |
| „O mnie”, kariera, publikacje | `src/site.ts` (`aboutCopy`, `career`, `journals`) |
| Pass i cennik | `src/site.ts` (`pricingCopy`) |
| Strona e-booka (tytuł, spis treści, FAQ) | `src/StoreEbook.tsx` (`book`) |
| Dokumenty prawne (regulamin, prywatność, cookies, zwroty, dane firmy) | `packages/ui/src/legal-locales.ts`, `packages/ui/src/legal-details.ts` |
| Wersja dokumentów prawnych | `src/site.ts` (`legalVersion`) |

Teksty interfejsu TMC Studio są w `packages/ui/src/locales` i nie dotyczą tej witryny.

## Zasady i reszta dokumentacji

- Jak działa całość (konto, płatności Stripe, e-maile, produkcja):
  [`docs/content-sites/WORKFLOWS.md`](../../docs/content-sites/WORKFLOWS.md)
- Wspólny kit, publikowanie stron, konfiguracja Netlify: [`docs/CONTENT_SITES.md`](../../docs/CONTENT_SITES.md)
- Plan i zadania: [`docs/content-sites/IMPLEMENTATION_PLAN.md`](../../docs/content-sites/IMPLEMENTATION_PLAN.md),
  [`docs/content-sites/TASKS.md`](../../docs/content-sites/TASKS.md)
- Zasady repo i Definition of Done: [`AGENTS.md`](../../AGENTS.md), [`CLAUDE.md`](../../CLAUDE.md)
