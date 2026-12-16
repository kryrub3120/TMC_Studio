# VS Code — Lighthouse ≥ 95 na stronach startowych (SEO i dostępność)

**Data:** 2026-12-16 11:50
**Iteracja:** 1
**Gałąź:** `perf/lighthouse-homepages` (worktree `../tmc-vscode`, od `origin/main` = `09aef7a`)

## Zadanie

Lighthouse ≥ 95 w kategoriach SEO i dostępność na stronach startowych
rondopedia.com, throwinpedia.com i tacticsmadeclear.store.

## Decyzje i uzasadnienie

- **Najpierw pomiar, potem zmiany.** Wynik 100/100 na wszystkich dziewięciu
  przebiegach (3 domeny × EN/PL/ES) oznacza, że w kodzie nie ma czego naprawiać.
  Wprowadzanie „optymalizacji” bez zmierzonego problemu byłoby zgadywaniem.
- **Wynik zapisany jako brama, nie jako jednorazowy raport.** Bez tego kolejny
  sprint mógłby po cichu zepsuć dostępność i nikt by tego nie zauważył.
  `scripts/check-lighthouse.mjs` + `pnpm check:lighthouse` daje powtarzalną kontrolę.
- **Lighthouse i `serve` przez `npx`, nie jako zależności.** Oba narzędzia są
  ciężkie i potrzebne tylko przy tej jednej kontroli. `npx --yes` pobiera je
  przy pierwszym uruchomieniu, więc `pnpm install` i CI nie płacą tego kosztu.
- **Skrypt serwuje zbudowane `dist/`.** Mierzy dokładnie to, co trafia na Netlify
  (statyczny prerender), a nie serwer dev Vite, który ma inne bundlowanie.
- **Wolny port z OS, nie stały.** Trzy serwery mogą działać równolegle bez kolizji.
- **Brak kategorii = 0 punktów.** Gdyby Lighthouse nie zwrócił kategorii (błąd
  uruchomienia), bramka musi to złapać, a nie przepuścić jako `undefined`.
- **Logika oddzielona od CLI.** Pierwsza wersja uruchamiała cały skrypt przy
  imporcie, więc testy jednostkowe trwały 115 s (odpalały Chrome). Po wydzieleniu
  `main()` i strażnika `import.meta.url` testy trwają 0,7 s.
- **Odrzucone:** dodanie Lighthouse do CI na tym etapie. CI na `ubuntu-latest`
  wymagałoby instalacji Chrome i wydłużyłoby każdy PR o kilka minut. Bramka jest
  dostępna lokalnie i w `pnpm verify` może dojść później, gdy będzie potrzebna.

## Co zrobiłem

1. Zbudowałem trzy strony (`turbo run build --filter=@tmc/rondo/auty/store`).
2. Uruchomiłem Lighthouse 12 na 9 adresach (3 domeny × EN/PL/ES), kategorie
   `seo` i `accessibility`. Wynik: **100/100 wszędzie**.
3. Sprawdziłem, że strony mają pełną treść (nie pusty szkielet) — `curl` + usunięcie
   tagów pokazało nagłówki, filtry, sekcje i stopkę w każdym języku.
4. Dodałem `scripts/check-lighthouse.mjs` (brama z progiem 95, `--only`, `--threshold`).
5. Dodałem `scripts/__tests__/check-lighthouse.test.ts` (6 testów logiki progów).
6. Dodałem `"check:lighthouse"` w `package.json`.
7. `.lighthouse/` w `.gitignore`.
8. `docs/content-sites/WORKFLOWS.md` §8: opis `pnpm check:lighthouse`.

## Napotkane problemy

- `npx lighthouse` przy pierwszym uruchomieniu próbował instalować pakiet
  interaktywnie i zawiesił terminal. Rozwiązanie: `npx --yes lighthouse@12`.
- `export PATH=...` bez `/opt/homebrew/bin` zgubił `pnpm` i `node`. Poprawny PATH
  w tym środowisku: `/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin`.
- Pierwsza wersja skryptu uruchamiała się przy imporcie (115 s w testach).
  Naprawione strażnikiem `fileURLToPath(import.meta.url) === process.argv[1]`.

## Evidence

Pomiar (Lighthouse 12, Chrome headless, `dist/` z `pnpm build`):

| Adres | SEO | Dostępność |
| --- | --- | --- |
| rondopedia.com/ | 100 | 100 |
| rondopedia.com/pl/ | 100 | 100 |
| rondopedia.com/es/ | 100 | 100 |
| throwinpedia.com/ | 100 | 100 |
| throwinpedia.com/pl/ | 100 | 100 |
| throwinpedia.com/es/ | 100 | 100 |
| tacticsmadeclear.store/ | 100 | 100 |
| tacticsmadeclear.store/pl/ | 100 | 100 |
| tacticsmadeclear.store/es/ | 100 | 100 |

Brak audytów z wynikiem < 1 poza `informative`/`notApplicable`/`manual`.

Bramka:
- `pnpm check:lighthouse` → 9 × `ok`, „Lighthouse gate passed”, exit 0.
- `pnpm check:lighthouse --only=rondo --threshold=101` → 3 × `FAIL`, exit 1.
  (Test negatywny: bramka naprawdę odrzuca wyniki poniżej progu.)

Testy i kontrole:
- `pnpm test:functions`: **17 plików, 264 testy** (w tym 6 nowych).
- `npx turbo run test --force`: **15/15 zadań** (content 25, core 15, board-svg 7,
  content-import 2, web 227, store 18, site-kit 107).
- `npx turbo run typecheck lint --force`: **27/27 zadań**, 0 błędów
  (3 ostrzeżenia site-kit i 113 `apps/web` — wszystkie istniejące wcześniej).
- `npx turbo run build --force`: 11/11 zadań.

## Wynik

Wymóg „Lighthouse ≥ 95 (SEO i dostępność) na stronach startowych trzech domen”
jest spełniony z zapasem (100/100) i zabezpieczony bramką, która nie pozwoli
zejść poniżej progu bez czerwonego wyniku.

## Status DoD

- [x] Pomiar Lighthouse na trzech stronach startowych, SEO i dostępność
- [x] Wynik ≥ 95 (faktycznie 100/100 na 9 adresach)
- [x] Powtarzalna brama `pnpm check:lighthouse` z progiem 95
- [x] Testy logiki bramki (6 testów), w tym test negatywny progu
- [x] `pnpm test`, `pnpm test:functions`, `pnpm typecheck`, `pnpm build`, `pnpm lint` zielone
- [x] Bez migracji
- [x] `WORKFLOWS.md` zaktualizowany (nowa komenda w sekcji testów)

## Dla następnej iteracji / następnego agenta

- Bramka mierzy strony startowe. Gdy dojdzie C8-2 (pełne QA), warto rozszerzyć
  `SITES`/`LANGUAGES` o karty ćwiczeń i cennik — skrypt już przyjmuje listę.
- Bramka nie jest w CI. Jeśli ma być, trzeba dodać krok instalujący Chrome
  (`browser-actions/setup-chrome`) i podnieść limit czasu joba.
- Wynik 100/100 dotyczy statycznego prerenderu bez danych z Supabase (lokalny
  build bez `.env.local`). Na produkcji z treścią z bazy warto powtórzyć pomiar
  na prawdziwych adresach — skrypt przyjmuje dowolny URL po zmianie `SITES`.
