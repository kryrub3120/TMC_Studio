# Stan projektu — dla koordynatora

_Stan na 2026-12-23 01:00 (UTC+0). `main` = 9332bdc (PR #336), TMC Studio 0.22.0 (po scaleniu tej zmiany). Aktualizuj przy każdym kamieniu._

Bez sekretów: hasła, klucze i tokeny są tylko w GitHub Secrets, Netlify env i panelach usług.

## Koordynacja i edytor (23.12)

Od 23.12 koordynację prowadzi Claude (decyzja Krystiana). Zastępuje to opisany w #337 podział z Codexem.
Widok A i Focus na komputerze są na `main` (#336, wersja 0.22.0). Krystian testuje je sam i wrzuca uwagi
na czat projektu; agenci nie przechodzą za niego tej listy. Po tej rundzie do dopracowania: bezpośrednia
edycja zawodników, własne formacje, panel właściwości i obsługa osi animacji.

Decyzja Krystiana (23.12): PDF z paneli „Ćwiczenie” i „Konspekt” zostaje bez wymogu Pro, a konto Free ma
najwyżej 3 konspekty z paska, jak w bibliotece. Główną wartością Pro mają być animacje.

### Otwarte PR-y (23.12)

- #337 (koordynacja Codexa, draft): nieaktualny po tej zmianie, można zamknąć.
- Dependabot: #309, #311, #312 oraz #313 (Vite 8), #115 (`pnpm/action-setup` 6) i #117 (`@types/node` 26).
  Duże skoki wersji czekają na po starcie (C9).
- #121–124: szkice identyfikacji, nie scalać.

## 1. Produkty i gdzie działają

| Produkt | Kod | Domena | Witryna Netlify |
| --- | --- | --- | --- |
| TMC Studio (tablica taktyczna, główny produkt płatny) | `apps/web` | tmcstudio.app | tmc-studio |
| Rondopedia (baza rond) | `apps/rondo` | rondopedia.com | rondopedia (Base dir `apps/rondo`) |
| Throwinpedia (baza autów) | `apps/auty` | throwinpedia.com | throwinpedia (Base dir `apps/auty`) |
| Defensopedia (ćwiczenia obronne, na razie przykłady) | `apps/defenso` | defensopedia.com (działa od 21.12) | `defensopedia` (Base dir `apps/defenso`) |
| Tactics Made Clear (sklep, Pass, prawne, „o mnie”) | `apps/store` | tacticsmadeclear.store | tmc-store (Base dir `apps/store`) |

Panel redakcyjny TMC Admin (`apps/admin`, wewnętrzny): „Opublikuj” wysyła ćwiczenie prosto na bibliotekę (#315).
Wszystko z `main`, auto-deploy. Strony: EN pod `/`, PL `/pl/`, ES `/es/`, prerender + sitemap.

## 2. Usługi (jedno zaplecze)

- **Supabase** prod `pgacjczecyfnwsaadyvj` (plan Free; przejście na Pro przed startem — Krystian). Dev wstrzymany.
  Auth: e-mail (link) + Google; redirect URLs dla `https://{rondopedia.com,throwinpedia.com,tacticsmadeclear.store}/auth/callback`.
  Szablony maili Auth = `supabase/templates` (neutralne „Tactics Made Clear”, tematy wg `.Data.locale`).
  Strony używają tej samej `VITE_SUPABASE_URL` / anon key co tmcstudio.app.
- **Migracje na prod:** workflow „Deploy DB migrations” (środowisko GitHub `production`).
- **Import treści:** workflow „Content import” (var `SUPABASE_URL`, sekrety service role i build hooki Netlify w repo).
  W przebiegach z 22.12 `NETLIFY_BUILD_HOOK_DEFENSO` był pusty, więc import nie przebudował sam Defensopedii.
- **Publikowanie z Admina:** potrzebuje trzech build hooków w env Netlify TMC Studio (`apps/admin/README.md`);
  ich ustawienie nie jest potwierdzone.
- **Stripe** (jedno konto): sprzedaż **LIVE włączona** (PR #85). 3 produkty treści × 2 ceny (mies./rok):
  Rondopedia Premium 19/190 zł, Throwinpedia Premium 19/190 zł, Tactics Made Clear Pass 49/490 zł (+ EUR/USD).
  Pass obejmuje też Defensopedię; osobne Premium Defensopedii (19/190 zł) ma na stronie „Wkrótce”.
  ID cen w `netlify/functions/_contentStripeConfig.ts` (test i live). Stripe Tax PL aktywny, ceny brutto.
  Portal klienta: anulowanie z końcem okresu. Webhook: `tmcstudio.app/.netlify/functions/stripe-webhook`.
  Pierwszy zakup = 7 dni próby.
- **Poczta:** domena `tacticsmadeclear.store` w cyber_Folks (MX s23.cyber-folks.pl, DirectAdmin).
  `support@` = prawdziwa skrzynka (bez przekierowania); aliasy → Gmail Krystiana: `social@`, `privacy@`,
  `rondopedia@`, `throwinpedia@`. `legal@` **nie istnieje**. Maile automatyczne: Postmark z tej domeny.
- **DNS:** Netlify (wszystkie 4 domeny). Rekordy TXT `google-site-verification` — nie usuwać.
- **Search Console:** 4 domeny zweryfikowane, sitemapy przesłane 19.12.
- **Analityka:** strony i sklep → Umami Cloud (plan Hobby, 1 witryna dla 3 domen, rozróżnienie po hostname,
  tylko po zgodzie z banera; PR #186). tmcstudio.app ma kod Plausible bez konta — decyzja otwarta.
- **Sentry:** błędy + uptime tmcstudio.app; zdarzenia zapisu `module:save`.
- **Social:** rezerwacja nazw (publikujemy tylko z tacticsmadeclear). IG rondopedia/throwinpedia założone,
  X @TMCstudio istnieje, YT @TacticsMadeClear zajęty przez obcy kanał. Konta zakłada Krystian w aplikacjach.

## 3. Gotowe

- Strony treści 1.0 (tag v1.0.0): biblioteki z filtrami, karty ćwiczeń, konto, plany treningu, druk A4,
  Stripe, e-maile, e-book double opt-in, FAQ, og:image, JSON-LD, a11y/axe, Lighthouse ≥ 95, PL/EN/ES.
- Od 21.12 trzecia biblioteka, Defensopedia (10 działów, kolekcje, zapis na e-book), także w Pass i TMC Admin.
- TMC Studio 0.22.0: widok A na komputerze, Focus na iPadzie i komputerze, szybka animacja, pokaz 2,5D i wideo. Zapis animacji
  według planu: gość ogląda, Free zapisuje 2D (MP4, GIF), Pro także 2,5D (#326). Nowa strona główna (#310).
- Identyfikacja „Zryw + Razem” na stronach i w sklepie. Edytor od 0.22.0 ma na komputerze układ widoku A.
- Ścieżka strona → TMC Studio („Otwórz w TMC Studio”, import, limit gościa, logowanie linkiem, Premium).
- Konto testowe (Free) `social@tacticsmadeclear.store` istnieje (hasło nie w repo).
- Ostatni [Production smoke](https://github.com/kryrub3120/TMC_Studio/actions/runs/51064796841): 22.12 13:05,
  na 2e0cc5a, zielone 4/4 (smoke, strony treści, Premium guard, Lighthouse). Późniejsze scalenia (#322–#336)
  przeszły CI na `main`, ale nie mają jeszcze przebiegu kontroli produkcji.
- iPad: kolejka w #250 i #234. Testy na fizycznym urządzeniu według [checklisty](IPAD_MORNING.md) nadal czekają.

## 4. Nie zrobione (blokuje start sprzedaży)

- **Treść (Krystian rysuje, koordynator importuje):** w bazie prod 0 prawdziwych ćwiczeń. Jest 18 przykładów:
  4 ronda, 4 auty, 10 obronnych (sprawdzone 23.12).
- Zakup LIVE + zwrot, prawnik, księgowa, Supabase Pro (plan nadal Free). Wszystko Krystian.
- C8-4 (wydanie stron): brak tagów i plików CHANGELOG per witryna opisanych w `docs/VERSIONING.md`;
  `docs/INDEX.md` uzupełniony tylko częściowo względem raportu DS-14 (gałąź `agent/deepseek/issue-211`).

Kolejka: `/TASKS.md`.

## 5. Agenci (stan 23.12)

- **Codex**: na Macu przez `scripts/agents/dispatch.sh` (abonament ChatGPT). Ostatnio CX-1 (#191), CX-2 (#192).
- **DeepSeek**: OpenRouter `deepseek/deepseek-v4.1-flash-1214`, GitHub Actions `deepseek-agent.yml` (klucz OpenRouter w sekretach, limit kredytu na kluczu).
  Proste i średnie, dokładnie opisane zadania (plik, linie, teksty, test); testy po nim przeglądać. W #203 odrzucono zmianę routera spoza zakresu. W #207 odrzucono kopię licznika i sprawdzono istniejący komponent. Przy zlecaniu testów podawaj ścieżkę, rzeczywistą sygnaturę i przykład wywołania. Sprawdzaj diff oraz wyniki testów niezależnie od statusu zadania.
- **Gemini**: wstrzymany od 10.12 (brak limitów).
- **Koordynacja**: od 21.12 21:00 Claude; od 23.12 całość, z edytorem, prowadzi Claude. Kolejka w TASKS.md.
- Krystian 20.12: DeepSeek Flash 1214 jest dobry — zlecać mu jak najwięcej dobrze opisanych zadań (issue + `agent:deepseek`).

## 6. Decyzje, które warto znać (pełny Dziennik decyzji: Google Doc „00 Integracja” na Dysku)

- 10.12 Wspólne zaplecze TMC (Supabase, Netlify, Stripe), osobne marki i SEO dla Rondo i Auty.
- 10.12 D1–D8: sklep w monorepo; ceny 19/190 zł, Pass 49/490 zł; darmowe konto 3 plany na bibliotekę;
  Premium = dostęp albo brak; start PL+EN+ES; plan treningu eksport do TMC jako sesja; 30 rond + 20 autów;
  zdjęcie „fot. Śląsk Wrocław”.
- 11.12 Migracje na prod tylko workflow GitHub po merge / dispatch.
- 18.12 Identyfikacja Zryw + Razem; fonty Anton + Barlow Condensed (krzywe), bez Impact/Avenir.
- 18.12 Sterowanie agentami: Mac + `dispatch.sh` (Codex, Cline), zapas GitHub Actions (DeepSeek).
- 19.12 DMG macOS odroczone na po starcie. Social: tylko rezerwacja nazw, maile-aliasy w tacticsmadeclear.store.
- 19.12 Kolory drużyn: strony zostają w kolorach marki, podgląd w TMC = kolory tablicy (CX-2).
- 20.12 Analityka stron: Umami Cloud zamiast płatnego Plausible.
- 20.12 Koordynację może przejąć inny model — ten katalog (`docs/agents/`) jest źródłem instrukcji.
- 20.12 AV-1: sprzedaż Premium Rondopedii i Throwinpedii zostaje otwarta mimo braku treści (decyzja Krystiana, bez flagi „Wkrótce”).
- 21.12 Trzecia biblioteka Defensopedia; TMC Pass obejmuje ją w tej samej cenie.
