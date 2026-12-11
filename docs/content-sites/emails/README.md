# E-maile transakcyjne (Postmark) — szablony 2, 3, 4, 6

Szablony z artboardu [Emaile](../design/Emaile.png) z planu
[`IMPLEMENTATION_PLAN.md`](../IMPLEMENTATION_PLAN.md) §10. Każdy szablon jest w trzech
językach (PL/EN/ES) jako HTML i wersja tekstowa.

**Te pliki nie są jeszcze wgrane do Postmarka.** Wgrywa je Claude po review. Ten katalog
jest źródłem treści i zmiennych.

## Pliki

| # | E-mail | Wyzwalacz | Alias Postmark | Pliki |
| --- | --- | --- | --- | --- |
| 2 | Powitanie z 3 krokami | pierwszy `checkout.session.completed` dla produktu | `welcome-{pl,en,es}` | `2-welcome.{pl,en,es}.{html,txt}` |
| 3 | Próba kończy się za 2 dni | `customer.subscription.trial_will_end` | `trial-ending-{pl,en,es}` | `3-trial-ending.{pl,en,es}.{html,txt}` |
| 4 | Płatność nie przeszła | `invoice.payment_failed` | `payment-failed-{pl,en,es}` | `4-payment-failed.{pl,en,es}.{html,txt}` |
| 6 | Konto usunięte | funkcja `delete-account` | `account-deleted-{pl,en,es}` | `6-account-deleted.{pl,en,es}.{html,txt}` |

Numeracja zgodna z tabelą w planie §10. Szablony 1 (link do logowania) i 5 (potwierdzenie
zapisu) są poza zakresem C6-5: 1 obsługuje Supabase Auth (`supabase/templates/`), 5 powstanie
razem z funkcją `subscribe` w C7-3.

## Wygląd

Wspólny dla wszystkich szablonów, zgodny z [Emaile](../design/Emaile.png):

- szerokość 600 px, tabelkowy layout, inline CSS (Gmail, Outlook, Apple Mail),
- pasek akcentu 4 px na górze karty w kolorze witryny (`{{accent_color}}`),
- logo: kwadrat 32 px w kolorze navy `#0B1220` z kropką w kolorze akcentu + nazwa witryny,
- brak obrazów w treści — tylko tekst i przycisk, więc działa przy zablokowanych obrazkach,
- tryb ciemny: `prefers-color-scheme: dark` + `[data-ogsc]` dla Outlooka,
- stopka: dane spółki, link do `tacticsmadeclear.store`, rodzaj wiadomości,
- przycisk w kolorze akcentu z tekstem w kolorze `{{button_text_color}}` (kontrast AA).

Kolory akcentu według planu §14:

| Witryna | `accent_color` | `button_text_color` |
| --- | --- | --- |
| Rondopedia | `#FF6B2C` | `#0B1220` |
| Throwinpedia | `#2B5BFF` | `#FFFFFF` |
| Tactics Made Clear / sklep | `#12CFA0` | `#0B1220` |

## Zmienne

Postmark wstawia zmienne w `{{ }}`. Wszystkie są **preformatowane po stronie funkcji**:
kwoty z walutą, daty w języku odbiorcy, nazwa planu w języku odbiorcy. Szablon nie formatuje
danych i nie zna walut.

### Wspólne

| Zmienna | Opis | Przykład |
| --- | --- | --- |
| `site_name` | nazwa witryny, z której przyszło zdarzenie | `Rondopedia` |
| `accent_color` | kolor akcentu witryny (tabela wyżej) | `#FF6B2C` |
| `button_text_color` | kolor tekstu na przycisku (kontrast AA) | `#0B1220` |
| `lang` | język odbiorcy, `pl` / `en` / `es` | `pl` |
| `base_url` | adres docelowy bez query stringa | `https://rondopedia.com/pl/rondos/` |
| `unsubscribe_url` | link wypisu z nowości (token) | `https://tacticsmadeclear.store/unsubscribe?token=…` |

### Szablon 2 — powitanie

Tylko zmienne wspólne. `base_url` prowadzi do biblioteki witryny, w której użytkownik kupił
produkt (albo do `https://tmcstudio.app/` dla TMC Pro).

### Szablon 3 — koniec próby

| Zmienna | Opis | Przykład |
| --- | --- | --- |
| `plan_name` | nazwa planu w języku odbiorcy | `Rondopedia Premium` |
| `first_payment_amount` | kwota pierwszej płatności z walutą | `19 zł` |
| `first_payment_date` | data pierwszej płatności w języku odbiorcy | `17 grudnia 2026` |
| `card_brand` | marka karty | `Visa` |
| `card_last4` | ostatnie 4 cyfry karty | `4242` |
| `portal_url` | sesja portalu klienta Stripe | `https://billing.stripe.com/p/session/…` |

### Szablon 4 — płatność nie przeszła

| Zmienna | Opis | Przykład |
| --- | --- | --- |
| `plan_name` | nazwa planu w języku odbiorcy | `Throwinpedia Premium` |
| `amount_due` | kwota, której nie udało się pobrać | `19 zł` |
| `retry_date` | data ponownej próby (Stripe retry) | `14 grudnia 2026` |
| `portal_url` | sesja portalu klienta Stripe | `https://billing.stripe.com/p/session/…` |

### Szablon 6 — konto usunięte

Tylko zmienne wspólne. `base_url` prowadzi do strony głównej witryny, na której użytkownik
usunął konto. Ten szablon **nie ma** `unsubscribe_url`: to ostatnia wiadomość na ten adres.

## UTM

Każdy link do naszych stron ma UTM, żeby Plausible rozdzielał ruch z maili:

| Szablon | `utm_campaign` |
| --- | --- |
| 2 | `welcome` |
| 3 | `trial_ending` |
| 4 | `payment_failed` |
| 6 | `account_deleted` |

Wspólne: `utm_source=postmark`, `utm_medium=email`, `utm_content={{lang}}`.

Linki do portalu Stripe (`portal_url`) **nie mają UTM** — to zewnętrzna domena i sesja
jednorazowa.

## Strumień i nagłówki

- Strumień: `transactional` (Postmark Message Stream ID).
- `From`: `support@tacticsmadeclear.store`, nazwa nadawcy = `{{site_name}}`.
- `Reply-To`: `support@tacticsmadeclear.store` (szablon 2 zaprasza do odpowiedzi).
- `Tag`: `welcome`, `trial-ending`, `payment-failed`, `account-deleted`.
- `Metadata`: `user_id`, `subscription_id` (maskowane w logach), `locale`.
- Open/link tracking **wyłączony** dla tego serwera (spójnie z `docs/EMAIL_DELIVERY_AND_TEMPLATES.md`).

## Podgląd w Postmarku

1. Postmark → Templates → New template → wybierz język i wklej HTML.
2. W polu „Test data” wklej JSON z przykładowymi wartościami (patrz tabela zmiennych).
3. Sprawdź podgląd desktop i telefon, potem tryb ciemny (Postmark ma przełącznik).
4. Wyślij test na własną skrzynkę Gmail i Outlook przed publikacją.

Przykładowe dane testowe dla szablonu 3:

```json
{
  "site_name": "Rondopedia",
  "accent_color": "#FF6B2C",
  "button_text_color": "#0B1220",
  "lang": "pl",
  "plan_name": "Rondopedia Premium",
  "first_payment_amount": "19 zł",
  "first_payment_date": "17 grudnia 2026",
  "card_brand": "Visa",
  "card_last4": "4242",
  "portal_url": "https://billing.stripe.com/p/session/test_example",
  "unsubscribe_url": "https://tacticsmadeclear.store/unsubscribe?token=example"
}
```

## Czego jeszcze brakuje po stronie kodu

Ten PR dodaje **tylko pliki szablonów**. Wysyłka wymaga osobnych zmian, których tu nie ma:

- `stripe-webhook.ts`: `handleTrialWillEnd` i `handleInvoiceFailed` mają `TODO(C6-5)`
  i dziś tylko logują. Potrzebują wywołania Postmarka z danymi z subskrypcji i faktury.
- `delete-account.ts`: nie wysyła maila; potrzebuje wywołania szablonu 6 po usunięciu danych.
- Nowa funkcja pomocnicza (np. `_postmark.ts`) z mapowaniem języka, kolorów witryny
  i formatowaniem kwot/dat — dziś każda funkcja robi to sama.
- `unsubscribe_url` wymaga funkcji wypisu z tokenem (C7-3, razem z `subscribe`).

Do czasu tych zmian szablony są gotowe do wgrania i podglądu w Postmarku, ale nie do
automatycznej wysyłki.
