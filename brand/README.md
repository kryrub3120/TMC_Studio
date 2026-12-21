# brand/

Assety marki TMC Studio (logo, favicon, social, OG).

**📖 Dokumentacja dla agentów/developerów:** [`../docs/BRAND_ASSETS.md`](../docs/BRAND_ASSETS.md)
— geometria znaku, spec strzałki, warianty per tło, implementacja w kodzie (favicon/OG/React), export PNG/ICO, do/don't.

**Podgląd całości:** otwórz `brand-guide.html` w przeglądarce.

## Pliki
| Plik | Użycie |
|------|--------|
| `logo-horizontal.svg` | **Primary** — nav, nagłówki, stopki, email |
| `logo-mark.svg` / `logo-mark-on-light.svg` | Znak (ciemne / jasne tło) |
| `logo-stacked.svg` | Kompozycje kwadratowe |
| `logo-white.svg` | Mono biały — na kolorze/zdjęciu |
| `favicon.svg` | Favicon (uproszczony, 32×32) |
| `social-profile.svg` | Avatar social |
| `og-banner.svg` | OG / YouTube header (1200×630) |
| `_pitch-def.svg.frag` | Reużywalny fragment (boisko+strzałka) z placeholderami `STROKE`/`ARROW`/`CASING` |

> Zmieniasz znak? Edytuj `_pitch-def.svg.frag` i regeneruj warianty, żeby zostały spójne. Kolory UI aplikacji → `packages/ui/src/theme/tokens.css` (nie hardcoduj).

## Rondopedia i Throwinpedia (system marki v2)

Źródło: artboard „Marka” na kanwie projektu stron (https://claude.ai/artifact/JMLeJquybspTmwBL9VGKm4).
Wspólne: granatowy zaokrąglony kwadrat `#0B1220`, Inter 800, „pedia” w kolorze marki.

| Plik | Użycie |
|------|--------|
| `rondopedia/logo-mark.svg`, `throwinpedia/logo-mark.svg` | Znak 32×32; to samo co `apps/*/public/favicon.svg` i `logo-mark.svg` |
| `*/logo-horizontal.svg` | Znak + wordmark na jasnym tle |
| `*/logo-horizontal-white.svg` | Znak + wordmark na granatowym tle |

Wordmark w SVG to tekst Inter: do druku i grafik zamień go na krzywe (np. w Figmie). Na stronach wordmark jest
zwykłym tekstem HTML (`site.wordmark` w `apps/*/src/site.ts`).

| Marka | Kolor marki | Tekst na białym | Na ciemnym | Tekst na kolorze marki |
|-------|-------------|-----------------|------------|------------------------|
| Rondopedia | `#FF6B2C` | `#C2410C` | `#FF8A57` | `#0B1220` |
| Throwinpedia | `#2B5BFF` | `#2B5BFF` | `#8FA8FF` | `#FFFFFF` |
| Defensopedia | `#7A3FF2` | `#5A22C7` | `#B99AFF` | `#FFFFFF` |
