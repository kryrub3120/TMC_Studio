# TMC Admin: makieta panelu

Makieta zaakceptowana 27.12.2026 (`index.html`, dane w niej są zmyślone). Wdrażana etapami.

- Zrobione: role, sprawdzanie ćwiczeń, kanały i wpisy z ćwiczenia, statystyki i SEO.
- Następne: kody, zwroty, oferty PDF, publikacja przez Buffer.
- Na później: promocja i agenci.

## Czego potrzebują statystyki

Nocna funkcja `stats-refresh` czyta z Netlify (funkcje, nigdy w repo ani w przeglądarce):

| Zmienna | Co to |
|---|---|
| `GOOGLE_SERVICE_ACCOUNT_KEY` | cały plik JSON konta usługi Google (tylko odczyt) |
| `GA4_PROPERTY_ID` | numer usługi Google Analytics (same cyfry, nie `G-…`) |
| `STRIPE_ADMIN_READONLY_KEY` | już ustawiony dla płatności |

Konto usługi trzeba dodać w Search Console (każda domena) i w Google Analytics (rola: przeglądający).
Włączyć Search Console API i Google Analytics Data API w projekcie Google.
