# VS Code — ASCII slug bloga ES (Throwinpedia)

**Data:** 2026-12-16 11:30
**Iteracja:** 1
**Gałąź:** `fix/blog-es-ascii-slug` (worktree `../tmc-vscode`)

## Zadanie

Plik `apps/auty/content/blog/es/perder-el-balón-tras-un-saque.md` ma w nazwie `ó`.
Adres artykułu zawierał znak nie-ASCII, co daje URL kodowany procentowo i różnie
interpretowany przez przeglądarki, Netlify i wyszukiwarki. Zadanie: nazwa ASCII,
test pilnujący wzorca `[a-z0-9-]` dla każdego sluga bloga, przekierowanie 301.

## Decyzje i uzasadnienie

- **Walidacja w parserze, nie w skrypcie builda.** `parseBlogPost` jest jedynym
  miejscem, przez które przechodzi każdy post (build i testy). Wzorzec
  `BLOG_SLUG_PATTERN` = `/^[a-z0-9]+(?:-[a-z0-9]+)*$/` odrzuca wielkie litery,
  podkreślenia, podwójne myślniki i znaki diakrytyczne.
- **Walidacja także dla `translations`.** Slug tłumaczenia trafia do `hreflang`
  i do linków przełącznika języka, więc musi spełniać ten sam wzorzec. Bez tego
  literówka w `translations.es` psułaby adres po cichu.
- **Alias w frontmatter, nie w bazie.** Ćwiczenia mają tabelę `drill_slug_aliases`,
  ale blog jest w repo. Nowe pole `aliases:` w frontmatter jest prostsze, wersjonowane
  razem z treścią i nie wymaga migracji (zadanie: bez migracji).
- **`buildRedirects` rozszerzony, nie nowa funkcja.** Doszło opcjonalne pole
  `route` w aliasie. Aliasy ćwiczeń z bazy go nie mają i zachowują dotychczasową
  walidację ASCII; aliasy bloga przechodzą tylko kontrolę bezpieczeństwa ścieżki
  (`isSinglePathSegment`), bo stary slug może mieć diakrytyki.
- **Dwa warianty źródła przekierowania.** Netlify dopasowuje ścieżkę po dekodowaniu,
  ale przeglądarki wysyłają formę zakodowaną. Generuję oba wpisy: `%C3%B3` i `ó`.
- **Odrzucone:** zmiana sluga bez aliasu (zepsute linki i wyniki wyszukiwania),
  migracja z tabelą aliasów bloga (nadmiar dla jednego pliku w repo).

## Co zrobiłem

1. `git mv` pliku ES na `perder-el-balon-tras-un-saque.md`.
2. Zaktualizowałem `translations.es` w `pl/strata-po-aucie.md` i
   `en/losing-the-ball-after-a-throw-in.md`.
3. `packages/site-kit/src/blog.ts`: `BLOG_SLUG_PATTERN`, walidacja sluga i slugów
   tłumaczeń, pole `aliases` w `BlogPostMeta` (bieżący slug odfiltrowany).
4. `packages/site-kit/scripts/seo.mjs`: aliasy z polem `route`, `isSinglePathSegment`,
   `aliasSources` (wariant zakodowany i zdekodowany).
5. `packages/site-kit/scripts/prerender.mjs`: aliasy bloga dokładane do aliasów ćwiczeń.
6. `apps/auty/content/blog/es/perder-el-balon-tras-un-saque.md`: `aliases:` ze starym slugiem.
7. Testy: 4 nowe w `blog.test.ts`, 2 nowe w `seo.test.mjs`.

## Napotkane problemy

- `seo.test.mjs` nie startował w świeżym worktree: `@tmc/board-svg` nie był zbudowany.
  Rozwiązanie: `turbo run build --filter=@tmc/site-kit` przed testami. To nie zmiana
  w kodzie, tylko kolejność w świeżym klonie.
- Pierwsza wersja `buildRedirects` zgubiła `const existing` przy edycji — wychwycone
  przez test „redirects aliases to the published translations”, przywrócone.

## Evidence

- `npx vitest run` w `packages/site-kit`: **12 plików, 110 testów, wszystkie zielone**
  (przed zmianą 101 testów; +9 nowych).
- `npx turbo run typecheck lint --force`: **27/27 zadań**, 0 błędów, 113 ostrzeżeń
  (wszystkie istniejące wcześniej w `apps/web`).
- `npx turbo run build --force`: **11/11 zadań**. Prerender Throwinpedii: 34 strony.
- `npx turbo run test --force`: **15/15 zadań, 401 testów** (content 25, core 15,
  board-svg 7, content-import 2, web 227, store 15, site-kit 110).
- `pnpm test:functions`: **15 plików, 253 testy, zielone**.
- Build `apps/auty`: `dist/_redirects` zawiera oba wpisy:
  ```
  /es/blog/perder-el-bal%C3%B3n-tras-un-saque/ /es/blog/perder-el-balon-tras-un-saque/ 301
  /es/blog/perder-el-balón-tras-un-saque/ /es/blog/perder-el-balon-tras-un-saque/ 301
  ```
- `dist/es/blog/` zawiera tylko `perder-el-balon-tras-un-saque/` — brak duplikatu strony.
- `dist/sitemap.xml` ma wyłącznie nowy adres ES.
- `hreflang` w artykule ES: en, pl, es, x-default — wszystkie poprawne.
- `WORKFLOWS.md` nie opisuje bloga ani slugów, więc bez zmian (sprawdzone `grep`).

## Wynik

Slug bloga ES jest ASCII, każdy przyszły slug jest walidowany przy buildzie,
stary adres odpowiada przekierowaniem 301 na nowy.

## Status DoD

- [x] Plik przemianowany na ASCII
- [x] Test, że każdy slug bloga to `[a-z0-9-]`
- [x] Przekierowanie 301 ze starego adresu (dwa warianty kodowania)
- [x] `pnpm test`, `pnpm test:functions`, `pnpm typecheck`, `pnpm build`, `pnpm lint` zielone
- [x] Bez migracji
- [x] `WORKFLOWS.md` sprawdzony — nie wymaga zmiany

## Dla następnej iteracji / następnego agenta

- Wzorzec sluga jest teraz twardy: nowy plik bloga z `ó`, `ñ`, wielką literą albo
  podkreśleniem wywali build z czytelnym błędem. To celowe.
- Zmiana sluga opublikowanego artykułu = `git mv` + wpis w `aliases:` w tym samym PR.
- Zadanie 2 (Lighthouse) startuje z nowej gałęzi od świeżego `origin/main`.
