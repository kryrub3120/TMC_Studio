# DS-15: audyt ścieżki startowej gościa — odnośniki do TMC z nagłówków i stopek (PL / EN / ES)

**Data:** 2026-12-20
**Zakres analizy:** wyłącznie kod `apps/rondo`, `apps/auty`, `apps/store`, `packages/site-kit` ze stanu `main`.
**Analizowany commit:** `c9e4902` (`main` = `agent/deepseek/issue-210` w dniu audytu).
**Metoda:** statyczna analiza źródeł i helperów URL; bez połączeń z produkcją, bez czytania sekretów.
**Zmiany w kodzie:** brak — ten raport jest jedynym artefaktem zadania.

## Kontrakt linków (stan aktualny w kodzie)

- **Wejście do TMC Studio** ma nieść język strony i domenę źródłową:
  `https://tmcstudio.app/?utm_source=<domena>&utm_medium=referral&utm_campaign=...&lang=<en|pl|es>`
  — wspólny helper: `packages/site-kit/src/routes.ts:46-54` (`tmcStudioUrl`),
  wariant sklepu: `apps/store/src/site.ts:5-16` (`studioUrl`, `utm_source=tacticsmadeclear.store`, `utm_campaign=store`).
- **Import ćwiczenia / planu** ma `lang` i `utm_source` (oraz `from` dla powrotu z ćwiczenia):
  `packages/site-kit/src/drill-detail.tsx:106-123`.
- **Domeny źródłowe:** `rondopedia.com` (`apps/rondo/src/site.ts:6-9`), `throwinpedia.com`
  (`apps/auty/src/site.ts:7-10`), `tacticsmadeclear.store` (`apps/store/src/site.ts:210-211`).
- **Linki w rodzinie TMC** (Rondopedia / Throwinpedia / sklep) powinny zachować język przez prefiks
  `/pl/` albo `/es/` (`packages/site-kit/src/route-map.ts:68-78`) i nie gubić `utm_source`.
- **Dokumenty prawne w sklepie** mają lokalne ścieżki: `packages/site-kit/src/components/SiteChrome.tsx:19-23`
  oraz `packages/site-kit/src/route-map.ts:19,38-44` (EN `legal/...`, PL `pl/prawne/...`, ES `es/legal/...`).

## Podsumowanie ustaleń

1. **Nagłówki nie mają odnośników do TMC Studio.** `SiteHeader` (`SiteNavigation.tsx:77-139`) renderuje tylko
   linki lokalne przekazane przez aplikacje, wordmark (`:28-55`) i przełącznik języka (`:57-75`). To samo
   dotyczy nagłówka `LoginPage` (`LoginPage.tsx:60-65`). Linki wewnętrzne zachowują język stron.
2. **Główne stopki stron treści są poprawne dla TMC Studio:** `SiteChrome` (`SiteChrome.tsx:72-82`, linia 77),
   `RondoHome` (`RondoHome.tsx:208-214`, linia 210), `ThrowinHome` (`ThrowinHome.tsx:180-186`, linia 182)
   i fallback `SiteHome` (`SiteHome.tsx:90-100`, linia 93) używają `tmcStudioUrl(site, language)`.
   Dają EN/PL/ES oraz poprawny `utm_source` równy domenie źródłowej.
3. **Błąd w stopce sklepu (`StoreFrame`):** grupa „Rodzina TMC” bierze adresy z `tools`
   (`StoreFrame.tsx:49-52`, linia 51; `apps/store/src/site.ts:18-22`). TMC Studio ma tam sztywne
   `https://tmcstudio.app` (linia 19) — **bez `lang` i bez `utm_source`** w każdym języku. Sklep ma gotowy
   `studioUrl(language)` (`site.ts:8-16`), ale stopka go nie używa. Rondopedia i Throwinpedia w tej grupie
   też mają sztywne adresy root (`site.ts:20-21`), więc PL/ES tracą język.
4. **Linki rodzinne w stopkach stron treści gubią język PL/ES i nie mają `utm_source`:**
   `SiteChrome.tsx:78-80` (`https://rondopedia.com/`, `https://throwinpedia.com/`, `STORE_URL`),
   `RondoHome.tsx:210` i `ThrowinHome.tsx:182` (link do siostrzanej biblioteki).
5. **Linki do dokumentów prawnych w stopkach zachowują język**, ale nie mają `utm_source`
   (`SiteChrome.tsx:89-92`, `RondoHome.tsx:212-214`, `ThrowinHome.tsx:184-186`, `StoreFrame.tsx:21-23,53`,
   `LoginPage.tsx:55-56,109-113`).
6. **Poza ścisłym nagłówkiem/stopką, ale na ścieżce gościa:** karty produktów i „O mnie” w sklepie używają
   `tool.url` (`StoreHome.tsx:98`, `StoreAbout.tsx:94`) — ten sam błąd braku `lang`/`utm_source`; nagłówek
   logowania linkuje konto sklepu jako `${STORE}/account` (`LoginPage.tsx:105`) bez prefiksu PL/ES;
   `AccountPage.tsx:121` ma sztywne `https://tmcstudio.app/app?settings=profile`.
7. **Import ćwiczeń i planów jest poprawny:** `drillStudioUrl` / `planStudioUrl`
   (`drill-detail.tsx:106-123`) wywoływane w `RondoCard.tsx:51`, `ThrowinCard.tsx:72`,
   `TrainingPlanPage.tsx:230` — przekazują `lang`, `utm_source=site.domain` i `from`.
8. **KitPreview** (`/_kit`, podgląd komponentów, nie główna strona gościa) ma w stopce sztywne linki
   (`KitPreview.tsx:184-200`, TMC Studio w linii 188) — bez `lang` i `utm_source`.

## Tabela kontrolna — nagłówki i stopki (zakres DS-15)

Legenda: `OK` = język i domena źródłowa zachowane; `OK*` = język zachowany, brak `utm_source`
(dokument prawny / link bez UTM); `BŁĄD` = język lub domena źródłowa zgubiona.

| # | Miejsce / komponent | Plik i linie | EN | PL | ES | Zachowany język? | Domena źródłowa (`utm_source` / `from`) | Ocena |
|---|---|---|---|---|---|---|---|---|
| 1 | Nagłówek wspólny (`SiteHeader`): wordmark, nawigacja, menu, logowanie | `packages/site-kit/src/components/SiteNavigation.tsx:28-55,57-75,77-139`; wywołania: `apps/rondo/src/RondoHome.tsx:84-86`, `apps/auty/src/ThrowinHome.tsx:66-68`, `apps/store/src/StoreFrame.tsx:30-32`, `packages/site-kit/src/components/SiteChrome.tsx:99-113` | OK (brak linku do TMC) | OK (brak linku do TMC) | OK (brak linku do TMC) | n/d — brak linku do TMC; linki lokalne przez `pathForRoute` / `pathForLanguage` | n/d — brak linku do TMC Studio | OK |
| 2 | Nagłówek `LoginPage` (logowanie w Rondopedii / Throwinpedii) | `packages/site-kit/src/components/LoginPage.tsx:60-65` | OK (brak linku do TMC) | OK | OK | Tak — wordmark i `next` lokalne | n/d | OK |
| 3 | Stopka `SiteChrome` — TMC Studio (strony inne niż home w rondo/auty + strony site-kit) | `packages/site-kit/src/components/SiteChrome.tsx:72-82` (linia 77); helper `packages/site-kit/src/routes.ts:46-54` | OK | OK | OK | Tak — `?lang=<language>` | Tak — `utm_source=site.domain` (`rondopedia.com` / `throwinpedia.com`) | **OK** |
| 4 | Stopka `RondoHome` — TMC Studio | `apps/rondo/src/RondoHome.tsx:208-214` (linia 210); helper `packages/site-kit/src/routes.ts:46-54` | OK | OK | OK | Tak | Tak — `utm_source=rondopedia.com` | **OK** |
| 5 | Stopka `ThrowinHome` — TMC Studio | `apps/auty/src/ThrowinHome.tsx:180-186` (linia 182); helper `packages/site-kit/src/routes.ts:46-54` | OK | OK | OK | Tak | Tak — `utm_source=throwinpedia.com` | **OK** |
| 6 | Stopka fallback `SiteHome` — TMC Studio | `packages/site-kit/src/components/SiteHome.tsx:90-100` (linia 93); helper `packages/site-kit/src/routes.ts:46-54` | OK | OK | OK | Tak | Tak — `utm_source=site.domain` | **OK** |
| 7 | Stopka sklepu `StoreFrame` — TMC Studio (grupa „Rodzina TMC”) | `apps/store/src/StoreFrame.tsx:49-52` (linia 51) + `apps/store/src/site.ts:18-22` (linia 19 `url: STUDIO_URL`); nieużyty helper `site.ts:8-16` | BŁĄD — brak `?lang=en` | BŁĄD — brak `?lang=pl` | BŁĄD — brak `?lang=es` | **Nie** — sztywne `https://tmcstudio.app` | **Nie** — brak `utm_source=tacticsmadeclear.store` | **BŁĄD** |
| 8 | Stopka `SiteChrome` — Rondopedia / Throwinpedia / sklep (rodzina) | `packages/site-kit/src/components/SiteChrome.tsx:78-80` | OK — root EN | BŁĄD — brak `/pl/` | BŁĄD — brak `/es/` | **Nie dla PL/ES** | **Nie** — brak `utm_source` | **BŁĄD (PL/ES, UTM)** |
| 9 | Stopka `RondoHome` — link do Throwinpedii (rodzina) | `apps/rondo/src/RondoHome.tsx:210` | OK — root EN | BŁĄD — brak `/pl/` | BŁĄD — brak `/es/` | **Nie dla PL/ES** | **Nie** — brak `utm_source` | **BŁĄD (PL/ES, UTM)** |
| 10 | Stopka `ThrowinHome` — link do Rondopedii (rodzina) | `apps/auty/src/ThrowinHome.tsx:182` | OK — root EN | BŁĄD — brak `/pl/` | BŁĄD — brak `/es/` | **Nie dla PL/ES** | **Nie** — brak `utm_source` | **BŁĄD (PL/ES, UTM)** |
| 11 | Stopka sklepu `StoreFrame` — Rondopedia / Throwinpedia w rodzinie | `apps/store/src/StoreFrame.tsx:51` + `apps/store/src/site.ts:20-21` | OK — root EN | BŁĄD — brak `/pl/` | BŁĄD — brak `/es/` | **Nie dla PL/ES** | **Nie** — brak `utm_source` | **BŁĄD (PL/ES, UTM)** |
| 12 | Stopka `SiteChrome` — dokumenty prawne w sklepie | `packages/site-kit/src/components/SiteChrome.tsx:19-23,89-92`; `packages/site-kit/src/route-map.ts:19,38-44,68-78` | OK — `legal/terms/` | OK — `pl/prawne/regulamin/` | OK — `es/legal/terms/` | Tak — ścieżki zgodne z mapą tras | Nie — brak `utm_source` | OK* |
| 13 | Stopki `RondoHome` / `ThrowinHome` — dokumenty prawne | `apps/rondo/src/RondoHome.tsx:212-214`; `apps/auty/src/ThrowinHome.tsx:184-186`; `packages/site-kit/src/route-map.ts:19,38-44` | OK | OK | OK | Tak — `pathForRoute(language, ...)` | Nie — brak `utm_source` | OK* |
| 14 | Stopka sklepu `StoreFrame` — dokumenty prawne | `apps/store/src/StoreFrame.tsx:21-23,53`; `packages/site-kit/src/route-map.ts:19,38-44` | OK | OK | OK | Tak — `pathForRoute(language, ...)` | Nie — brak `utm_source` | OK* |
| 15 | Stopka `LoginPage` — regulamin / prywatność sklepu | `packages/site-kit/src/components/LoginPage.tsx:55-56,109-113` | OK | OK | OK | Tak — `pathForRoute(language, ...)` | Nie — brak `utm_source` | OK* |
| 16 | `LoginPage` — link do konta sklepu w panelu rodziny (poza stopką) | `packages/site-kit/src/components/LoginPage.tsx:104-106` | OK — `/account` | BŁĄD — brak `/pl/account` | BŁĄD — brak `/es/account` | **Nie dla PL/ES** | **Nie** — brak `utm_source` | **BŁĄD (PL/ES)** |
| 17 | `NotFoundPage` — link do siostrzanej biblioteki (poza stopką, 404) | `packages/site-kit/src/components/NotFoundPage.tsx:26,63-66` | OK — root EN | BŁĄD — brak `/pl/` | BŁĄD — brak `/es/` | **Nie dla PL/ES** | **Nie** — brak `utm_source` | **BŁĄD (PL/ES)** |
| 18 | Stopka `KitPreview` (`/_kit`, podgląd komponentów) — TMC Studio i rodzina | `packages/site-kit/src/components/KitPreview.tsx:184-200` (linia 188); montaż: `apps/rondo/src/kit.tsx:10`, `apps/auty/src/kit.tsx:10` | BŁĄD — sztywne `https://tmcstudio.app/` | BŁĄD | BŁĄD | **Nie** — brak `lang` | **Nie** — brak `utm_source` | **BŁĄD (preview, poza główną ścieżką)** |
| 19 | `KitPreview` — dokumenty prawne (podgląd) | `packages/site-kit/src/components/KitPreview.tsx:50-55,197` | OK | OK | OK | Tak — `legalPaths[language]` | Nie — brak `utm_source` | OK* (preview) |

## Tabela uzupełniająca — banery, CTA i linki TMC poza nagłówkiem/stopką (ta sama ścieżka gościa)

| # | Element | Plik i linie | EN / PL / ES | Język | Domena źródłowa | Ocena |
|---|---|---|---|---|---|---|
| 20 | Hero `RondoHome` — przycisk „TMC Studio” | `apps/rondo/src/RondoHome.tsx:143`; `routes.ts:46-54` | OK / OK / OK | `lang=<language>` | `utm_source=rondopedia.com` | OK |
| 21 | Baner `StudioBanner` na home Rondopedii i Throwinpedii | `packages/site-kit/src/library.tsx:99-116` (linia 113); wywołania `apps/rondo/src/RondoHome.tsx:207`, `apps/auty/src/ThrowinHome.tsx:179` | OK / OK / OK | `lang=<language>` | `utm_source=site.domain` | OK |
| 22 | Baner `DrawnInStudio` w `SiteChrome` | `packages/site-kit/src/components/SiteNavigation.tsx:216-239` (linie 216, 234); wywołanie `packages/site-kit/src/components/SiteChrome.tsx:115-121` | OK / OK / OK | `lang=<language>` (domyślny `tmcStudioUrl`) | `utm_source=site.domain` | OK |
| 23 | Sklep — hero „Zacznij za darmo” | `apps/store/src/StoreHome.tsx:70`; helper `apps/store/src/site.ts:8-16` | OK / OK / OK | `lang=<language>` | `utm_source=tacticsmadeclear.store` | OK |
| 24 | Sklep — CTA planów na stronie Pass | `apps/store/src/StorePass.tsx:60`; helper `apps/store/src/site.ts:8-16` | OK / OK / OK | `lang=<language>` | `utm_source=tacticsmadeclear.store` | OK |
| 25 | Sklep — konto, przycisk „TMC Studio” (Free) | `apps/store/src/StoreAccount.tsx:92`; helper `apps/store/src/site.ts:8-16` | OK / OK / OK | `lang=<language>` | `utm_source=tacticsmadeclear.store` | OK |
| 26 | Sklep — karty produktów na home (TMC Studio, Rondopedia, Throwinpedia) | `apps/store/src/StoreHome.tsx:86-99` (linia 98); `apps/store/src/site.ts:18-22` | BŁĄD / BŁĄD / BŁĄD | brak `lang` (sztywne `tool.url`) | brak `utm_source` | **BŁĄD (poza stopką, ale na home)** |
| 27 | Sklep — kafle narzędzi na „O mnie” | `apps/store/src/StoreAbout.tsx:93-98` (linia 94); `apps/store/src/site.ts:18-22` | BŁĄD / BŁĄD / BŁĄD | brak `lang` | brak `utm_source` | **BŁĄD (poza stopką)** |
| 28 | Sklep — konto: linki Premium do Rondopedii / Throwinpedii | `apps/store/src/StoreAccount.tsx:61-62,92` | OK / OK / OK | `pathForRoute(language, { name: 'premium' })` | brak `utm_source` | OK* |
| 29 | Sklep — e-book, link „Zobacz darmowe ronda” | `apps/store/src/StoreEbook.tsx:112` | OK / OK / OK | `pathForRoute(language, { name: 'home' })` | brak `utm_source` | OK* |
| 30 | Baner cookies — polityka cookies w sklepie | `packages/site-kit/src/components/CookieConsentBanner.tsx:38-40` | OK / OK / OK | `pathForRoute(language, { name: 'legal', document: 'cookies' })` | brak `utm_source` | OK* |
| 31 | Sklep — dokument cookies, link do cookies TMC Studio | `apps/store/src/LegalDocuments.tsx:130,163` | OK / OK / OK | `/cookies`, `/pl/cookies`, `/es/cookies` | brak `utm_source` (dokument) | OK* |
| 32 | Konto (site-kit) — „Usuń konto w TMC Studio” | `packages/site-kit/src/components/AccountPage.tsx:121` | BŁĄD / BŁĄD / BŁĄD | brak `lang` (sztywne `/app?settings=profile`) | brak `utm_source` | **BŁĄD (poza stopką)** |
| 33 | Import ćwiczenia z karty ronda / autu | `apps/rondo/src/RondoCard.tsx:51`, `apps/auty/src/ThrowinCard.tsx:72`; helper `packages/site-kit/src/drill-detail.tsx:117-123` | OK / OK / OK | `lang=<language>` | `utm_source=site.domain`, `from=<ścieżka>` | OK |
| 34 | Import planu z konta | `packages/site-kit/src/components/TrainingPlanPage.tsx:230`; helper `packages/site-kit/src/drill-detail.tsx:107-111` | OK / OK / OK | `lang=<language>` | `utm_source=site.domain` | OK |

## Odniesienie do istniejących testów (bez zmian kodu)

- `packages/site-kit/src/routes.test.ts:30-38` sprawdza `tmcStudioUrl` tylko dla `pl` i `rondopedia.com`.
- `apps/store/src/studio-links-build.test.ts:9-24` sprawdza `lang` i obecność `utm_source` w zbudowanych
  stronach sklepu tylko dla home i Pass; **nie obejmuje stopki `StoreFrame` z grupy „Rodzina TMC” ani
  kart `tool.url`** (stąd błąd w wierszach 7, 11, 26, 27 nie jest wyłapywany).
- Brak testu, który dla wszystkich trzech witryn i trzech języków sprawdza linki z nagłówka/stopki.

## Rekomendacje (do wykonania w osobnym zadaniu / PR)

1. `apps/store/src/StoreFrame.tsx:51` — w grupie „Rodzina TMC” użyć `studioUrl(language)` dla TMC Studio
   i lokalizowanych adresów Rondopedii / Throwinpedii (język + `utm_source`).
2. `packages/site-kit/src/components/SiteChrome.tsx:78-80`, `apps/rondo/src/RondoHome.tsx:210`,
   `apps/auty/src/ThrowinHome.tsx:182` — lokalizować linki rodzinne (`pathForLanguage(language)` /
   odpowiednik sklepu) i przekazywać `utm_source`.
3. `apps/store/src/StoreHome.tsx:98`, `apps/store/src/StoreAbout.tsx:94` — zastąpić `tool.url` lokalizowanym
   helperem (dla TMC Studio `studioUrl(language)`, dla bibliotek z językiem i UTM).
4. `packages/site-kit/src/components/LoginPage.tsx:105` — użyć `pathForRoute(language, { name: 'account' })`
   dla konta sklepu; rozważyć `lang`/`utm_source` w `AccountPage.tsx:121`.
5. Zdecydować, czy dokumenty prawne mają dostawać `utm_source`; obecnie język jest poprawny, brak tylko UTM.
6. Dodać test regresyjny dla stopek/nagłówków wszystkich witryn w EN/PL/ES (oraz build sklepu dla stopki
   i kart produktów).

