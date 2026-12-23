# Stan projektu — dla koordynatora

_Stan na 2026-12-21 06:33 (UTC+0). `main` = 921548a (PR #262). Aktualizuj przy każdym kamieniu._

Bez sekretów: hasła, klucze i tokeny są tylko w GitHub Secrets, Netlify env i panelach usług.

## Przekazanie edytora 23.12.2026

Codex prowadzi prace nad [widokiem A i Focusem](https://github.com/kryrub3120/TMC_Studio/pull/336).
Punktem wyjścia jest `cf38364` (#334). W chwili przejęcia na GitHubie brakowało odrębnej implementacji z wątku Claude.
DeepSeek Flash przygotował boczne menu, tłumaczenia, przyciski i pierwszy test. Codex zintegrował zmiany.
W #336 są już formularze ćwiczenia i konspektu z PDF. Dane zostają w bieżącym projekcie.
Na podglądzie po powrocie z Focusa pozostaje wybrana drużyna. #335 jest już w main (b27bd1f).
Git nie zgłasza konfliktów. Przed scaleniem sprawdź CI i działanie na fizycznym iPadzie.

### Dalszy podział prac według [makiety A](https://claude.ai/artifact/Q3CSR9T8Ja6Pp1oCJJoTnU)

- **Codex** — układ inspektora zawodnika i menu konta, integracja oraz testy.
- **DeepSeek Flash** — edycja nazw i własne ustawienia w panelu Skład oraz pola grup i przydziałów sztabu w konspekcie, po zleceniu przez koordynatora.
- **Claude po wznowieniu** — sprawdzenie, czy w wątku projektowym zostały unikalne pliki spoza #336.

Decyzję o scaleniu podejmuje Krystian. Poniższe sekcje zachowują datę stanu podaną na początku pliku.

## 1. Produkty i gdzie działają

| Produkt | Kod | Domena | Witryna Netlify |
| --- | --- | --- | --- |
| TMC Studio (tablica taktyczna, główny produkt płatny) | `apps/web` | tmcstudio.app | tmc-studio |
| Rondopedia (baza rond) | `apps/rondo` | rondopedia.com | rondopedia (Base dir `apps/rondo`) |
| Throwinpedia (baza autów) | `apps/auty` | throwinpedia.com | throwinpedia (Base dir `apps/auty`) |
| Defensopedia (ćwiczenia obronne, na razie przykłady) | `apps/defenso` | defensopedia.com (działa od 21.12) | `defensopedia` |
| Tactics Made Clear (sklep, Pass, prawne, „o mnie”) | `apps/store` | tacticsmadeclear.store | tmc-store (Base dir `apps/store`) |

Wszystko z `main`, auto-deploy. Strony: EN pod `/`, PL `/pl/`, ES `/es/`, prerender + sitemap.

## 2. Usługi (jedno zaplecze)

- **Supabase** prod `pgacjczecyfnwsaadyvj` (plan Free; przejście na Pro przed startem — Krystian). Dev wstrzymany.
  Auth: e-mail (link) + Google; redirect URLs dla `https://{rondopedia.com,throwinpedia.com,tacticsmadeclear.store}/auth/callback`.
  Szablony maili Auth = `supabase/templates` (neutralne „Tactics Made Clear”, tematy wg `.Data.locale`).
  Strony używają tej samej `VITE_SUPABASE_URL` / anon key co tmcstudio.app.
- **Migracje na prod:** workflow „Deploy DB migrations” (środowisko GitHub `production`).
- **Import treści:** workflow „Content import” (var `SUPABASE_URL`, sekrety service role i build hooki Netlify w repo).
- **Stripe** (jedno konto): sprzedaż **LIVE włączona** (PR #85). 3 produkty treści × 2 ceny (mies./rok):
  Rondopedia Premium 19/190 zł, Throwinpedia Premium 19/190 zł, Tactics Made Clear Pass 49/490 zł (+ EUR/USD).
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
  Stripe, e-maile (powitanie, anulowanie…), e-book double opt-in, FAQ, og:image, JSON-LD, a11y/axe,
  Lighthouse ≥ 95, PL/EN/ES.
- Identyfikacja „Zryw + Razem” na Rondopedii, Throwinpedii i publicznych stronach Studio (Anton + napis SVG);
  sklep otrzymał identyfikację w #215. Edytor Studio zachowuje dotychczasowy styl.
- #212 i #213 udostępniają opis planu dla gościa oraz spójne menu. #214 pozwala zastąpić niezmieniony import gościa bez pytania. Po edycji pozostaje potwierdzenie.
- Ścieżka strona → TMC Studio („Otwórz w TMC Studio”, import ćwiczenia, limit gościa z „Zastąp”,
  logowanie linkiem e-mail, „Odblokuj w Premium”) — audyt UX UX-1…UX-9 zamknięty, poprawki z testu prod w #172.
- Codzienne smoke na prod: Content sites smoke, Premium guard, Lighthouse — zielone.
  [Production smoke](https://github.com/kryrub3120/TMC_Studio/actions/runs/50632732825) po #187 przeszedł łącznie z usuwaniem projektu. Test regresji w #202.
- Konto testowe (Free) `social@tacticsmadeclear.store` istnieje (hasło nie w repo).
- 8 przykładowych ćwiczeń (mocki R-901…904, A-901…904, „Przykład:”, noindex) na prod.

- [CX-3 na gałęzi PR #206](https://github.com/kryrub3120/TMC_Studio/actions/runs/50633670670/job/156237956116) przeszedł 3/3 bez powtórek. Konto Free zapisało i usunęło rondo, sprawdziło licznik planów Throwinpedii oraz zapis, eksport i usunięcie projektu w Studio. Po scaleniu testy bibliotek są w [regularnym przebiegu](https://github.com/kryrub3120/TMC_Studio/actions/runs/50636398929).

- Po #235 wszystkie trzy linki Studio na dostępnych kartach R-904 i A-903 prowadzą do właściwego importu. [Testy produkcji](https://github.com/kryrub3120/TMC_Studio/actions/runs/50694256405).

- 21.12 po #259 i #260 przeszły [cztery kontrole produkcji](https://github.com/kryrub3120/TMC_Studio/actions/runs/50741244108). #262 poprawił przełączanie trybu rysika po rysowaniu, zmianę orientacji, blokadę edycji i zamykanie narzędzi przy zmianie kroku. Przerwana kreska jest odrzucana. Przy testach na sprzęcie sprawdź zachowanie rysika i dłoni.
- 21.12 po #249 WebKit potwierdził edytowalne boisko dla R-904 i A-903. #258 rozdzielił skróty od zoomu, #257 dodał link do Pass. #253–256 wdrożyły menu dotykowe, gesty, filtr rysika, sprzęt i poprawkę zapisu historii. [Produkcja 4/4](https://github.com/kryrub3120/TMC_Studio/actions/runs/50730756105). Do weryfikacji na urządzeniu według [porannej checklisty](IPAD_MORNING.md).
- Kolejka zadań i stan bieżący są w #234 i #250. 20.12 23:41 Actions DeepSeek padł na chwilowym 404 npm przy instalacji Cline (zależność `@ai-sdk/openai`); 21.12 pakiet jest dostępny, workflow ponawia instalację 3 razy. Actions i `scripts/agents/dispatch.sh` działają oba.

## 4. Nie zrobione (blokuje start sprzedaży)

- **Treść:** w bazie prod 0 prawdziwych ćwiczeń. Krystian rysuje w TMC Studio i wkleja linki w arkuszach
  na Dysku → koordynator importuje i tłumaczy.
- Zakup LIVE + zwrot (Krystian), prawnik, księgowa, Supabase Pro.


Kolejka: `/TASKS.md`.

## 5. Agenci (stan 20.12)

- **Codex**: na Macu przez `scripts/agents/dispatch.sh` (abonament ChatGPT). Ostatnio CX-1 (#191), CX-2 (#192).
- **DeepSeek**: OpenRouter `deepseek/deepseek-v4.1-flash-1214`, GitHub Actions `deepseek-agent.yml` (klucz OpenRouter w sekretach, limit kredytu na kluczu).
  Proste i średnie, dokładnie opisane zadania (plik, linie, teksty, test); testy po nim przeglądać. W #203 odrzucono zmianę routera spoza zakresu. W #207 odrzucono kopię licznika i sprawdzono istniejący komponent. Przy zlecaniu testów podawaj ścieżkę, rzeczywistą sygnaturę i przykład wywołania. Sprawdzaj diff oraz wyniki testów niezależnie od statusu zadania.
- **Gemini**: wstrzymany od 10.12 (brak limitów).
- **Koordynacja**: 20.12 19:00–21:00 Claude, potem do 21.12 Codex, od 21.12 21:00 znów Claude. Kolejka w TASKS.md.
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
