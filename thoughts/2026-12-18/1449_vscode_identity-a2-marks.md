# VS Code — A2: znaki Zryw + Razem

**Data:** 2026-12-18 14:49
**Iteracja:** 1
**Zadanie:** A2 z `docs/IDENTITY_ROLLOUT.md` — przygotować 3 symbole SVG z funkcji
`symbol` w `identity.mjs` (rewizja `ada913e`), sprawdzić 16/24/32/48 px, oba tła
i faviconę. Dostarczyć pliki źródłowe w `brand/` i podgląd. Bez podpinania do
aplikacji.

## Decyzje i uzasadnienie

- **Baza:** `origin/main` = `afdedb5`, gałąź `codex/identity-a2-marks`. Plan A2
  i dokument A0 czytane z `codex/identity-rollout-plan`, bo na `main` ich nie ma.
- **Plik kanoniczny = dosłowny wynik `symbol(i)`.** A0 §1 ostrzega, że
  `apps/*/public/*.svg` w #124 nie są znakami `brand=6`. Dlatego
  `marks/<produkt>.svg` jest bajtowo zgodny z `symbol(i)` (poza zamianą
  `aria-label` na `<title>`), a nie „ładniejszą” wersją.
- **`aria-label` -> `<title>`.** `aria-label` na `<svg>` ginie przy osadzeniu
  przez `<img>`; `<title>` jest standardem i działa w obu trybach. Nazwa marki
  zostaje tekstem dostępnym.
- **Trzy palety zamiast dwóch.** `ada913e` rysuje Studio na atramencie, ale
  Rondopedię i Throwinpedię atramentem na papierze. Przeniesienie ich 1:1 na
  ciemne tło daje zniknięcie części rysunku (potwierdzone zrzutem 16 px:
  pokrycie spadało z 47,7% do 16,8%). Dlatego rola `neutral` jest odwracana
  (atrament <-> papier) w wariancie na przeciwne tło.
- **Dwa kolory wyprowadzone.** A0 podaje odpowiedniki on-light tylko dla
  Rondopedii (`#AC3212`) i Throwinpedii (`#1748BF`). Studio nie miało wariantu
  na papier, bo w `ada913e` nigdy tam nie występowało. Wyprowadziłem `#3F7B0A`
  i `#1F7A72`: ten sam odcień (h92, h175), przyciemniony do 5,00:1. Oba są
  oznaczone w README jako wyprowadzone, do akceptacji właściciela.
- **Favicona na ciemnym kafelku.** Jasny akcent Studio ma 1,23:1 na białym
  (A0 §5.4), więc znak zniknąłby na jasnym pasku kart. Kafelek `#101D26`,
  `rx=6`, znak wyśrodkowany po zmierzonym obrysie, bok 23 z 32 px.
- **Bez zmian w aplikacji.** Zero zmian w `apps/*`, `packages/*`, `netlify/`,
  `supabase/`, `package.json` i konfiguracji. Generator nie ma zależności.

## Co zrobiłem

- `brand/zryw/build.mjs` — generator: 9 znaków (kanoniczny + on-dark + on-light
  dla każdego produktu) i 3 favicony. Geometria przeniesiona 1:1.
- `brand/zryw/check.mjs` — weryfikacja: zgodność kształtu z `ada913e` przez
  `git show`, kontrasty, metryki czytelności, zrzuty i arkusz porównawczy.
- `brand/zryw/README.md` — dokumentacja plików, kolorów, favicony i wskazówki
  dla R1/T1/S1.
- `brand/zryw/marks/*.svg`, `brand/zryw/favicons/*.svg` — 12 plików wynikowych.

## Napotkane problemy

1. **`docs/IDENTITY_ROLLOUT.md` nie istnieje na `main`.** Plik jest tylko na
   `codex/identity-rollout-plan` (commit `fa8d9b0`). Przeczytałem go stamtąd.
2. **Pierwsza wersja favicony miała za mały znak.** Bok 21 z 32 px dawał przy
   16 px znak nieodróżnialny od kropki. Porównałem 19/21/23/24/25 i wybrałem 23.
3. **Pierwsza wersja metryki „najcieńszej kreski” była błędna.** Liczyła też
   przebiegi na krawędzi znaku i dawała 16 px dla favicony (czyli cały kafelek).
   Poprawiłem: teraz skanuje wiersze i kolumny, a favicona jest liczona bez
   kafelka (kolor tła kafelka jest wykluczany).
4. **Pierwszy arkusz porównawczy był nieczytelny** — tabela szersza niż
   viewport, znaki nachodziły na siebie. Przebudowałem na układ sekcyjny.
5. **Pierwsza wersja pliku kanonicznego nie była dosłownym wynikiem `ada913e`**
   — dla Rondopedii i Throwinpedii użyłem kolorów on-light. Wykryte przez
   porównanie tekstowe z `symbol(i)`. Poprawione: `approved` to teraz osobna
   paleta.

## Evidence

```sh
node brand/zryw/build.mjs
# Zapisano 9 znaków i 3 favicony w brand/zryw/.

node brand/zryw/check.mjs
# 1. Kształt: 0 px różnicy maski alfa na 1 000 000 dla wszystkich trzech znaków
# 2. Kontrast najsłabszego koloru: 3,06:1 (Throwinpedia na ciemnym) do 9,71:1
# 3. Czytelność 16/24/32/48 px na obu tłach: każdy znak 1 składowa przy 16 px
# 4. Favicony 16/32 px: pokrycie 30,1-31,6% przy 16 px, 1 składowa
```

Porównanie tekstowe plików kanonicznych z `symbol(i)` z `ada913e`:
`tmc-studio: IDENTYCZNY`, `rondopedia: IDENTYCZNY`, `throwinpedia: IDENTYCZNY`.

Zrzuty i arkusz: `test-results/design/zryw/` (katalog ignorowany przez git).

Czego nie dało się sprawdzić: rzeczywistego paska kart przeglądarki i ekranu
telefonu — wymaga to wdrożenia favicony w aplikacji, czyli zadania R1/T1/S1.
Sprawdzone zastępczo: render 16 i 32 px na tle `#101D26` i `#FFFFFF`.

## Wynik

Trzy zatwierdzone symbole dostępne jako pliki źródłowe w trzech wariantach
kolorystycznych plus trzy favicony. Kształt identyczny z `ada913e`. Czytelność
potwierdzona przy wszystkich czterech rozmiarach na obu tłach. Nic nie jest
podłączone do aplikacji.

## Status DoD

- [x] 3 symbole SVG z funkcji `symbol` w `identity.mjs`
- [x] Sprawdzone 16, 24, 32 i 48 px
- [x] Sprawdzone oba tła (jasne i ciemne)
- [x] Favicony przygotowane i sprawdzone przy 16 i 32 px
- [x] Pliki źródłowe w `brand/`
- [x] Podgląd (arkusz porównawczy + README)
- [x] Bez podpinania do aplikacji
- [x] Bez zmian komponentów, zależności i konfiguracji

## Dla następnej iteracji / następnego agenta

- **A3 (Claude):** `#3F7B0A` i `#1F7A72` to jedyne kolory wyprowadzone —
  wymagają akceptacji właściciela albo korekty. Reszta pochodzi z A0 §1.
- **R1/T1/S1:** używać `-on-dark` / `-on-light` zależnie od tła kontenera.
  Pliki mają kolory stałe, nie `currentColor`.
- **Favicona:** jedna dla całej domeny, bez podmiany w czasie działania
  (A0 §5.4). Wgrywać dopiero w zadaniu aplikacyjnym.
- **Nie scalać #121–124.** Ten PR nie przenosi żadnego commita z tych gałęzi.

---

## Iteracja 2 — decyzje Claude'a i domknięcie A2

**Data:** 2026-12-18 22:51

### Co się zmieniło

1. **Baza.** `git fetch && git merge origin/main` — gałąź startowała z `afdedb5`,
   po scaleniu #125 i #126 fast-forward do `450545e`. `docs/IDENTITY_ROLLOUT.md`
   i `docs/IDENTITY_A0.md` są teraz na `main`; przeczytane §1 i §5.4.
2. **Decyzja 1 (Studio na jasnym tle).** `#3F7B0A` (korpus) i `#1F7A72` (noga)
   przyjęte, oznaczone „wyprowadzone, A2, 18.12”. Tylko dla znaku na jasnym tle;
   domyślny pozostaje wariant na `#101D26`, bo strony Studio są ciemne.
3. **Decyzja 2 (ink ↔ papier).** Przyjęta, geometria bez zmian. Plik kanoniczny
   `marks/<produkt>.svg` **przebudowany na bajtowo identyczny** z `symbol(i)`
   z `ada913e` — wcześniej miał `<title>` i łamany zapis, więc nie był dosłownym
   wynikiem. `check.mjs` porównuje teraz także bajty, nie tylko maskę alfa.
4. **Decyzja 3 (`<title>`).** Przyjęta dla wariantów do osadzania. W README
   dopisane: gdy znak stoi obok tekstowej nazwy marki, osadzać z `alt=""`
   (dekoracja), żeby czytnik nie czytał nazwy dwa razy.
5. **Podgląd.** `arkusz.png` skopiowany do
   `docs/content-sites/design/Zryw-A2-znaki.png` (commitowalny, bo
   `test-results/` jest ignorowany). README linkuje ten plik.
6. **Poprawki w README.** Kontrast `#ACFA68` na białym: 1,26:1 (było 1,23:1,
   niezgodne z A0 §5.4). Wskazanie wordmarków A3 zamiast „osobna decyzja”.

### Evidence (iteracja 2)

```sh
node brand/zryw/build.mjs
# Zapisano 9 znaków i 3 favicony w brand/zryw/.

cmp /tmp/ref-<produkt>.svg brand/zryw/marks/<produkt>.svg
# tmc-studio: BAJTOWO IDENTYCZNY
# rondopedia: BAJTOWO IDENTYCZNY
# throwinpedia: BAJTOWO IDENTYCZNY

node brand/zryw/check.mjs
# 1. Kształt: 0 px różnicy maski alfa na 1 000 000, bajtowo identyczny (3/3)
# 2. Kontrast: 3,06:1 (Throwinpedia na ciemnym) do 9,71:1
# 3. Czytelność 16/24/32/48 px: 1 składowa przy 16 px na obu tłach
# 4. Favicony 16/32 px: pokrycie 30,1-31,6% przy 16 px, 1 składowa
```

### Status DoD (iteracja 2)

- [x] Gałąź zmergowana z `origin/main` (`450545e`)
- [x] Trzy decyzje zapisane w `brand/zryw/README.md`, sekcja „Decyzje”
- [x] Plik kanoniczny bajtowo zgodny z `symbol(i)` z `ada913e`
- [x] `<title>` w wariantach, `alt=""` opisane dla R1/T1/S1
- [x] Zero zmian w `apps/*`, `packages/*`, `netlify/`, `supabase/`
- [x] Zrzut arkusza w `docs/content-sites/design/`, `test-results/` niecommitowany
- [x] Raport A2 zostaje w `thoughts/2026-12-18/`

### PR

[#130](https://github.com/kryrub3120/TMC_Studio/pull/130) — `feat(brand): A2 — znaki
Zryw dla trzech produktów`, jeden commit `bc23ed8`, 18 plików, baza `main`
(`450545e`). Arkusz osadzony w opisie PR jako obraz. **Nie scalony** — decyzja
Krystiana.

### Błąd do zapamiętania

Przy próbie wstawienia obrazu do opisu PR utworzyłem przez MCP kilka plików
`.tmp-*` w repo (commit `f977c86` i kolejne). Cofnięte przez `git reset --hard`
do `bc23ed8` i `push --force-with-lease`. Wniosek: obraz w opisie PR wstawiać
przez `gh pr edit --body-file`, nie przez commit pliku tymczasowego.

---

## Iteracja 3 — weryfikacja po merge #125–#129 i domknięcie PR

**Data:** 2026-12-18 (sesja VS Code, `codex/identity-a2-marks`)

### Co sprawdzone

1. **Baza.** `git fetch origin --prune` + `git merge origin/main` → fast-forward
   z `afdedb5` do `450545e`. Na `main` są już #125 (plan), #126, #127 (A1),
   #128 (A3) i #129 (G1). Plan `docs/IDENTITY_ROLLOUT.md` i `docs/IDENTITY_A0.md`
   §1/§5.4 przeczytane **z `main`**, nie z gałęzi planu.
2. **Trzy decyzje w `brand/zryw/README.md`, sekcja „Decyzje”.** Zapisane:
   - Studio na jasnym tle `#3F7B0A` (korpus) + `#1F7A72` (noga), oznaczone
     „wyprowadzone, A2, 18.12”, domyślny wariant na `#101D26`;
   - zamiana ink ↔ papier przyjęta, geometria bez zmian, `marks/<produkt>.svg`
     bajtowo zgodny z `symbol(i)` z `ada913e`;
   - `<title>` zamiast `aria-label`, a obok tekstowej nazwy marki `alt=""`.
3. **Zgodność bajtowa z `ada913e`.** `check.mjs` pobiera `symbol(i)` przez
   `git show` z rewizji i porównuje maskę alfa **oraz** bajty pliku:
   3/3 znaki `bajtowo identyczny`, różnica maski **0 px / 1 000 000**.
4. **Odtwarzalność.** `node brand/zryw/build.mjs` nie zmienia ani jednego pliku
   w `brand/zryw/` (`git status` czysty) — commitowanе SVG są dokładnie tym, co
   produkuje generator.
5. **Kontrasty przeliczone niezależnie** (WCAG 2.x, relative luminance):
   `#3F7B0A` 5,05:1, `#1F7A72` 5,00:1, `#AC3212` 6,35:1, `#1748BF` 7,52:1 na
   papierze `#FCFCF9`; `#62D5CB` 9,71:1, `#FF572C` 5,43:1, `#235BEA` 3,06:1 na
   atramencie `#101D26`. Zgodne z tabelą w README.
6. **Zakres.** `git diff --name-only origin/main...HEAD` → 18 plików, wszystkie
   w `brand/zryw/`, `docs/content-sites/design/` i `thoughts/2026-12-18/`.
   `apps/*` i `packages/*`: **0 plików**. `apps/*/public/favicon.svg`
   nietknięte. `test-results/` nietknięty w indeksie (`.gitignore:40`).
7. **Podgląd.** `docs/content-sites/design/Zryw-A2-znaki.png` (2200×4992) ma
   SHA-256 identyczny z `test-results/design/zryw/arkusz.png`, czyli jest
   dokładnie tym arkuszem, który produkuje `check.mjs`.

### Poprawki w tej iteracji

- `brand/zryw/build.mjs`: komentarz do favicony podawał `1,23:1` jako kontrast
  „na białym”, a `1,23:1` to wartość na papierze `#FCFCF9`. Na białym `#FFFFFF`
  jest `1,26:1` — zgodnie z A0 §5.4. Komentarz rozdziela oba tła; kod i wynik
  bez zmian.
- Opis PR #130: baza `main` opisana jako „po #125 i #126”, a jest po #125–#129
  (w tym A3 z `brand/zryw-wordmarks/`). Poprawione, żeby recenzent wiedział, że
  nazwy marek pochodzą z A3, a ten PR dodaje wyłącznie znaki.

### Evidence (iteracja 3)

```sh
git fetch origin --prune && git merge origin/main
# Already up to date. HEAD = 450545e + bc23ed8 (1 commit przed main)

node brand/zryw/build.mjs
# Zapisano 9 znaków i 3 favicony w brand/zryw/.
git status --short brand/        # brak zmian → pliki odtwarzalne

node brand/zryw/check.mjs
# 1. Kształt: 0 px / 1 000 000, bajtowo identyczny (3/3)
# 2. Kontrast: TMC Studio 9,71:1 / 5,00:1; Rondopedia 5,43:1 / 6,35:1;
#    Throwinpedia 3,06:1 / 7,52:1
# 3. Czytelność 16/24/32/48 px: 1 składowa przy 16 px na obu tłach
# 4. Favicony 16/32 px: pokrycie 30,1–31,6% przy 16 px, 1 składowa

shasum -a 256 docs/content-sites/design/Zryw-A2-znaki.png \
             test-results/design/zryw/arkusz.png
# d5b8f277...  oba pliki identyczne

git diff --name-only origin/main...HEAD | grep -E '^(apps|packages)/'  # brak
```

### Status DoD (iteracja 3)

- [x] `git fetch` + `git merge origin/main`, plan i A0 czytane z `main`
- [x] README: sekcja „Decyzje” z trzema decyzjami (w tym „wyprowadzone, A2, 18.12”)
- [x] Plik kanoniczny bajtowo zgodny z `symbol(i)` z `ada913e` (3/3)
- [x] `<title>` w wariantach; `alt=""` opisane dla R1/T1/S1
- [x] Bez podpinania do `apps/*` i `packages/*`, favicony aplikacji nietknięte
- [x] Raport w `thoughts/2026-12-18/`
- [x] `sheet.png` w `docs/content-sites/design/` + obraz w opisie PR
- [x] `test-results/` niecommitowany
- [x] Commit `feat(brand): A2 — znaki Zryw dla trzech produktów`, PR #130, nie scalony
