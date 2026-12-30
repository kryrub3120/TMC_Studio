# TMC Admin: makieta panelu

Makieta zaakceptowana 27.12.2026 (`index.html`, dane w niej są zmyślone). Wdrażana etapami.

- Zrobione: role, sprawdzanie ćwiczeń, kanały i wpisy z ćwiczenia, statystyki i SEO,
  kody, zwroty i anulowanie, oferty PDF z wysyłką,
  publikacja przez Buffer i zasięgi.
- Na później: promocja i agenci.

## Czego potrzebują statystyki

## Gdzie leżą klucze

Funkcje Netlify mieszczą tylko 4 KB zmiennych, więc nowe klucze panelu leżą w sejfie Supabase
(Dashboard → Vault, szyfrowane), pod nazwą `panel_<nazwa małymi literami>`. Czyta je wyłącznie serwer
(`_panelSecrets.ts`, funkcja `panel_secret` tylko dla `service_role`) i tylko tam, gdzie w Netlify
ustawiono `PANEL_VAULT=on` (tylko Production, więc podglądy PR nie mają kluczy). Zmienna Netlify o tej
samej nazwie ma pierwszeństwo. Nowy klucz: dodać w Vault i odczytać `panelSecret(db, 'NAZWA')`,
bez migracji. Wartości wpisuje właściciel, nigdy w repo ani w rozmowie.

Tłumaczenie ćwiczeń (`admin-translate`) potrzebuje `panel_openrouter_api_key` (Vault): klucza z openrouter.ai z limitem wydatków.

Nocna funkcja `stats-refresh` potrzebuje:

| Nazwa | Co to |
|---|---|
| `panel_google_service_account_key` (Vault) | cały plik JSON konta usługi Google (tylko odczyt) |
| `GA4_PROPERTY_ID` (Netlify) | numer usługi Google Analytics (same cyfry, nie `G-…`) |
| `STRIPE_ADMIN_READONLY_KEY` (Netlify) | już ustawiony dla płatności |

Konto usługi trzeba dodać w Search Console (każda domena) i w Google Analytics (rola: przeglądający).
Włączyć Search Console API i Google Analytics Data API w projekcie Google.

## Oferty

Funkcja `admin-offers` rysuje PDF (`_offerPdf.ts`, teksty w `_offerTexts.ts`, czcionki i obrazy w
`_offerAssets.ts`) i wysyła go przez Postmark (`POSTMARK_SERVER_TOKEN`, ten sam co dla innych maili).
Wzór „Klub” jest zablokowany w `NOT_YET` do czasu funkcji klubowych z PR „Team i Klub”.

## Buffer

Funkcja `admin-buffer` (klucz `panel_buffer_api_key` w Vault). Wpis idzie do Buffera tylko raz (wiersz w `social_sends`);
gdy Buffer nie odpowie, panel najpierw szuka go w Bufferze. Instagram wymaga publicznego adresu obrazka.
Darmowy plan: 3 kanały, 10 zaplanowanych wpisów na kanał, 31 dni historii.
