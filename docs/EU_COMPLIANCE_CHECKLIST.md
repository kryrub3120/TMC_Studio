# EU Compliance — Checklist & Status (S4)

_Utworzono: 2026-06-15 · Uzupełnia `SITE_ARCHITECTURE.md` §4_

Status implementacji warstwy prawnej po sprincie S4. ✅ = wdrożone w kodzie · 🟡 = wdrożone, wymaga uzupełnienia treści/prawnika · 🔴 = do zrobienia.

## Strony i mechanizmy

| Element | Status | Uwagi |
|---|---|---|
| `/privacy` | 🟡 | Nowy tekst 2026-12-25 (`packages/ui/src/locales/legal`), opisuje działający produkt. Do przeglądu prawnika. |
| `/terms` | 🟡 | Istnieje (`legal.terms`). Przegląd: subskrypcje/odnowienia, ograniczenie odpowiedzialności, prawo właściwe, dyrektywa o treściach cyfrowych. |
| `/cookies` | 🟡 | Istnieje (`legal.cookies`). Spójne z banerem; uzupełnić realne nazwy/czas życia cookies po podpięciu analityki (S6). |
| `/refunds` | 🟡 | Nowy tekst 2026-12-25: 14 dni, zapłata proporcjonalna, bez utraty prawa przez samo rozpoczęcie korzystania. Do przeglądu prawnika. |
| `/legal` (Impressum) | 🟡 | Dane podmiotu, adres, KRS, NIP i REGON są uzupełnione. Wymaga przeglądu prawnika. Usunięto nieaktualny link do zamkniętej platformy ODR. |
| `/accessibility` | ✅ | Nowa. Deklaracja WCAG 2.1 AA / EAA + kanał zgłoszeń. |
| Baner cookie (opt-in) | ✅ | `CookieConsentBanner`: równorzędne Akceptuj/Odrzuć, brak pre-zaznaczeń, zapis w `localStorage` (`tmc-cookie-consent`), analityka OFF do zgody. |
| Checkbox prawa odstąpienia w checkout | 🟡 | Zgoda w Stripe (`netlify/functions/_checkoutConsent.ts`) i potwierdzenie mailem z regulaminem. Stripe nie pozwala zmienić napisu na przycisku subskrypcji (art. 17 ust. 3): jest dopisek obok, do oceny prawnika. |
| Wycofanie zgody na cookies | ✅ | `/cookies` ma przycisk zmiany zgody, który usuwa zapis decyzji i ponownie otwiera baner. |

## Co MUSI zrobić człowiek (nie agent)

1. **Prawnik**: przegląd treści `/privacy`, `/terms`, `/refunds` w 3 językach przed publikacją.
2. **Dane firmy**: potwierdzić z prawnikiem aktualność danych w `/legal` i sposób prezentacji numeru VAT-UE.
3. **Procesory danych**: potwierdzić aktualną listę i DPA (Supabase, Netlify, Stripe, Google OAuth).
4. **Audyt WCAG** (S5): zweryfikować realny stan dostępności stron sprzedażowych.

## Powiązania
- VAT / faktury / checkbox odstąpienia: `STRIPE_TAX_SETUP.md`
- Pełny kontekst wymogów: `SITE_ARCHITECTURE.md` §4
- Plan sprintów: `docs/AUDYT_KOMPLEKSOWY_2026-06-18.md`
