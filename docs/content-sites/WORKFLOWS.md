# Przepływy użytkownika i konfiguracja produkcji

Jak działa całość od strony użytkownika i od strony systemu: Rondopedia, Throwinpedia, Defensopedia,
sklep Tactics Made Clear i TMC Studio. Ten plik opisuje **stan na `main`**. Kto zmienia
zachowanie opisane niżej, poprawia ten plik w tym samym PR.

Szczegóły, do których prowadzą sekcje:
[IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) (plan i model danych),
[TASKS.md](TASKS.md) (zadania C0–C8),
[README-auth.md](README-auth.md) (lokalny test logowania),
[emails/README.md](emails/README.md) (szablony e-maili),
[../EMAIL_DELIVERY_AND_TEMPLATES.md](../EMAIL_DELIVERY_AND_TEMPLATES.md) (Postmark, Supabase Auth),
[../ENTITLEMENTS.md](../ENTITLEMENTS.md) (plany TMC Studio),
[../BILLING_SYNC_RUNBOOK.md](../BILLING_SYNC_RUNBOOK.md) (naprawa rozjazdów Stripe → baza).

## 1. Mapa systemu

| Część | Adres | Kod | Hosting (Netlify) |
| --- | --- | --- | --- |
| Rondopedia | rondopedia.com | `apps/rondo` + `packages/site-kit` | projekt `rondopedia`, base dir `apps/rondo` |
| Throwinpedia | throwinpedia.com | `apps/auty` + `packages/site-kit` | projekt `throwinpedia`, base dir `apps/auty` |
| Sklep, O mnie, Pass, prawne | tacticsmadeclear.store | `apps/store` + `packages/site-kit` | projekt `tmc-store`, base dir `apps/store` |
| TMC Studio (edytor) | tmcstudio.app | `apps/web` | projekt `tmc-studio` |
| Funkcje serwerowe (płatności, konto, e-maile) | tmcstudio.app/.netlify/functions/* | `netlify/functions` | wdrażane z `tmc-studio` |
| Baza, logowanie | Supabase `pgacjczecyfnwsaadyvj` | `supabase/migrations` | — |
| Płatności | Stripe (konto TMC) | `netlify/functions/create-checkout.ts`, `stripe-webhook.ts` | — |
| E-maile | Postmark, nadawca `support@tacticsmadeclear.store` | `netlify/functions/_postmark.ts`, `supabase/templates` | — |

Wszystkie strony są prerenderowane (statyczny HTML) i ożywiane w przeglądarce. Języki:
angielski pod `/`, polski pod `/pl/`, hiszpański pod `/es/`. Strony treści pobierają
bibliotekę z Supabase przy buildzie, więc zła `VITE_SUPABASE_URL` = nieudany deploy.

Linki w stopkach między bibliotekami i sklepem oraz karty produktów na stronie głównej sklepu
i stronie „O mnie” zachowują język. Link do konta sklepu przy logowaniu używa lokalnej ścieżki
konta. Wejścia ze sklepu do Studio przekazują `lang` i `utm_source=tacticsmadeclear.store`.

### Podgląd udostępnionego linku

Podczas buildu każdej z trzech witryn skrypt `packages/site-kit/scripts/share-image.mjs`
generuje `dist/og.png` (1200×630) ze znaku SVG w `brand/`, nazwy marki z `site.wordmark`
i lokalnej czcionki Inter 800. Nie trzeba dodawać PNG do repozytorium.

Prerender wpisuje do HTML bezwzględny adres HTTPS w `og:image` oraz
`twitter:card=summary_large_image`. Miniatura ćwiczenia lub okładka kolekcji albo artykułu
ma pierwszeństwo. Gdy strona nie ma własnej grafiki, używa `/og.png` ze swojej domeny
i podaje `og:image:width` oraz `og:image:height`. Wszystkie trzy języki używają tej samej
grafiki marki.

### Dane strukturalne dla wyszukiwarek (C8-3)

Podczas buildu `packages/site-kit/scripts/prerender.mjs` wstawia JSON-LD do `<head>`
statycznego HTML w każdej opublikowanej wersji językowej.

- Strony główne Rondopedii, Throwinpedii i sklepu łączą wydawcę Tactics Made Clear
  (`Organization`) z serwisem (`WebSite`) pod głównym adresem danej domeny.
- Karta ćwiczenia (`LearningResource`) zawiera nazwę i zajawkę z publicznego tłumaczenia,
  język i adres kanoniczny. Pole `isAccessibleForFree` ma wartość `true` tylko dla
  `access = free`. Dla Premium ma wartość `false`. Pełna treść i zasoby Premium
  pozostają poza HTML, także w danych strukturalnych.
- Artykuł bloga (`Article`) zawiera tytuł, opis, język, adres kanoniczny, autora,
  wydawcę, datę publikacji i adres okładki, jeśli wpis ma plik graficzny.

Po wdrożeniu w inspekcji adresu URL w Search Console można sprawdzić HTML strony
na żywo. Wyszukaj `application/ld+json` i porównaj dane z treścią strony i polem Dostęp.

### Nawigacja klawiaturą

Jeżeli baner cookies jest widoczny, Tab najpierw przechodzi przez jego odnośnik i przyciski.
Po ponownym otwarciu z poziomu stopki i dokonaniu wyboru fokus wraca do ustawień cookies.

Enter lub spacja otwiera menu w nagłówku, a Tab przechodzi do kolejnych odnośników.
Escape zamyka menu lub arkusz filtrów i przywraca fokus na przycisku otwierającym.
W arkuszu Escape odrzuca niezastosowane zmiany. Po wyjściu tabulatorem z menu
do kolejnej kontrolki menu zamyka się automatycznie.

## 2. Konto i logowanie

**Jedno konto Tactics Made Clear** działa w TMC Studio, Rondopedii, Throwinpedii i sklepie
(ten sam projekt Supabase). Sesja jest zapamiętywana osobno na każdej domenie, więc na
nowej domenie trzeba zalogować się jeszcze raz, ale to wciąż to samo konto i te same zakupy.

1. Użytkownik klika „Zaloguj” i wybiera Google albo link w e-mailu (bez hasła).
2. Supabase wysyła e-mail „Tactics Made Clear” (szablony w `supabase/templates`,
   temat zależny od `.Data.locale`: PL/EN/ES). Link działa raz przez 1 godzinę.
3. Powrót zawsze na `https://<domena>/auth/callback` (bez prefiksu języka), dalej na stronę,
   z której użytkownik przyszedł (PKCE, cel zapamiętany lokalnie).

Konfiguracja produkcji (Supabase → Authentication):

- **URL Configuration → Redirect URLs**: dokładne adresy, bez wildcardów:
  `https://tmcstudio.app/auth/callback`, `https://tmcstudio.app/auth/reset-password`,
  `https://rondopedia.com/auth/callback`, `https://throwinpedia.com/auth/callback`,
  `https://tacticsmadeclear.store/auth/callback`.
- **Emails → Templates**: „Confirm sign up” i „Magic link” = pliki z `supabase/templates`
  (stan z 2026-12-11). Pozostałe szablony (reset hasła, zaproszenie, zmiana e-maila) nadal z marką TMC Studio.
- **Emails → SMTP**: Postmark `smtp.postmarkapp.com:587`, nadawca „Tactics Made Clear”
  `<support@tacticsmadeclear.store>`.
- Netlify `rondopedia`, `throwinpedia`, `tmc-store`: `VITE_SUPABASE_URL=https://pgacjczecyfnwsaadyvj.supabase.co`,
  `VITE_SUPABASE_ANON_KEY` = klucz anon projektu (publiczny).

## 3. Biblioteka, darmowe i Premium

Na telefonie ikona lupy w nagłówku podstrony biblioteki prowadzi do wyszukiwarki na stronie głównej danej witryny.

- Darmowe ćwiczenia są w całości dostępne **bez logowania** (opis, progresje, błędy, diagram).
- Darmowe konto daje: zapisane ćwiczenia (`saved_drills`), plany treningu (`training_plans`,
  limit 3 plany na bibliotekę, wyzwalacz `enforce_free_plan_limit`), druk kart A4.
- Premium (osobne kolekcje i ćwiczenia, nigdy wycięte fragmenty darmowych) widzi tylko
  użytkownik z dostępem: RLS sprawdza `has_library_access()` na tabeli `entitlements`
  (statusy `trialing`, `active`, `past_due`). Treść Premium nigdy nie trafia do statycznego HTML
  ani do publicznego repozytorium.
- Test zalogowanego konta Free (CX-3) w „Production smoke test” korzysta z sekretów
  `SMOKE_TEST_EMAIL` i `SMOKE_TEST_PASSWORD` oraz publicznego klucza anon. Studio sprawdza
  zapis, odświeżenie i eksport PNG, a po teście usuwa projekt Smoke. Rondopedia dodaje R-901
  (po wycofaniu próbek pierwsze darmowe rondo) do zapisanych, sprawdza konto i usuwa wpis.
  Test nie usuwa zastanego wpisu. Throwinpedia otwiera nowy plan bez zapisu i sprawdza licznik Free.
  Każda biblioteka używa własnej sesji tego samego konta. Testy pomijają się lokalnie bez danych
  logowania. W Actions brak sekretów zatrzymuje zadanie. Aby nie publikować sesji, test konta
  nie wysyła raportu HTML ani śladów Playwright.
- Straż na produkcji (C8-2): job **Premium content guard** w workflow `Production smoke test`
  (po każdym wdrożeniu produkcji, codziennie 06:00 UTC i ręcznie) uruchamia
  `scripts/check-premium-leak.mjs`. Jako anon pyta Supabase REST, czy dla ćwiczeń Premium widać
  `drill_contents` lub `drill_assets`, i pobiera z `sitemap.xml` każdą stronę Premium na
  rondopedia.com i throwinpedia.com, szukając znaczników pełnej treści (`board_document`,
  `coaching_points`, `"steps":` …). Każde znalezisko = czerwony job. Lokalnie:
  `SUPABASE_URL=… SUPABASE_ANON_KEY=… node scripts/check-premium-leak.mjs`.

### Strony główne: filtry i demo

- **Rondopedia (R2, PR #139).** Bez filtrów wyróżnione jest „Rondo tygodnia”, czyli darmowe
  rondo o najwyższej wadze. Przy filtrach wyróżnia się najlepsze darmowe rondo spośród wyników
  („Najlepsze darmowe dopasowanie”). Gdy wśród wyników nie ma darmowego ronda, nic nie jest
  wyróżnione. Na telefonie (< 640 px) liczba zawodników jest zawsze widoczna, a wiek i cel są
  pod przyciskiem „Wiek i cel” z licznikiem aktywnych filtrów. Sekcja otwiera się sama, gdy
  filtr wieku lub celu jest aktywny. Przy aktywnych filtrach obok sortowania jest „Wyczyść
  filtry”. Filtry są w URL i działa Wstecz. Teksty są w `apps/rondo/src/site.ts`.
- **Throwinpedia (T2, PR #141).** Mapa stref tylko filtruje listę (`?zone=` w URL,
  `aria-pressed`, działa Wstecz). Przy wybranej strefie pojawia się „Wszystkie strefy”.
  Linki do stron stref są osobną nawigacją pod mapą („Strony stref: …”).
- **TMC Studio, tmcstudio.app (S2, PR #142).** Demo 4-3-3 w hero nie odtwarza się samo. Widz
  przełącza fazy przyciskami Krok 1/2/3 albo włącza Odtwórz/Pauza (faza co 2,6 s). Timer jest
  czyszczony przy pauzie, wyjściu ze strony i ukryciu karty. Przy `prefers-reduced-motion`
  fazy zmieniają się bez przejść. Demo nie ładuje edytora i nie zapisuje projektu
  w localStorage. Teksty `landing.hero.demo*` są w `packages/ui/src/locales`.

Te zachowania sprawdzają testy `e2e/site-auth/journeys.spec.ts` (R2, T2)
i `e2e/landing-demo.spec.ts` (S2).

## 4. Plan treningu, druk i „Otwórz w TMC Studio”

- Na stronie konta i pod bezpośrednim linkiem do planu gość widzi „Plan treningu” (Rondopedia)
  lub „Plan na mecz” (Throwinpedia), informacje o zapisie, druku A4 i eksporcie do TMC Studio.
  „Załóż darmowe konto” i „Zaloguj” prowadzą do wspólnego formularza z parametrem `next`.
- Throwinpedia → konto → plany → `/account/match-plans/new` lub `/account/match-plans/:id` (także /pl i /es).
  Wybierz po jednym schemacie na strefę, wpisz sygnały i zapisz plan przed drukiem ściągi A4.
  Powtórzony sygnał wywołuje ostrzeżenie. Ćwiczenia na tydzień pochodzą z `drill_contents.practice` przez RLS.
  RPC `save_match_plan` zapisuje cały plan meczu i sprawdza wersję. Limit Free wynosi trzy plany na bibliotekę.
- Rondopedia → darmowa kolekcja z ćwiczeniami → „Zrób z tego plan treningu” otwiera nowy plan.
  Parametr `?drills=id1,id2` przekazuje ćwiczenia w kolejności kolekcji (do 30 unikalnych ID).
  Po zalogowaniu gość wraca do tego samego adresu przez `next`.
- Plan treningu: `/<lang>/account/plans/:id`. Druk: `/<lang>/print/:code` (karta ćwiczenia),
  `/<lang>/print/plan/:id` (plan), układ A4 z CSS `@media print`.
- „Edytuj w TMC Studio” przy wyróżnionym rondzie otwiera dokładnie to ćwiczenie, również po zmianie filtrów.
  Na dostępnej karcie ronda lub autu przycisk przy diagramie, dolny baner i link Studio w stopce prowadzą
  do tego samego importu. Parametr `from` wskazuje kartę ćwiczenia. Zablokowana karta Premium nie przekazuje kodu do importu.
- Na tablicy od 1024 px po zamknięciu samouczka lewe menu otwiera bibliotekę Studio.
  „Ćwiczenie” i „Konspekt” otwierają formularze obok boiska. Dane należą do bieżącego projektu.
  Jego typ pozostaje bez zmian. „Dodaj do konspektu” kopiuje aktualny diagram do planu,
  a zmiana nazwy lub czasu pozycji w planie dotyczy tylko tej pozycji.
  „Biblioteka” w formularzu pokazuje osobne projekty odpowiedniego typu.
  Każdy z obu formularzy umożliwia pobranie PDF. Ćwiczenie pokazuje aktualny diagram,
  a konspekt zawiera kopie diagramów z momentu dodania do planu.
  Zapisane ćwiczenie i konspekt z biblioteki otwierają się od 1024 px na tablicy z tym paskiem; formularz to „Szczegóły”.
  Na laptopie przełącznik 2D i 2,5D jest u góry również w Focusie i podczas pokazu.
  „Z góry” zmienia perspektywę pokazu, a „2D” i Escape wracają do edycji tego samego kroku.
  Skróty tablicy są wyłączone w pokazie. Przy otwartym lewym panelu przycisk właściwości
  po prawej zastępuje panel, żeby boisko pozostało czytelne.
  W Focusie trener wraca do menu przyciskiem w prawym górnym rogu lub klawiszem F.
  Przeglądarka zapamiętuje tryb w ustawieniach interfejsu. Tryb nie jest częścią diagramu.
- **Ćwiczenie → TMC Studio**: przycisk prowadzi na `https://tmcstudio.app/import/drill/<KOD>?lang=..&utm_source=<domena>`.
  TMC Studio czyta ćwiczenie z Supabase (`apps/web/src/lib/contentImport.ts`) i tworzy
  **projekt ćwiczenia** z opisem, czasem, organizacją, wskazówkami, progresjami i diagramem.
  Po udanym imporcie z diagramem otwiera od razu edytowalną tablicę. „Zakończ edycję grafiki”
  wraca do opisu. Bez poprawnego diagramu Studio otwiera opis ćwiczenia.
  Import zapisuje kod ćwiczenia w `exerciseDetails.sourceDrillCode`. Edytor pomija „Szybki start”
  i samouczek tablicy także po odświeżeniu strony lub ponownym otwarciu projektu z listy.
  Trener nadal może uruchomić je ręcznie.
  Edytor dopasowuje podgląd do elementów diagramu i pokazuje
  orientację zawodników zgodnie z dokumentem. „Rysuj na tablicy” otwiera diagram ćwiczenia.
  Darmowe ćwiczenie otwiera się także gościowi (zapis lokalny). Na karcie zablokowanego ćwiczenia
  „Odblokuj w Premium” prowadzi do strony Premium danej biblioteki w wybranym języku.
  Bezpośredni link do importu bez dostępu otwiera okno logowania z nazwą biblioteki,
  prośbą o użycie konta z dostępem i linkiem do Premium. Gość może wznowić import po zalogowaniu.
- **Plan treningu → TMC Studio**: `https://tmcstudio.app/import/plan/<uuid>` tworzy **sesję**
  z blokami planu (czas, notatki, podglądy diagramów). Plan jest prywatny, więc gość
  dostaje prośbę o zalogowanie. Po zalogowaniu import rusza sam.
- **Limit projektów**. Żądanie importu ćwiczenia lub planu czeka do godziny w `localStorage`.
  Studio wznawia import po zalogowaniu, zwolnieniu miejsca dla danego typu projektu lub zmianie planu na wyższy.
  Kolejne darmowe ćwiczenie automatycznie zastępuje poprzedni import gościa, jeśli od importu
  nie było edycji. Lokalna kopia zachowuje wtedy znacznik `guestImportSeq`. Po edycji, przy braku
  znacznika lub dla innego projektu Studio pokazuje limit i wymaga potwierdzenia zastąpienia tablicy.
- Netlify `tmc-studio`: `/import/*` → `/spa.html`; `robots.txt` blokuje `/import/`.
- Testy: `apps/web/src/lib/contentImport.test.ts`, E2E `e2e/content-import.spec.ts` i `e2e/guest-import.spec.ts`.

## 5. Płatności (Stripe)

**Produkty treści**: Rondopedia Premium, Throwinpedia Premium (19 zł/mies., 190 zł/rok),
Defensopedia Premium (19 zł/mies., 190 zł/rok w Sandbox, sprzedaż osobna wyłączona do aktywacji Live),
Tactics Made Clear Pass (trzy biblioteki + TMC Studio Pro, 49 zł/mies., 490 zł/rok),
7 dni próby. Każda cena ma PLN oraz EUR i USD. ID cen są w
`netlify/functions/_contentStripeConfig.ts`: `CONTENT_PRICE_DETAILS_TEST` (Sandbox) i
`CONTENT_PRICE_DETAILS_LIVE`; zestaw wybiera klucz `STRIPE_SECRET_KEY` (`sk_test_` → test).
Zestaw LIVE jest wypełniony od 2026-12-16 (ceny z §5 niżej).

1. „Wybierz” w cenniku uruchamia zakup wybranej biblioteki lub Passa w cyklu miesięcznym albo
   rocznym. Na karcie Premium przycisk dotyczy widocznej oferty miesięcznej danej biblioteki.
   Gość trafia na logowanie z powrotem do cennika w swoim języku.
   W sklepie na stronie Pass gość wraca po logowaniu do karty wybranej oferty z zachowanym
   cyklem rozliczeniowym. Dopiero ponowne kliknięcie „Wybierz” otwiera płatność.
   Oferta darmowa prowadzi do Studio. Próba przysługuje raz na konto dla danego produktu.
   Zalogowana przeglądarka woła `create-checkout` na tmcstudio.app z JWT, `product`, `cycle`, `locale`
   i bezwzględnymi adresami `successUrl` i `cancelUrl` tej samej strony
   (dozwolone tylko domeny z `_contentSites.ts`). Waluta: `pl` → PLN, `es` → EUR, reszta → USD.
   Metadane checkoutu (kopiowane do subskrypcji): `source=content-site`, `user_id`, `product`,
   `billing_cycle`, `checkout_currency`, `locale`, wersja zgody na regulamin.
2. Stripe Checkout (karta, Stripe Tax, zgoda na regulamin).
3. `stripe-webhook` (jeden endpoint: `tmcstudio.app/.netlify/functions/stripe-webhook`),
   idempotentnie po `event.id`, synchronizuje **wszystkie** subskrypcje klienta do
   `entitlements` i tieru TMC Studio (Pass daje Pro). Obsługiwane zdarzenia:
   `checkout.session.completed`, `customer.subscription.created/updated/deleted`,
   `customer.subscription.trial_will_end`, `invoice.payment_succeeded`, `invoice.payment_failed`.
4. Powrót z `?checkout=success&product=…` uruchamia odświeżanie `useMembership` co ok. 2 s
   przez maksymalnie 30 s. Baner „Premium aktywne” wymaga potwierdzenia produktu w `entitlements`.
   Karta ponownie pobiera treść i diagram z sesją użytkownika. RLS nadal rozstrzyga o dostępie.
   Jeśli webhook się opóźnia, strona prosi o odświeżenie. Anulowanie wraca bez parametrów.
5. Zarządzanie i anulowanie: strona konta → `create-portal-session` → portal klienta Stripe.

Test przeglądarkowy `pnpm e2e:site-checkout` symuluje funkcję, powrót ze Stripe i odpowiedzi
Supabase. Próba w Stripe Sandbox z prawdziwym webhookiem pozostaje osobnym krokiem przed LIVE.

### Uruchomienie sprzedaży LIVE (checklista)

Kolejność ma znaczenie: najpierw pełny test w trybie testowym (C6-4), potem LIVE.
Wszystko w dashboardzie Stripe (konto `acct_1SnQ…`), bez API.

1. **Test (Sandbox) zaliczony**: zakup, próba, `trial_will_end`, nieudana płatność, anulowanie w portalu,
   e-maile 2/3/4 dotarły, `entitlements` i tier TMC zgodne (C6-4).
2. **Produkty LIVE**: w trybie live utwórz 3 produkty i 6 cen jak w Sandbox (kwoty w komentarzu na górze
   `_contentStripeConfig.ts`, PLN domyślnie + opcje EUR/USD, kod podatkowy jak w Sandbox).
   Najprościej: „Copy to live mode” na każdym produkcie w Sandbox, potem sprawdzić kwoty i waluty.
   **Zrobione 2026-12-16** (kwoty, EUR/USD, ceny brutto i kod podatkowy sprawdzone). Kopia dostaje
   nowe ID; ceny live:
   - Rondopedia Premium `prod_Votd7BkzSe6FwS`: miesięcznie `price_1UnFqCANogcZdSR3jpj9w4lJ`, rocznie `price_1UnFqCANogcZdSR3JT11v9Vr`
   - Throwinpedia Premium `prod_VotdD980Vcpdy5`: miesięcznie `price_1UnFqdANogcZdSR34dk1ud0H`, rocznie `price_1UnFqdANogcZdSR3x46kDOkT`
   - Tactics Made Clear Pass `prod_VoteK7uwy1SOcA`: miesięcznie `price_1UnFr1ANogcZdSR3d4RyY9cH`, rocznie `price_1UnFr1ANogcZdSR3dRSnbYqO`
3. **Kod**: wpisz 6 ID cen do `CONTENT_PRICE_DETAILS_LIVE` (PR bez migracji). W tym samym PR
   rozszerz test „covers every product in both cycles” w `content-stripe-config.test.ts` na zestaw live.
   **Gotowe w PR #85**; merge dopiero w dniu testu z punktu 7, bo merge = sprzedaż na produkcji.
4. **Webhook live** (`tmcstudio.app/.netlify/functions/stripe-webhook`): musi słuchać wszystkich zdarzeń
   z punktu 3 wyżej, także `customer.subscription.trial_will_end` (TMC Studio wcześniej go nie
   potrzebowało). Stan 2026-12-16: endpoint `we_1SnR3f…` słucha 5 zdarzeń (`checkout.session.completed`,
   `customer.subscription.updated/deleted`, `invoice.payment_succeeded/failed`); brakuje
   `customer.subscription.created` i `customer.subscription.trial_will_end`.
5. **Portal klienta (live)**: dodaj 3 nowe produkty do listy produktów, na które klient może
   przełączać plan, albo zostaw tylko anulowanie. Sprawdź linki do regulaminu i prywatności
   (tacticsmadeclear.store).
6. **Stripe Tax (live)**: rejestracja PL aktywna; ceny `tax_behavior` jak w Sandbox (brutto).
7. **Test na produkcji**: jeden zakup prawdziwą kartą właściciela (najtańsza cena, potem zwrot
   w dashboardzie), sprawdzić dostęp Premium, e-mail powitalny i portal.

## 6. E-maile

| # | E-mail | Kiedy | Skąd |
| --- | --- | --- | --- |
| 1 | Link do logowania / potwierdzenie konta | logowanie, rejestracja | Supabase Auth, `supabase/templates` |
| 2 | Powitanie | `checkout.session.completed` produktu treści | `stripe-webhook` → `_billingEmails.ts` |
| 3 | Próba kończy się za 3 dni | `customer.subscription.trial_will_end` | jw. |
| 4 | Płatność nie przeszła | `invoice.payment_failed`, gdy Stripe spróbuje ponownie | jw. |
| 5 | Potwierdzenie zapisu na listę | zgłoszenie z formularza e-booka | `subscribe` → `_postmark.ts` |
| 6 | Konto usunięte | po `delete-account` | `delete-account.ts` |

E-maile 2–6 mają kolory i nazwę witryny, z której przyszło zdarzenie (Rondopedia, Throwinpedia,
Tactics Made Clear dla Passa, TMC Studio), oraz język klienta. Subskrypcje TMC Studio Pro/Team
nie dostają e-maili 2–4. Treść zmienia się w `docs/content-sites/emails`, potem `pnpm emails:build`
(szczegóły: [emails/README.md](emails/README.md)). Wysyłka wymaga `POSTMARK_SERVER_TOKEN` w Netlify `tmc-studio`;
bez niego e-mail jest pomijany z wpisem w logu, a płatność czy usunięcie konta działa dalej.

### Osobne listy oczekujących na e-booki

- Sklep → E-booki → `/ebooks/50-rondos/`, `/pl/e-booki/50-rondos/` lub `/es/ebooks/50-rondos/`.
  Język wydania i wiadomości wybiera się w formularzu. Zgoda dotyczy jednej informacji o premierze.
- Funkcje działają w witrynie Netlify `tmc-studio` pod `https://tmcstudio.app/.netlify/functions/`.
  POST `subscribe` sprawdza CORS, limit żądań, pułapkę na boty i zgodę. W `subscribers` zapisuje listę
  wybranego tytułu, czas, wersję zgody i SHA-256 losowego tokenu. Dotychczasowy formularz
  korzysta z `ebook_rondo_50`. Auty mają `ebook_throwin`, a „Obrona w 10 fazach”
  (`/pl/e-booki/defending/`) ma `ebook_defence`. Potwierdzenie i wypis dotyczą jednego tytułu.
  Po zmianie treści zgody zmień też wersję w funkcji. Aktywny zapis pozostaje bez zmian.
- Brak `POSTMARK_SERVER_TOKEN` lub błąd wysyłki maila 5 zwraca 503. Można ponowić zapis.
- Mail 5 prowadzi do `https://tacticsmadeclear.store/<lang>/ebook/confirm?token=…` (pl, en, es).
  GET strony nie zmienia zapisu. GET starego linku do funkcji przekierowuje na tę samą stronę.
  Dopiero „Potwierdź zapis” wysyła POST `confirm-subscription` z polami formularza `token` i `lang`.
  Funkcja ustawia `confirmed_at` i usuwa skrót. Token działa raz przez 48 godzin od wyrażenia zgody.
  Nieprawidłowy, wykorzystany lub wygasły token zwraca 400.
  Do powiadomienia kwalifikują się wyłącznie rekordy z `confirmed_at` i bez `unsubscribed_at`.
- GET `unsubscribe?token=…` ustawia `unsubscribed_at` i kasuje skrót potwierdzenia. Mail 5 wypisuje
  z listy e-booka, mail 2 ze wszystkich wcześniejszych list. Wypis nie zmienia płatności ani konta.
  Token jest szyfrowany i uwierzytelniany kluczem wyprowadzonym z `SUPABASE_SERVICE_ROLE_KEY`.
  Rotacja klucza unieważnia wcześniejsze linki wypisu. Sekrety i `SUPABASE_URL` są potrzebne tylko w funkcjach.

## 7. Konto: eksport i usunięcie

Strona konta (każda witryna, `/<lang>/account`) i TMC Studio:

- **Eksport danych**: `export-account-data` (`_accountExport.ts`) zwraca jeden plik JSON: profil,
  projekty TMC Studio z dokumentami tablic, foldery, tagi, członkostwa w klubach, zapisane ćwiczenia,
  plany treningu z blokami, dostępy (`entitlements`) i zapisy na listy (`subscribers`, po e-mailu konta,
  bez tokenów). Odpowiedź funkcji ma limit ok. 6 MB: gdy plik byłby większy, projekty trafiają do niego
  bez dokumentów tablic (`projects_without_documents: true`), a pełny projekt eksportuje się w edytorze.
- **Usunięcie konta**: `delete-account` z `{ confirm: "DELETE" }` (opcjonalnie `locale`) anuluje
  otwarte subskrypcje Stripe, usuwa organizacje właściciela, miniatury, awatary, zapisy na listy
  (`subscribers` po e-mailu, bo nie mają klucza do użytkownika) i użytkownika Supabase (reszta tabel
  znika kaskadowo, `_accountDeletion.ts`), potem wysyła e-mail 6. Każdy krok można powtórzyć:
  jeśli coś padnie, użytkownik zostaje, a drugie wywołanie kończy pracę.

## 8. Baza danych i wdrożenia

- Migracje tylko jako pliki w `supabase/migrations`. Po merge do `main` workflow
  **Deploy DB migrations** robi `supabase db push` na produkcję (sekrety w środowisku GitHub `production`).
  Każdy PR z plikiem migracji wymaga zgody właściciela przed merge.
- Strony i TMC Studio wdrażają się automatycznie z `main` (Netlify). Podglądy PR:
  `deploy-preview-<nr>--<projekt>.netlify.app`.
- Testy: `pnpm test`, `pnpm test:functions`, `pnpm typecheck`, `pnpm lint`, `pnpm build`,
  `pnpm test:db` (RLS, pgTAP), `pnpm e2e`.
- Wydajność i dostępność: `pnpm check:lighthouse` po `pnpm build`. Skrypt serwuje
  zbudowane `dist/` trzech stron i sprawdza strony startowe w EN, PL i ES
  (SEO i dostępność ≥ 95). Progi: `--threshold=95`, jedna strona: `--only=rondo`.
  Wymaga Chrome; Lighthouse i `serve` pobiera przez `npx`, więc nie są zależnościami repo.
- Ten sam gate na produkcji: `pnpm check:lighthouse --base-url=https://rondopedia.com,https://throwinpedia.com,https://tacticsmadeclear.store`.
  `--base-url` pomija lokalny `dist/` i audytuje wdrożone strony; jeden origin = wszystkie
  wybrane strony, trzy originy = po jednym na stronę w kolejności rondo, auty, store.
  W CI robi to job **Lighthouse production gate** w `.github/workflows/production-smoke.yml`:
  codziennie o 06:00 UTC (`schedule`) i ręcznie (`workflow_dispatch`), nigdy na PR ani na
  podglądach. Czerwony job = wynik SEO albo dostępności spadł poniżej 95 na którejś stronie
  startowej w EN, PL lub ES.

### Advisor bezpieczeństwa Supabase: ostrzeżenia oczekiwane

Po każdej migracji uruchom advisora (security). Stan 2026-12-11: brak błędów, a poniższe ostrzeżenia są
**celowe**. Nie „naprawiaj” ich bez zmiany projektu, bo zepsujesz logowanie, zespoły albo zaproszenia.

| Ostrzeżenie | Dlaczego zostaje |
| --- | --- |
| RLS bez polityk: `drill_editorial`, `subscribers`, `stripe_webhook_events`, `project_shares` | Dostęp tylko przez `service_role` (funkcje Netlify). Brak polityki = brak dostępu dla `anon` i `authenticated`. |
| `anon` może wywołać `get_invitation_preview`, `is_org_member`, `is_org_admin` | Strona zaproszenia działa przed logowaniem (dostęp przez tajny token); dwie pozostałe wołają polityki RLS z rolą `public`, a odpowiadają tylko dla `auth.uid()`. Uzasadnienie: migracja `20260925000000_harden_function_privileges.sql`. |
| `authenticated` może wywołać 11 funkcji `SECURITY DEFINER` (m.in. `has_library_access`, `merge_preferences`, `accept_invitation`, `transfer_ownership`) | Każda sprawdza `auth.uid()` i ma ustawiony `search_path`; to RPC używane przez aplikacje. |
| Ochrona wyciekniętych haseł wyłączona | Dostępna dopiero w planie Pro; włączyć po przejściu na Pro. |

Nowe ostrzeżenie spoza tej listy traktuj jak błąd do naprawy migracją.

## Analityka i błędy w trzech witrynach

Każda domena zapisuje wybór osobno w `tmc-cookie-consent`. Zmiana zgody jest dostępna w stopce.
Umami Cloud (cloud.umami.is, jedna witryna dla trzech domen, podział po hostname) otrzymuje pageview i zdarzenia dopiero po zgodzie, bez query string, fragmentu i identyfikatora planu.
Rejestrację od logowania odróżniamy na podstawie czasu utworzenia konta i pierwszego logowania w Supabase.
`checkout_started` wymaga udanej odpowiedzi `create-checkout` i poprawnego adresu Stripe (C6-4).
Opcjonalny `VITE_SENTRY_DSN` w Netlify włącza raporty błędów po przebudowie strony. Bez DSN SDK nie jest ładowany.

## 9. Typowe zadania

| Zadanie | Jak |
| --- | --- |
| Zmiana treści e-maila 2–6 | edytuj `docs/content-sites/emails/*`, `pnpm emails:build`, PR |
| Zmiana e-maila logowania | edytuj `supabase/templates/*`, PR, potem wklej do Supabase → Emails → Templates (zgoda właściciela) |
| Nowa domena logowania | dodaj dokładny `https://<domena>/auth/callback` w Supabase → URL Configuration (zgoda właściciela) |
| Uruchomienie sprzedaży LIVE | utwórz produkty i ceny w Stripe (tryb live), wpisz ID w `CONTENT_PRICE_DETAILS_LIVE`, dodaj produkty do portalu klienta, PR |
| Rozjazd Stripe → dostęp | [BILLING_SYNC_RUNBOOK.md](../BILLING_SYNC_RUNBOOK.md) |
| Ręczne wgranie migracji | GitHub → Actions → Deploy DB migrations → Run workflow (`main`) |

### Raport braków do statusu „Gotowe” (C3-2)

Pobierz zakładki „Moje ronda” i „Moje auty” jako dwa pliki CSV. Trzymaj eksporty,
prywatne tłumaczenia i raport poza repozytorium. Z katalogu głównego projektu uruchom

```sh
pnpm -s content:import --report \
  --file ~/Downloads/ronda.csv --file ~/Downloads/auty.csv \
  --translations ~/Downloads/tlumaczenia-premium > ~/Downloads/braki.md
```

Możesz podać tylko jeden plik. Pomiń `--translations`, jeśli nie masz prywatnych
tłumaczeń. Opcja `-s` wycisza nagłówek pnpm. Bez przekierowania zobaczysz Markdown
w terminalu. Raport działa lokalnie bez kluczy Supabase, niczego nie zapisuje w bazie
i nie wywołuje Netlify. Nie łącz go z `--apply`, `--dry-run` ani `--reslug`.

Każdy wiersz z poprawnym ID jest sprawdzany tak, jakby miał status „Gotowe”.
Tabela podaje numer wiersza CSV i kod ćwiczenia. Wskazuje brakujące lub błędne
pola importu, w tym Dostęp (Darmowe lub Premium) i link do projektu TMC Studio
lub jego UUID. Dodatkowo sprawdza punkty coachingowe, typowe błędy i obie
progresje ronda (łatwiej, trudniej) lub „Warianty / decyzje” dla autu.

Kolumny EN i ES podają nazwy brakujących pól JSON. Raport łączy dane z CSV
z `content/translations` i katalogami `--translations` w kolejności podania.
Porównuje też długości list, liczbę kroków i ról z polską wersją.
„OK” oznacza brak wykrytych luk w danej kolumnie. Same braki nie zmieniają
kodu wyjścia. Przed zapisem wykonaj zwykły `--dry-run` osobno dla każdego CSV.
Dopiero on sprawdza projekt w bazie, etykiety słownikowe i rozróżnia cele
dodatkowe od tagów wymagających tłumaczenia.

## TMC Admin i prywatne szkice

Do panelu apps/admin wchodzi się kontem TMC: Google, hasłem albo jednorazowym linkiem (w tej samej przeglądarce). Po włączeniu przez właściciela kodu z telefonu (przycisk „Bezpieczeństwo”) serwer wymaga go od każdej osoby z dostępem; sesja starsza niż 30 dni wymaga ponownego logowania. Rola właściciela pozwala edytować wszystkie szkice. Redaktor i wydawca widzą tylko własne szkice przypisanej biblioteki. „Zapisz i wróć” zapisuje diagram w szkicu, bez zmiany projektów Studio. W przypadku konfliktu porównaj zmiany na obu urządzeniach przed wybraniem wersji. Panel obsługuje Rondopedię, Throwinpedię i Defensopedię. W Defensopedii po wypełnieniu formularza i dodaniu diagramu można pobrać polski CSV oraz diagram JSON do importu. Zapis szkicu i eksport nie zmieniają publicznej biblioteki. Publikacja wymaga osobnego importu. [Konfiguracja i próby](../../apps/admin/README.md).
