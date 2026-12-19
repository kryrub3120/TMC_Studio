# A0 — zależności, granice stylów i decyzja o fontach (Zryw + Razem)

Stan na 18.12.2026, `origin/main` = `afdedb5`. Zadanie A0 z planu `docs/IDENTITY_ROLLOUT.md`
(PR #125, gałąź `codex/identity-rollout-plan`). Ten dokument niczego nie wdraża. Jest wejściem dla A1, A2 i A3.

## 1. Zamrożony wzorzec

| Element | Wartość |
| --- | --- |
| Rewizja | `ada913e33b9d9436c13a8126b72a9469d3860382` (PR #124, gałąź `codex/identity-final`), wariant `brand=6` |
| Baza szkiców #121–124 | `df33d31` (merge-base z `main`). `main` jest dalej o `afdedb5` (tylko bump `@netlify/functions`), bez konfliktów z zakresem |
| Źródło znaków | `scripts/design/brands/identity.mjs` → `symbol(i)` oraz `gest.mjs` → rodzina „Zryw” |
| Kolory marki | ink `#101D26`, papier `#FCFCF9`; Studio `#ACFA68` (+ `#62D5CB`), Rondopedia `#FF572C`, Throwinpedia `#235BEA` |
| Tekst akcentu na jasnym tle | Rondopedia `#AC3212` (6,35:1), Throwinpedia `#1748BF` (7,52:1) |
| Typografia wzorca | nagłówki Impact w wersalikach, podpis znaku Avenir Next Condensed Heavy Italic, interfejs Inter |

**Uwaga dla A2:** pliki `apps/*/public/{favicon,logo-mark}.svg` w #124 **nie są** znakami `brand=6`.
Pochodzą z pierwszego commita (`ab92ba9`, kolory `#35E8AD`, `#FF672D`, `#3262FF`). W `brand=6` znak jest
podmieniany w przeglądarce przez CSS (`content:url(data:...)`). Symbole eksportować z `symbol(i)`, nie z `public/`.

PR #121–124 zostają szkicami. Nie scalać, nie przenosić całych commitów, nie pushować do tych gałęzi.

## 2. Co w #124 jest zmianą zachowania, a nie wyglądu

Te zmiany są w commicie `ab92ba9` (pierwszym w #124). Do produkcji trafiają tylko jako osobne zadania z planu.

| Zmiana w #124 | Plik | Właściwe zadanie |
| --- | --- | --- |
| Wyróżnione rondo liczone z wyników filtra (`matches`), nie z całej biblioteki | `apps/rondo/src/RondoHome.tsx` | R2 |
| Przycisk „TMC Studio ↗” prowadzi do bezpośredniego importu (`drillStudioUrl`) | `RondoHome.tsx` | R2, zależy od G1 |
| Na telefonie wiek i cel ukryte (`hidden lg:contents`), wyróżnione rondo ukryte | `RondoHome.tsx` | R2 |
| Filtry autów schowane w `<details>`, linki do stref przeniesione pod wyniki | `apps/auty/src/ThrowinHome.tsx` | T2 |
| Mapa stref podświetla wybraną strefę zamiast przykładu | `apps/auty/src/ZoneMap.tsx` | T2 |
| Demonstracja na landingu: timer w stanie React, nowe klucze i18n `playDemo`, `pauseDemo`, `phase` | `apps/web/src/pages/LandingPage.tsx` | S2 |
| Wpis w `WORKFLOWS.md` opisuje nowe zachowanie | `docs/content-sites/WORKFLOWS.md` | razem z R2/T2 |

Zmiany kolorów murawy (`#2D8A3E` → `#126353`) dotyczą tylko ilustracji marketingowych (hero rond, mapa stref,
boisko na landingu). Wolno je przenieść w R1/T1/S1. Nie dotyczą `packages/board`, `packages/board-svg`,
diagramów ćwiczeń, eksportu ani edytora.

## 3. Zależności

### Pakiety i aplikacje

| Wspólny element | Kto go używa | Skutek dla wdrożenia |
| --- | --- | --- |
| `packages/site-kit/src/styles.css` | rondo, auty **i store** (`@import '@tmc/site-kit/styles.css'`) | Każda zmiana tu zmienia sklep. Styl tożsamości musi być osobnym plikiem z jawnym włączeniem (§4) |
| `packages/site-kit` komponenty (`SiteHeader`, `SiteFooter`, `DrillCard`, `Choice`…) | rondo, auty, store | Nowe warianty tylko przez jawny prop albo klasę ustawianą przez aplikację. Domyślny wygląd bez zmian |
| `packages/ui/src/theme/tokens.css` (`--color-accent` = `#2EE6A6`) | edytor Studio, strony publiczne Studio | **Nie zmieniać.** Kolory Studio `#ACFA68` tylko jako zmienne lokalne kontenera publicznego |
| `packages/ui/src/locales/{en,pl,es}.ts` | wszystkie | Nowe klucze tak, zawsze we wszystkich trzech |
| `apps/web/index.html` (jedna favicona, Inter z Google Fonts) | landing **i** `/board` | Jedna favicona dla całej domeny (§5.3) |
| `usePublicDarkTheme()` w `PublicPageShell.tsx` | landing i wszystkie strony publiczne Studio | Dziś zmienia globalnie `<html class="dark">` i usuwa klasy `body`. Sprzątanie nie przywraca klas `body`. A1 musi to objąć testem przejścia landing → `/board` → wstecz |
| `CookieConsentBanner` | strony publiczne i edytor | Poza zakresem stylu tożsamości |
| `apps/*/public/auth-marks/studio.svg` | logowanie rond, autów, sklepu | Stary znak Studio. W R1/T1 wymienić tylko w rondo/auty, sklep bez zmian |
| `apps/web/src-tauri/icons`, `og-image.*`, `brand/`, logo w e-mailach (`netlify/functions/_postmark.ts`), `site-kit/scripts/share-image.mjs` | desktop, social, e-mail, og:image | Poza zakresem R/T/S. Osobne zadanie po odbiorze A2 |

### Trasy Studio objęte S1

Z `apps/web/src/app/PublicRoutes.tsx`: `/`, `/pricing`, `/privacy`, `/terms`, `/cookies`, `/refunds`, `/legal`,
`/accessibility`, `/changelog`, `/report-bug` oraz strony wzrostu (`GrowthPage`), w PL/EN/ES.

Poza zakresem: `/board`, `/import/drill/:code`, `/import/plan/:id` (edytor, ładowany leniwie jako `App`),
`/invite`, `/auth/callback`, `/auth/reset-password`, 404. W Tauri `/` renderuje edytor, więc zmiana landingu
nie może zakładać, że `/` jest zawsze stroną marketingową.

### Kolizje z otwartymi PR

| PR | Pliki | Kolizja z identyfikacją |
| --- | --- | --- |
| #85 (ceny live, draft) | `netlify/functions`, cennik | Brak w plikach. Nie wydawać R1/T1/S1 tego samego dnia co przełączenie Stripe live |
| #118 Tailwind 4, #120 Konva 10 | zależności | Odłożone do C9. Identyfikacja zakłada Tailwind 3 |
| #115, #117, #119 | CI, typy, Sentry | Brak |
| #121–124 | szkice | Zastąpione przez R/T/S. Zamknąć bez scalenia po odbiorze |
| #125 | plan | Scalić przed A1, żeby agenci czytali plan z `main` |

### P0 launchu

Otwarte P0 z `docs/content-sites/TASKS.md`: C3-4 (rysunki), C6-1 (Stripe live), C7-4 (prawne), C8-1 (treść),
C8-3 (płatność live). Identyfikacja nie jest etapem C0–C8 i nie zamyka żadnego z nich. Wniosek:
A1, A2, A3 nie zmieniają produkcji i mogą iść teraz. Wydania R1/T1/S1 planować tak, żeby nie wypadały w oknie
przełączenia płatności live i pierwszego importu treści.

## 4. Izolacja stylów — decyzja techniczna

Wzorzec `identity.mjs` nadpisuje `html:root`, `html.dark`, `body`, `button`, `input`, `main h1`,
`header:first-of-type`, `#results article` i zmienia logo przez `content:url()`. Żadna z tych reguł nie trafia
do produkcji. Zasady dla A3, R1, T1 i S1:

1. **Biblioteki.** Nowy plik `packages/site-kit/src/identity.css`, eksportowany jako `@tmc/site-kit/identity.css`.
   `styles.css` go **nie** importuje. Importują go tylko `apps/rondo/src/index.css` i `apps/auty/src/index.css`.
   Wszystkie reguły pod `[data-identity="zryw"]`. Atrybut ustawia `index.html` aplikacji (lub `hydrateSite` przez
   jawną opcję w `SiteConfig`). Sklep nie ma atrybutu ani importu, więc zostaje bez zmian, co sprawdza test
   zrzutów sklepu.
2. **Tokeny jako zmienne w zakresie**, np. `[data-identity="zryw"] { --color-accent: #FF572C; ... }`.
   Bez zmian w `:root`, `.dark` i w domyślnych tokenach site-kit.
3. **Selektory tylko po klasach komponentów** (`.kit-hero`, `.kit-button-brand`, nowe `.kit-display`).
   Bez `#results article`, `main h1`, `header:first-of-type`, selektorów strukturalnych `> div:first-child`.
   Nagłówki marketingowe dostają klasę `kit-display` w JSX, nie selektor po tagu.
4. **Znak i nazwa** jako SVG w JSX/`public/`, nie `content:url()` ani `:after` w CSS. Nazwa marki jest tekstem
   dostępnym dla czytnika (`<span class="sr-only">`) albo `aria-label` linku.
5. **Wydruk i eksport.** Reguły ekranowe w `@media screen`. `@media print`, `/print`, PDF, og:image i diagramy
   `board-svg` bez zmian.
6. **Studio.** Klasa `tmc-public` na korzeniu `LandingPage` i `PublicPageShell`. Plik
   `apps/web/src/pages/public-identity.css` importowany tylko z tych dwóch modułów. Zmienne kolorów
   na `.tmc-public`. Zakaz zmian w `packages/ui/src/theme/tokens.css`, `apps/web/src/index.css`, `index.html`
   (poza faviconą, §5.3), `:root`, `.dark`, `body`, `button`, `h1`. Uwaga: CSS stron publicznych trafia do
   głównego pakietu CSS, więc jest też w `/board`. Dlatego wszystkie reguły pod `.tmc-public`, a czcionka
   pobiera się tylko wtedy, gdy na stronie jest element z tą rodziną (sam `@font-face` niczego nie ładuje).
7. **Test izolacji (A1/S1).** Bezpośrednie wejście na `/board` nie pobiera pliku fontu nagłówków i nie ma
   elementu `.tmc-public`. Po przejściu landing → `/board` klasy `html` i `body` są takie jak przy wejściu
   bezpośrednim. Zrzut edytora (narzędzia, canvas, motyw) równy `main`.

## 5. Fonty — decyzja właściciela

**Decyzja Krystiana 18.12.2026: wariant A** (Anton w nagłówkach, nazwa marki jako krzywe SVG z Barlow Condensed).

### 5.1 Dlaczego nie kroje z wzorca

- **Impact** i **Avenir Next Condensed** to kroje komercyjne Monotype. Wolno ich używać tylko, jeśli są
  zainstalowane w systemie odwiedzającego. Udostępnianie ich jako webfont wymaga płatnej licencji web.
- Avenir Next Condensed jest na macOS i iOS, nie ma go na Windows i Androidzie. Impact jest na Windows i macOS,
  nie ma go na Androidzie. Zapasowy Arial Narrow też nie jest na Androidzie. Trenerzy wchodzą głównie
  z telefonów, więc wzorzec z macOS na Androidzie pokaże zwykły bezszeryfowy krój zamiast zwartych wersalików.
- CSP rond, autów i sklepu ma `font-src 'self'`. Zewnętrzne fonty wymagałyby zmiany CSP i nowej usługi.

### 5.2 Wariant A (wybrany)

| Rola | Krój | Licencja i źródło | Rozmiar |
| --- | --- | --- | --- |
| Nagłówki marketingowe (zamiast Impact) | **Anton** 400 | SIL OFL 1.1, `@fontsource/anton` 5.3.1, hostowany u nas | latin 18,6 KB, latin-ext 31,3 KB (ładowany tylko przy znakach PL) |
| Nazwa marki przy znaku (zamiast Avenir Next Condensed Heavy Italic) | **Barlow Condensed** 900 italic, **zamieniony na krzywe w SVG** | SIL OFL 1.1, `@fontsource/barlow-condensed` 5.3.1 | 0 KB w czasie działania, bo napis jest częścią SVG |
| Opisy, formularze, przyciski | **Inter** bez zmian | już jest (`@fontsource-variable/inter` w site-kit, Google Fonts w Studio) | bez zmian |

Sprawdzone: oba kroje mają komplet polskich i hiszpańskich znaków (Ą Ć Ę Ł Ń Ó Ś Ź Ż, Ñ Á É Í Ó Ú Ü ¿ ¡).

Warunki dla A3:
- `font-display: swap` i `@font-face` z metrykami zapasowymi (`size-adjust`, `ascent-override`) dla `Impact,
  "Arial Narrow", sans-serif`, żeby zamiana nie dawała CLS > 0,1.
- Font nagłówków tylko w pliku tożsamości (§4), więc nie trafia do sklepu i nie ładuje się na `/board`.
- Nazwa marki w SVG ma `<title>` i jest opisana tekstem dostępnym. Przy braku fontu nic się nie zmienia,
  bo napis nie korzysta z fontu.
- A3 dołącza porównanie zrzutów Anton/Barlow z wzorcem `ada913e` przy 390 i 1440 px w PL/EN/ES.

### 5.3 Odrzucone warianty

- **B: kroje systemowe jak we wzorcu.** Zero kosztu, ale inny wygląd na Androidzie i Windows. Nie spełnia
  „trzymania stylu”.
- **C: licencja web Monotype na Impact i Avenir Next Condensed.** Koszt roczny lub od odsłon, nowa usługa, sprzeczne
  z zasadą najtańszego rozwiązania.

### 5.4 Favicona Studio

Akcent Studio `#ACFA68` na białym ma kontrast 1,26:1, więc sam znak znika na jasnym pasku kart.
Rekomendacja: favicona Studio jako znak na kwadracie `#101D26` (jak obecna, która ma tło `#0B1220`).
Jedna favicona dla całej domeny `tmcstudio.app`, wymieniana w `apps/web/public/favicon.svg` po odbiorze A2
przy 16 i 32 px. Bez podmiany favicony w czasie działania, bo landing i `/board` są jedną aplikacją
i przejście klientowe zostawiłoby nieaktualną ikonę.

## 6. Bezpieczeństwo wdrożenia — lista kontrolna przed każdym PR R/T/S

- `git diff --name-only origin/main...HEAD` nie zawiera: `packages/core`, `packages/board`, `packages/board-svg`,
  `packages/presets`, `packages/ui/src/theme`, `apps/web/src/{App.tsx,store,hooks,commands,shortcuts,services,components/Canvas,components/CanvasShell.tsx}`,
  `supabase/`, `netlify/functions/`, `netlify.toml`, `apps/*/netlify.toml`, `.github/workflows/`.
- Brak `?brand`, `scripts/design`, `design-latin*.woff2`, portów 4650–4653 i danych demonstracyjnych w buildzie.
- Wynik `pnpm check:bundle-secrets` oraz zielone joby z `docs/IDENTITY_ROLLOUT.md` §5.
- Zrzut sklepu (`apps/store`) przed i po bez różnic.
- Przed merge: ID ostatniego dobrego deployu Netlify dla każdej dotkniętej witryny w opisie PR.
