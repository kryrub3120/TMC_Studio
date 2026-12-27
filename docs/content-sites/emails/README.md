# E-maile transakcyjne (Postmark) — szablony 2–7

Szablony z artboardu [Emaile](../design/Emaile.png) z planu
[`IMPLEMENTATION_PLAN.md`](../IMPLEMENTATION_PLAN.md) §10. Każdy szablon jest w trzech
językach (PL/EN/ES) jako HTML i wersja tekstowa.

Funkcje wysyłają HTML i tekst przez API Postmark. Ten katalog
jest źródłem treści i zmiennych.

## Pliki

| # | E-mail | Wyzwalacz | Alias Postmark | Pliki |
| --- | --- | --- | --- | --- |
| 2 | Powitanie z 3 krokami | pierwszy `checkout.session.completed` dla produktu | `welcome-{pl,en,es}` | `2-welcome.{pl,en,es}.{html,txt}` |
| 3 | Próba kończy się za 3 dni | `customer.subscription.trial_will_end` | `trial-ending-{pl,en,es}` | `3-trial-ending.{pl,en,es}.{html,txt}` |
| 4 | Płatność nie przeszła | `invoice.payment_failed` | `payment-failed-{pl,en,es}` | `4-payment-failed.{pl,en,es}.{html,txt}` |
| 5 | Potwierdzenie listy e-booka | `subscribe` | `confirm-subscription-{pl,en,es}` | `5-confirm-subscription.{pl,en,es}.{html,txt}` |
| 6 | Konto usunięte | funkcja `delete-account` | `account-deleted-{pl,en,es}` | `6-account-deleted.{pl,en,es}.{html,txt}` |
| 7 | Anulowanie subskrypcji (dostęp do końca okresu) | `customer.subscription.updated`, gdy `cancel_at_period_end` zmienia się na `true` | `cancellation-scheduled-{pl,en,es}` | `7-cancellation-scheduled.{pl,en,es}.{html,txt}` |
| 8 | Potwierdzenie umowy (art. 21 ustawy o prawach konsumenta), regulamin w załączniku | `checkout.session.completed`, każdy płatny plan | `purchase-confirmation-{pl,en,es}` | `8-purchase-confirmation.{pl,en,es}.{html,txt}` |
| 9 | Witamy nowe konto, regulamin w załączniku | pierwsze logowanie nowego konta (`welcome-account`), raz | `account-welcome-{pl,en,es}` | `9-account-welcome.{pl,en,es}.{html,txt}` |

Szablon 1 (link do logowania) obsługuje Supabase Auth (`supabase/templates/`).
Szkice sekwencji marketingowych (start z kontem, e-book, nowości, powrót, próba) są w
[`SEQUENCES.md`](SEQUENCES.md); nie są podpięte do kodu.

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
| `unsubscribe_url` | link wypisu z nowości (token) | `https://tmcstudio.app/.netlify/functions/unsubscribe?token=…` |

### Szablon 2 — powitanie po zakupie Premium lub Passa

| Zmienna | Opis | Przykład |
| --- | --- | --- |
| `plan_name` | nazwa kupionego produktu | `Throwinpedia Premium` |
| `cta_label` | tekst przycisku dla produktu i języka (`WELCOME_CTA` w `_billingEmails.ts`) | `Otwórz auty Premium` |
| `base_url` | biblioteka witryny produktu; dla Passa strona konta w sklepie (lista narzędzi) | `https://throwinpedia.com/pl/` |

Mail idzie tylko po zakupie produktu treści, więc mówi o Premium, a nie o darmowym koncie.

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

### Szablon 7 — anulowanie subskrypcji

| Zmienna | Opis | Przykład |
| --- | --- | --- |
| `plan_name` | nazwa planu w języku odbiorcy | `Rondopedia Premium` |
| `access_until` | ostatni dzień dostępu (`cancel_at`, inaczej koniec okresu) w języku odbiorcy | `17 grudnia 2026` |
| `portal_url` | strona konta witryny (otwiera portal klienta Stripe) | `https://rondopedia.com/pl/account` |

Wiadomość systemowa, bez `unsubscribe_url`. Idzie raz: tylko przy aktualizacji, w której
`previous_attributes.cancel_at_period_end` było `false`. Wznowienie i kolejne aktualizacje nic nie wysyłają.

## UTM

Każdy link do naszych stron ma UTM, żeby Plausible rozdzielał ruch z maili:

| Szablon | `utm_campaign` |
| --- | --- |
| 2 | `welcome` |
| 3 | `trial_ending` |
| 4 | `payment_failed` |
| 6 | `account_deleted` |
| 7 | `cancellation` |

Wspólne: `utm_source=postmark`, `utm_medium=email`, `utm_content={{lang}}`.

Linki do portalu Stripe (`portal_url`) **nie mają UTM** — to zewnętrzna domena i sesja
jednorazowa.

## Strumień i nagłówki

- Strumień: `transactional` (Postmark Message Stream ID).
- `From`: `support@tacticsmadeclear.store`, nazwa nadawcy = `{{site_name}}`.
- `Reply-To`: `support@tacticsmadeclear.store` (szablon 2 zaprasza do odpowiedzi).
- `Tag`: `welcome`, `trial-ending`, `payment-failed`, `account-deleted`, `cancellation-scheduled`, `purchase-confirmation`, `account-welcome`.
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
  "unsubscribe_url": "https://tmcstudio.app/.netlify/functions/unsubscribe?token=example"
}
```

## Wysyłka (kod)

Szablony **nie są wgrywane do Postmarka**. Funkcje wysyłają je przez Postmark `/email`
z treścią w body, więc źródłem prawdy zostaje ten katalog:

1. Po zmianie pliku uruchom `pnpm emails:build`. Skrypt `scripts/build-email-templates.mjs`
   zapisuje `netlify/functions/_emailTemplates.ts`; temat maila = `<title>` pliku HTML.
   Test `billing-emails.test.ts` pada, gdy moduł nie jest aktualny.
2. `netlify/functions/_postmark.ts` uzupełnia zmienne witryny (nazwa, kolory, `lang`), formatuje
   kwoty i daty, escapuje wartości w HTML i wysyła (nadawca `<witryna> <support@tacticsmadeclear.store>`,
   bez śledzenia otwarć i linków). Brak `POSTMARK_SERVER_TOKEN` albo błąd Postmarka = log, bez wyjątku.
3. `netlify/functions/_billingEmails.ts` (wołane z `stripe-webhook.ts`):
   - 2 po `checkout.session.completed` dla produktu treści,
   - 3 po `customer.subscription.trial_will_end` (Stripe wysyła je 3 dni przed końcem próby),
   - 4 po `invoice.payment_failed`, tylko gdy Stripe ma kolejną próbę (`next_payment_attempt`),
   - 7 po `customer.subscription.updated`, gdy klient anuluje na koniec okresu.
   Witryna i język z metadanych checkoutu (`product`, `locale`, awaryjnie waluta).
   Subskrypcje TMC Studio Pro/Team nie dostają tych maili.
4. `delete-account.ts` wysyła 6 po usunięciu konta: witryna z nagłówka `Origin`, język z `locale`
   w body albo z `Accept-Language`.

`portal_url` prowadzi do strony konta witryny (`/account`), bo sesje portalu Stripe wygasają.
Mail 5 wykorzystuje jednorazowy `confirm_url` (ważny 48 godzin) i osobny `unsubscribe_url`.
Mail 5 używa `{{book_title}}` z listy wybranej przy zapisie. Linki do nowych tytułów zawierają też parametr `list`.
Link potwierdzenia otwiera `https://tacticsmadeclear.store/<lang>/ebook/confirm?token=…` (pl, en, es).
Samo otwarcie przez czytelnika lub skaner poczty nie potwierdza zapisu. Dopiero przycisk
„Potwierdź zapis” w sklepie wysyła POST do `confirm-subscription`. Starsze linki GET do funkcji
przekierowują na tę stronę.
Link wypisu w mailu 2 dotyczy wszystkich dotychczasowych list. W mailu 5 obejmuje tylko e-book.
Adresy z tokenami generują funkcje. Nie dodawaj do nich parametrów śledzących.
