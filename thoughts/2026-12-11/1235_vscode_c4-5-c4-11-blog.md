# VS Code (Copilot) - C4-5 i C4-11: blog i artykuł na Rondopedii i Throwinpedii

**Data:** 2026-12-11 12:35
**Iteracja:** 1

## Zadanie
C4-5 (Rondopedia) i C4-11 (Throwinpedia): wpisy bloga jako pliki Markdown z frontmatter
w `apps/{rondo,auty}/content/blog`, lista wpisów, strona artykułu ze spisem treści i ramką
autora (dr Krystian Rubajczyk, trener UEFA A), osadzanie ćwiczenia przez `::drill{code}`
(tylko darmowe), RSS, wpisy w sitemap. Wygląd: `R-Blog.png`, `R-Artykul.png`,
`R-Artykul-m.png`, `T-Blog.png`, `T-Artykul.png`.

## Decyzje i uzasadnienie

- **Parser w `packages/site-kit/src/blog.ts`, nie w `packages/content`.** `packages/content`
  jest pakietem importu danych z arkuszy (C3-1) i nie ma nic wspólnego z renderowaniem stron.
  Blog potrzebuje parsera w tym samym pakiecie, który renderuje strony, bo ten sam kod
  wykonuje się w SSR na buildzie i jest pokryty testami jednostkowymi.
- **Własny podzbiór Markdown zamiast zależności.** Obsługiwane: `##`/`###`, akapity, listy
  punktowane i numerowane, cytaty, `---`, bold/italic/inline code, linki i `::drill{code}`.
  Świadomie brak tabel, obrazów w treści i HTML w Markdownie — nie są potrzebne w tych
  artykułach, a własny parser nie wymaga nowej zależności (zasada „najpierw najtańsze
  rozwiązanie, które działa” z `AGENTS.md`).
- **`::drill{code}` renderuje się jako komponent React, nie jako HTML.** Parser dzieli treść
  na bloki `{type:'html'}` i `{type:'drill'}`, więc karta ćwiczenia jest zwykłym komponentem
  z linkiem do strony ćwiczenia, a nie wstrzykiwanym HTML-em.
- **Tylko darmowe ćwiczenia.** `resolveDrills` sprawdza `access === 'free'` w indeksie
  biblioteki i pomija Premium oraz nieistniejące kody z ostrzeżeniem w logu builda. Dzięki
  temu artykuł nigdy nie pokazuje zamkniętej karty ani nie wycieka treści Premium do HTML.
- **Grupowanie tłumaczeń po `translations` z frontmattera.** Wpisy deklarują swoje slugi
  w innych językach; `groupTranslations` (union-find) scala je w jeden wpis prerenderu, więc
  `hreflang` linkuje tylko języki, w których artykuł naprawdę istnieje. Wpis bez tłumaczeń
  zostaje osobną stroną z jednym `hreflang`.
- **Filtr tagów bez JS.** Lista używa radio inputów i CSS `:has()`. Bez wsparcia `:has()`
  wszystkie wpisy zostają widoczne — nadal czytelne, bez pustej strony.
- **Okładka rysowana w SVG, gdy brak `cover`.** Wpisy w repo nie mają plików graficznych,
  więc lista nie pokazuje pustych miejsc; wzór boiska używa koloru akcentu witryny
  (pomarańcz Rondopedii, kobalt Throwinpedii).
- **RSS per język** pod `/blog/rss.xml`, `/pl/blog/rss.xml`, `/es/blog/rss.xml` — zgodnie
  z planem §12. Feed zawiera tylko opis i link (pełna treść zostaje na stronie, żeby
  canonical i statystyki były po stronie serwisu).
- **`blog` jako opcja `prerender()`**, nie automat.** Strony bez bloga (sklep) nie ładują
  katalogu `content/blog` i nie generują feedu.

## Co zrobiłem

Nowe pliki:

- `packages/site-kit/src/blog.ts` — parser frontmattera i Markdown, `slugify`, `byDateDesc`.
- `packages/site-kit/src/blog-pages.tsx` — `buildBlogPages`, `blogFeedPath`, `postsForFeed`,
  grupowanie tłumaczeń, rozwiązywanie kart ćwiczeń.
- `packages/site-kit/src/components/BlogListPage.tsx` — lista, filtr tagów, okładka SVG,
  breadcrumbs, `formatBlogDate`.
- `packages/site-kit/src/components/ArticlePage.tsx` — artykuł: lead, byline, ramka
  „W skrócie”, treść z kartami ćwiczeń, ramka autora, spis treści, box „Zapisz”, „Czytaj dalej”.
- `packages/site-kit/scripts/blog-posts.mjs` — wczytanie `content/blog/<locale>/*.md`.
- `packages/site-kit/scripts/rss.mjs` — budowa RSS 2.0.
- `packages/site-kit/src/blog.test.ts` — 20 testów parsera (frontmatter, listy, dyrektywa,
  linki, slugify, błędne dane).
- `packages/site-kit/src/blog-pages.test.tsx` — 8 testów budowy stron (grupowanie, hreflang,
  tylko darmowe ćwiczenia, brak copy języka).
- `packages/site-kit/src/blog-render.test.tsx` — 9 testów renderu (tytuł, ramka autora,
  spis treści, karta ćwiczenia, tekst wokół karty, RSS, brak danych karty).
- `apps/rondo/content/blog/{pl,en,es}/*.md` — wpis „Gra przez trzeciego” w 3 językach.
- `apps/auty/content/blog/{pl,en,es}/*.md` — wpis „Strata po aucie” w 3 językach.

Zmienione pliki:

- `packages/site-kit/src/types.ts` — `BLOG_TAGS`, `BlogTag`, `BlogCopy`, `nav.blog`, `copy.blog`.
- `packages/site-kit/src/render.tsx` — `image`, `feed`, `publishedTime` w `PageTranslation`
  i `PrerenderPage`.
- `packages/site-kit/src/server.tsx` — eksport `buildBlogPages`, `blogFeedPath`, `postsForFeed`,
  `parseBlogPost`.
- `packages/site-kit/src/index.ts` — eksport modułów bloga i komponentów.
- `packages/site-kit/src/components/SiteChrome.tsx` — link „Blog” w nagłówku i stopce.
- `packages/site-kit/src/components/SiteIcon.tsx` — ikona `rss`.
- `packages/site-kit/src/styles.css` — 629 linii stylów bloga (lista, artykuł, karta
  ćwiczenia, ramka autora, spis treści, wersja mobilna).
- `packages/site-kit/scripts/prerender.mjs` — opcja `blog`, wczytanie wpisów, budowa stron,
  generowanie RSS, `og:type=article`, `article:published_time`, `og:image`,
  `<link rel="alternate" type="application/rss+xml">`.
- `apps/rondo/src/site.ts`, `apps/auty/src/site.ts` — copy bloga w PL/EN/ES + `nav.blog`.
- `apps/rondo/src/entry-server.tsx`, `apps/auty/src/entry-server.tsx` — eksport funkcji bloga
  do prerenderu.
- `apps/rondo/scripts/prerender.mjs`, `apps/auty/scripts/prerender.mjs` — `blog: 'rondo'` /
  `blog: 'throwin'`.

## Napotkane problemy

1. **`hreflang` początkowo wskazywał tylko jeden język.** Pierwsza wersja tworzyła osobny
   wpis prerenderu per plik, więc każdy artykuł miał `alternates` tylko dla siebie.
   Rozwiązanie: `groupTranslations` scala wpisy w jedną grupę po `translations` z frontmattera.
2. **Karta ćwiczenia nie renderowała się w lokalnym buildzie.** Bez `VITE_SUPABASE_URL`
   i `VITE_SUPABASE_ANON_KEY` nie ma indeksu biblioteki, więc `resolveDrills` pomija karty
   z ostrzeżeniem. Zweryfikowałem render karty osobno, podstawiając indeks biblioteki
   i renderując artykuł przez `renderToStaticMarkup` — karta pokazuje kod, tytuł, opis
   i link „Otwórz rondo”. W produkcji indeks powstaje z Supabase, tak jak dla stron ćwiczeń.
3. **`og:image` nie był przekazywany.** `PageTranslation` nie miało pola `image`; dodane
   razem z `feed` i `publishedTime`.

## Evidence

```
pnpm test       → 15 tasks successful (w tym 37 nowych testów bloga)
pnpm typecheck  → 19 tasks successful
pnpm lint       → 15 tasks successful (0 errors)
pnpm build      → 11 tasks successful
```

Weryfikacja outputu:

- `apps/rondo/dist/sitemap.xml` — 12 URL: 3× home, 3× premium, 3× lista bloga, 3× artykuł.
- `apps/auty/dist/sitemap.xml` — 12 URL, ten sam układ.
- `apps/rondo/dist/pl/blog/rss.xml` — poprawny RSS 2.0 z `atom:link`, `pubDate`, kategoriami.
- `apps/auty/dist/blog/rss.xml` — to samo po angielsku.
- Head artykułu: `og:type=article`, `article:published_time`, 4× `hreflang` (en/pl/es/x-default),
  `<link rel="alternate" type="application/rss+xml">`.
- `robots.txt` bez zmian; `_redirects` bez zmian.

Manual checks w przeglądarce (localhost:4401, localhost:4402):

- Lista PL Rondopedia: lead card + filtr tagów + RSS, zgodne z `R-Blog.png`.
- Artykuł PL desktop 1440: dwie kolumny (treść + sticky spis treści i box „Zapisz”),
  zgodne z `R-Artykul.png`.
- Artykuł PL mobile 390 i 360: jedna kolumna, brak poziomego przewijania (`overflow: 0`).
- Lista PL Throwinpedia: kobaltowy akcent, zgodne z `T-Blog.png`.
- Karta ćwiczenia: kod, tytuł, opis, „Otwórz rondo →”, rysowana okładka gdy brak miniatury.

## Wynik

Blog działa na obu witrynach w PL/EN/ES: lista z filtrem tagów, artykuł ze spisem treści,
ramką autora i kartami darmowych ćwiczeń, RSS per język, wpisy w sitemap, poprawne SEO
(`og:type=article`, `article:published_time`, `hreflang` per artykuł).

## Status DoD

- [x] Wpisy jako Markdown z frontmatter w `apps/{rondo,auty}/content/blog`
- [x] Po 1 przykładowym wpisie PL/EN/ES na każdą witrynę
- [x] Lista wpisów zgodna z `R-Blog.png` / `T-Blog.png`
- [x] Strona artykułu ze spisem treści i ramką autora zgodna z `R-Artykul.png` / `T-Artykul.png`
- [x] `::drill{code}` osadza tylko darmowe ćwiczenia
- [x] RSS per język
- [x] Wpisy w sitemap
- [x] `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build` zielone
- [x] Brak poziomego przewijania od 360 px
- [x] Teksty w PL/EN/ES

## Dla następnej iteracji / następnego agenta

- Kolejne wpisy dodaje się jako pliki `.md` w `content/blog/<locale>/`; `translations`
  w frontmatterze łączy je w jedną stronę z `hreflang`.
- Tagi są zamkniętą listą w `BLOG_TAGS` (`packages/site-kit/src/types.ts`); nowy tag wymaga
  wpisu w tej liście i etykiet w `copy.blog.tagLabels` każdej witryny.
- Karta ćwiczenia pojawi się dopiero, gdy kod istnieje w indeksie biblioteki i ma
  `access: 'free'`. W lokalnym buildzie bez Supabase karty są pomijane z ostrzeżeniem.
- Nie dodawałem tabel ani obrazów w treści Markdown — parser ich nie obsługuje.
