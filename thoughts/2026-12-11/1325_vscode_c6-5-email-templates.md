# VS Code (Copilot) - C6-5: szablony e-maili 2, 3, 4 i 6

**Data:** 2026-12-11 13:25
**Iteracja:** 1

## Zadanie
C6-5: szablony Postmark 2, 3, 4 i 6 z artboardu `docs/content-sites/design/Emaile.png`
jako pliki HTML + wersja tekstowa w `docs/content-sites/emails/`. Zmienne Postmark w `{{ }}`
zgodnie z planem w `IMPLEMENTATION_PLAN.md`, linki z UTM, PL/EN/ES. Nie wysyłać do Postmarka.

## Decyzje i uzasadnienie

- **Pliki w repo, nie w Postmarku.** Zadanie mówi wprost: „Nie wysyłaj ich do Postmark – wgra
  Claude”. Katalog `docs/content-sites/emails/` jest źródłem treści; README opisuje, jak
  wgrać i przetestować szablon.
- **Nazwy plików `{numer}-{slug}.{język}.{html,txt}`.** Numer zgadza się z tabelą w planie
  §10 (2, 3, 4, 6), więc nie trzeba szukać mapowania. Slug jest aliasem Postmarka
  (`welcome`, `trial-ending`, `payment-failed`, `account-deleted`).
- **Wszystkie dane formatowane po stronie funkcji.** Szablon dostaje `first_payment_amount`
  jako `19 zł`, a `first_payment_date` jako `17 grudnia 2026`. Dzięki temu jeden szablon
  obsługuje PLN/EUR/USD i trzy języki bez logiki w Postmarku (Postmark nie ma funkcji
  formatujących).
- **`accent_color` i `button_text_color` jako zmienne.** Jeden zestaw szablonów obsługuje
  Rondopedię (pomarańcz), Throwinpedię (kobalt) i sklep (mięta) — zgodnie z planem §14.
  Kolory przycisków dobrane pod kontrast AA: ciemny tekst na pomarańczu i mięcie, biały
  na kobalcie.
- **Brak obrazów w treści.** Artboard pokazuje logo jako znak, nie plik. Szablon działa przy
  zablokowanych obrazkach i nie wymaga hostowania assetów. Logo to kwadrat 32 px z CSS
  i kropką w kolorze akcentu.
- **Tryb ciemny przez `prefers-color-scheme` + `[data-ogsc]`.** Drugi selektor obsługuje
  Outlook.com, który nie wspiera media queries. Klasy `dm-*` na elementach, które zmieniają
  kolor.
- **`retry_date` w szablonie 4 zamiast „za 3 dni”.** Test wykrył, że zmienna była
  udokumentowana, ale nieużywana, a treść miała zaszyte „3 dni”. Stripe może retryować
  w innym rytmie, więc szablon pokazuje realną datę.
- **`unsubscribe_url` tylko w szablonie 2.** Szablony 3 i 4 to wiadomości o płatności,
  a 6 to ostatnia wiadomość na adres — zgodnie z artboardem żaden z nich nie ma wypisu.
  Test pilnuje tego rozróżnienia.
- **`base_url` tylko w 2 i 6.** Szablony 3 i 4 linkują wyłącznie do portalu Stripe, więc
  nie potrzebują adresu witryny. Test pilnuje, żeby każda używana zmienna była
  udokumentowana i odwrotnie.

## Co zrobiłem

Nowe pliki (13):

- `docs/content-sites/emails/2-welcome.{pl,en,es}.{html,txt}` — powitanie z 3 krokami.
- `docs/content-sites/emails/3-trial-ending.{pl,en,es}.{html,txt}` — próba kończy się za 2 dni,
  tabela Plan / Pierwsza płatność / Karta.
- `docs/content-sites/emails/4-payment-failed.{pl,en,es}.{html,txt}` — płatność nie przeszła.
- `docs/content-sites/emails/6-account-deleted.{pl,en,es}.{html,txt}` — konto usunięte.
- `docs/content-sites/emails/README.md` — mapa plików, aliasy, tabela zmiennych, UTM,
  ustawienia Postmarka, przykładowe dane testowe, lista braków po stronie kodu.
- `scripts/__tests__/email-templates.test.ts` — 60 testów: kompletność plików, zgodność
  zmiennych z dokumentacją, UTM na linkach własnych, brak UTM na portalu Stripe, brak
  obrazów, blok trybu ciemnego, obecność/brak wypisu, zgodność README.

## Napotkane problemy

1. **Test wykrył nieużywane `retry_date`.** Treść miała zaszyte „za 3 dni”, a zmienna była
   w README. Zamieniłem na `{{retry_date}}` we wszystkich trzech językach (HTML i txt).
2. **Test wykrył `base_url` w szablonach 3 i 4.** Nie były używane, bo te szablony linkują
   tylko do portalu Stripe. Przeniosłem `base_url` z listy wspólnej do listy per szablon.
3. **Regex zmiennych nie łapał `card_last4`.** Wzorzec `[a-z_]+` nie dopuszczał cyfr.
   Poprawiony na `[a-z][a-z0-9_]*`.
4. **`unsubscribe_url` w 3 i 4.** Pierwsza wersja testu wymagała wypisu we wszystkich
   szablonach poza 6. Artboard pokazuje wypis tylko w 2, więc poprawiłem test i README.

## Evidence

```
pnpm test           → 15 tasks successful
pnpm test:functions → 11 files, 221 tests passed (w tym 60 nowych)
pnpm typecheck      → 19 tasks successful
pnpm lint           → 15 tasks successful
pnpm build          → 11 tasks successful
```

Manual checks (podgląd w przeglądarce z podstawionymi danymi):

- Szablon 2 PL, tryb jasny i ciemny — zgodny z `Emaile.png` (pasek akcentu, logo, przycisk,
  stopka z wypisem).
- Szablon 3 PL — tabela Plan / Pierwsza płatność / Karta wyrównana do prawej, przycisk
  „Zarządzaj subskrypcją”.
- Szablon 4 PL — akapit o ponownej próbie z datą, przycisk „Zaktualizuj kartę”.
- Szablon 6 PL — przycisk „Załóż nowe konto”, brak wypisu.
- Szablon 4 EN z akcentem Throwinpedii (`#2B5BFF`, biały tekst na przycisku) — kontrast
  i kolor zgodne z `T-*`.

## Wynik

Cztery szablony w trzech językach, HTML + tekst, gotowe do wgrania do Postmarka. Zmienne
udokumentowane i pokryte testem, linki z UTM, tryb ciemny, brak obrazów.

## Status DoD

- [x] Szablony 2, 3, 4, 6 jako pliki HTML
- [x] Wersje tekstowe `.txt` dla każdego szablonu i języka
- [x] Zmienne Postmark w `{{ }}` zgodne z planem §10
- [x] Linki z UTM (`utm_source=postmark`, `utm_medium=email`, `utm_campaign`, `utm_content`)
- [x] PL/EN/ES
- [x] Nie wysłane do Postmarka (tylko pliki w repo)
- [x] `pnpm test`, `pnpm test:functions`, `pnpm typecheck`, `pnpm lint`, `pnpm build` zielone

## Dla następnej iteracji / następnego agenta

- **Wgrywa Claude.** Kolejność: szablon 2 → 3 → 4 → 6, każdy w trzech językach, aliasy
  `welcome-{pl,en,es}` itd. Test data w README.
- **Wysyłka wymaga kodu, którego ten PR nie zawiera.** `handleTrialWillEnd` i
  `handleInvoiceFailed` w `stripe-webhook.ts` mają `TODO(C6-5)` i tylko logują.
  `delete-account.ts` nie wysyła maila. Potrzebna wspólna funkcja `_postmark.ts`
  z mapowaniem języka, kolorów witryny i formatowaniem kwot/dat.
- **`unsubscribe_url`** wymaga funkcji wypisu z tokenem (C7-3, razem z `subscribe`).
  Do tego czasu szablon 2 można wysyłać z linkiem do strony wypisu bez tokenu albo
  pominąć tę stopkę.
- **Nie zmieniałem** `docs/EMAIL_DELIVERY_AND_TEMPLATES.md` (dotyczy szablonów Supabase Auth,
  nie Postmarka). Jeśli Claude chce jedno miejsce na wszystkie szablony, warto dodać tam
  odnośnik do `docs/content-sites/emails/`.
