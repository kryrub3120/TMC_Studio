# TMC Studio — Sprzedaż międzynarodowa: analiza krajów i konfiguracja Stripe

_Utworzono: 2026-06-15 · Aktualizacja: 2026-08-11 · Status: Stripe Tax i Poland domestic aktywne; OSS oczekuje na decyzję księgową · Decyzja: Stripe + Stripe Tax (nie MoR)_

> **To nie jest porada podatkowa.** Konfigurację techniczną może wykonać agent, ale **rejestrację VAT OSS, progi i deklaracje musi potwierdzić księgowy/doradca podatkowy.** Stripe Tax *liczy i pobiera* podatek oraz przygotowuje dane do deklaracji — ale **deklaracje składamy my**.

---

## 0. Kluczowe założenie (potwierdź przed startem)

Dokument zakłada, że **podmiot sprzedający (firma TMC Studio / Tactics Made Clear) jest zarejestrowany w Polsce (UE)**. To zmienia całą logikę progów i rejestracji.

- **Jeśli firma jest w PL (UE)** → obowiązuje pan-unijny próg **€10 000/rok** na sprzedaż transgraniczną B2C; poniżej naliczamy polski VAT 23%, powyżej rejestrujemy się w **OSS (procedura unijna)** i naliczamy VAT kraju klienta.
- **Jeśli firma jest poza UE** → brak progu €10 000, VAT od kraju klienta **od pierwszej sprzedaży**, rejestracja w **OSS (procedura nieunijna)**.

➡️ **Działanie agenta:** ustaw w Stripe poprawny kraj firmy; resztę progów monitoruje Stripe Tax.

---

## 1. Strategia rynkowa — gdzie sprzedajemy

Sprzedajemy **globalnie cyfrowo** (SaaS nie wymaga wysyłki), ale priorytety i lokalizacja idą za językami **EN / ES (castellano) / PL**.

| Tier | Rynki | Język UI | Waluta prezentacji | Priorytet |
|---|---|---|---|---|
| **T1 — rdzeń** | Polska, Hiszpania, Irlandia + globalny angielski | PL / ES / EN | PLN / EUR / USD | Launch |
| **T2 — reszta UE-27** | DE, FR, IT, NL, PT, BE, AT, i pozostałe | EN (+ES/PL gdzie pasuje) | EUR | Launch (VAT przez OSS) |
| **T3 — Europa poza UE** | UK, Szwajcaria, Norwegia | EN | GBP / EUR / USD | Faza 2 |
| **T4 — świat** | USA, Kanada, Australia, reszta | EN | USD | Faza 2 |

Technicznie Stripe + Stripe Tax obsłuży każdy kraj od razu — kwestia jest **podatkowa (gdzie mamy obowiązek rejestracji)**, nie techniczna. Zaczynamy od UE + globalny angielski, kolejne jurysdykcje włączamy, gdy Stripe Tax zasygnalizuje przekroczenie progu.

---

## 2. Logika podatkowa (jak Stripe ma liczyć)

### 2.1 B2C w UE (konsument)
VAT **wg kraju klienta**, stawka standardowa (usługi cyfrowe = brak stawek obniżonych). Ceny pokazujemy **brutto (tax-inclusive)** — wymóg ochrony konsumenta UE. Lokalizację klienta Stripe ustala na podstawie kraju karty/adresu IP/adresu rozliczeniowego (UE wymaga 2 niesprzecznych dowodów — Stripe to robi).

### 2.2 B2B w UE (firma z VAT-UE)
Jeśli klient poda **ważny numer VAT-UE**, stosujemy **reverse charge** (odwrotne obciążenie) — Stripe Tax automatycznie waliduje numer w VIES i zeruje VAT, oznaczając transakcję jako reverse charge. Cena netto.

### 2.3 Polska (kraj firmy)
Klient z PL → polski VAT **23%** zawsze (krajowa sprzedaż, nie OSS).

### 2.4 Poza UE
- **UK:** sprzedaż usług cyfrowych konsumentom w UK → rejestracja UK VAT (dla podmiotu spoza UK brak progu) i 20% VAT. Stripe Tax obsłuży po dodaniu rejestracji.
- **USA:** sales tax na SaaS różni się per stan; obowiązek dopiero po przekroczeniu **progów nexus** danego stanu. Stripe Tax monitoruje i alarmuje — rejestrujemy się stanowo dopiero gdy próg przekroczony.
- **Szwajcaria, Norwegia, Kanada, Australia:** własne progi rejestracji; Stripe Tax monitoruje.

➡️ **Zasada:** nie rejestrujemy się wszędzie z góry. Stripe Tax pilnuje progów i powiadamia; rejestrację dokłada się, gdy próg zostanie przekroczony.

---

## 3. Stawki VAT 2026 — tabela referencyjna (UE-27 + sąsiedzi)

Stawka **standardowa** (usługi cyfrowe). Źródło: Tax Foundation, stan na styczeń 2026.

| Kraj | Kod | VAT std. | Uwagi |
|---|---|---|---|
| Polska | PL | **23%** | Kraj firmy — sprzedaż krajowa, nie OSS |
| Hiszpania | ES | **21%** | Rynek T1 (castellano) |
| Irlandia | IE | 23% | Rynek T1 (EN) |
| Niemcy | DE | 19% | |
| Francja | FR | 20% | |
| Włochy | IT | 22% | |
| Niderlandy | NL | 21% | |
| Belgia | BE | 21% | |
| Austria | AT | 20% | |
| Portugalia | PT | 23% | |
| Luksemburg | LU | 17% | Najniższy w UE |
| Malta | MT | 18% | |
| Cypr | CY | 19% | |
| Grecja | GR | 24% | |
| Chorwacja | HR | 25% | |
| Słowenia | SI | 22% | |
| Słowacja | SK | 23% | podniesiony w 2025 |
| Czechy | CZ | 21% | |
| Węgry | HU | **27%** | Najwyższy w UE |
| Rumunia | RO | 21% | podniesiony z 19% (sie 2025) |
| Bułgaria | BG | 20% | |
| Litwa | LT | 21% | |
| Łotwa | LV | 21% | |
| Estonia | EE | 24% | podniesiony z 22% (lip 2025) |
| Finlandia | FI | 25.5% | |
| Szwecja | SE | 25% | |
| Dania | DK | 25% | |
| **Poza UE** | | | |
| Wielka Brytania | GB | 20% | osobna rejestracja UK VAT |
| Norwegia | NO | 25% | VOEC dla cyfrowych |
| Szwajcaria | CH | 8.1% | |

> Nie wpisujemy tych stawek na sztywno — **Stripe Tax aktualizuje je automatycznie**. Tabela służy do weryfikacji cen brutto i kontroli.

---

## 4. Konfiguracja Stripe — krok po kroku (dla agenta)

### Krok 1 — Konto i dane firmy
1. W **Settings → Business settings** ustaw pełne dane prawne podmiotu (nazwa, adres PL, NIP/VAT-UE). Te dane trafią na faktury.
2. Ustaw walutę domyślną konta (**EUR** rekomendowane jako bazowa dla UE; PLN jeśli rozliczenia krajowe).

### Krok 2 — Włącz Stripe Tax
1. **Settings → Tax** → włącz **Stripe Tax** (automatyczne naliczanie).
2. Ustaw **origin address** = adres firmy w Polsce.
3. Ustaw **default product tax category** = **„Software as a service (SaaS)" / „Electronically supplied services"** (kod podatkowy dla usług cyfrowych). Dzięki temu Stripe wie, że to usługa cyfrowa rozliczana wg kraju klienta.
4. Włącz **monitoring progów** (threshold monitoring) — Stripe będzie alarmować przy zbliżaniu się do progu rejestracji w nowej jurysdykcji.

### Krok 3 — Rejestracje podatkowe (Tax registrations)
1. Dodaj **Poland (domestic)** — VAT 23%.
2. Po przekroczeniu €10 000 transgranicznie (lub od startu, jeśli decyzja księgowego) dodaj rejestrację **EU OSS (Union scheme)** — wtedy Stripe nalicza VAT kraju klienta dla całej UE.
3. **UK, US, CH, NO itd.** dodawaj **dopiero po sygnale przekroczenia progu** od Stripe Tax.
> Dodanie rejestracji w Stripe = Stripe zaczyna pobierać podatek dla danej jurysdykcji. Nie dodawaj rejestracji, których realnie nie mamy.

### Krok 4 — Katalog produktów i cen (Products & Prices)
Utwórz produkty zgodne z `ENTITLEMENTS.md`:

| Produkt | Plany (Prices) | Tax behavior | Waluty |
|---|---|---|---|
| **TMC Studio Pro** | miesięczny + roczny | **inclusive** (brutto) dla UE B2C | EUR, PLN, USD, GBP |
| **TMC Studio Team** | miesięczny + roczny (per seat) | **inclusive** | EUR, PLN, USD, GBP |

1. Każdej cenie przypisz **tax behavior = inclusive** (cena zawiera VAT — wymóg B2C w UE). Od **29 kwietnia 2026** Stripe przetwarza subskrypcje wg ustawień podatkowych konta (wcześniej zawsze tax-excluded), więc inclusive zadziała poprawnie także dla odnowień.
2. Ustaw **multi-currency prices** — osobna cena na walutę (EUR/PLN/USD/GBP), żeby klient widział lokalną walutę.
3. Przypisz **tax code = SaaS** na poziomie produktu (dziedziczy z domyślnego, ale potwierdź).
4. Plan **Free** i **Guest** nie mają ceny w Stripe — to logika entitlements w aplikacji.

### Krok 5 — Checkout / Billing
1. [x] Integracja Checkout wysyła `automatic_tax.enabled = true`.
2. [x] Integracja Checkout wymaga pełnego adresu rozliczeniowego.
3. [x] Integracja Checkout włącza `tax_id_collection`; dla istniejącego Customer zapisuje nazwę i adres.
4. [x] Stripe Tax aktywne: origin PL, ceny tax-inclusive, kategoria `Electronically Supplied Services`, rejestracja Poland domestic i stawka 23% (2026-08-09).
5. [x] **Customer Portal**: anulowanie, metoda płatności, dane klienta i pobieranie faktur zweryfikowane LIVE 2026-08-11.
6. [x] **Zgoda konsumenta**: wymagany checkbox Stripe Checkout w EN/PL/ES obejmuje natychmiastowe rozpoczęcie świadczenia i utratę prawa odstąpienia. Stripe zapisuje akceptację Terms; sesja i subskrypcja zawierają wersję tekstu zgody w metadata.
7. [x] **Odzyskiwanie płatności**: aktywne maile o nieudanej płatności i wygasającej karcie, hostowany link 3DS oraz anulowanie subskrypcji po wyczerpaniu prób.
8. [x] **Waluta Checkout**: polska wersja wymusza PLN, a EN/ES USD, dzięki
   czemu kwota w Stripe jest zgodna z ceną prezentowaną na stronie niezależnie
   od heurystyki lokalizacyjnej i historii Customer.

### Krok 6 — Faktury (Invoicing)
1. [x] Automatyczna faktura dla subskrypcji wygenerowana i dostępna w Portalu.
2. [x] Numeracja konta działa; stopka przyszłych faktur zawiera pełne dane spółki, NIP, REGON, KRS i adres (2026-08-11).
3. [ ] Potwierdzić na drugim adresie klienta dostarczenie e-maila z fakturą po odnowieniu lub kolejnym kontrolowanym zakupie.

### Faktury i KSeF (stan na 2026-12-26)

Według właściciela (2026-12-26) spółka ma KSeF, a księgowa zaakceptowała sposób fakturowania. Sam zakres akceptacji nie jest spisany w repo.

| Sprzedaż | KSeF |
|---|---|
| Firma z polskim NIP | **obowiązkowo**; od 2027-01-01 bez wyjątku dla małych sprzedawców (limit 10 000 zł/mies. kończy się 2026-12-31) |
| Konsument (bez NIP) | nieobowiązkowo |
| Firma z zagranicy (odwrotne obciążenie) | zasady przekazania faktury potwierdza księgowa |

- Kary za błędy w KSeF odroczone do 2028-01-01 (ustawa podpisana 2026-12-16). Obowiązek wystawiania od 2027-01-01 obowiązuje.
- **Stripe nie wysyła faktur do KSeF**, a repo nie ma takiej integracji. Fakturę dla polskiej firmy trzeba wystawić w KSeF z systemu spółki, na podstawie płatności w Stripe (NIP zbiera Checkout przez `tax_id_collection`).
- Do ustalenia z księgową: dokument, który Stripe sam generuje dla subskrypcji, nie może działać jako druga faktura za tę samą sprzedaż.
- VAT UE B2C: próg 10 000 EUR (42 000 zł) i OSS bez zmiany kwoty w 2027. UK: sprzedawca spoza UK rejestruje się do VAT przy sprzedaży usług cyfrowych konsumentom, a Checkout nie blokuje dziś klientów z UK.

Źródła: [KSeF, ustawa o odroczeniu kar](https://kaszuby24.pl/ksef-bez-kar-w-2027-prezydent-podpisal-ustawe/) · [harmonogram KSeF](https://ksef-poradnik.pl/harmonogram-ksef-2026-2027/) · [GOV.UK, usługi cyfrowe](https://www.gov.uk/guidance/the-vat-rules-if-you-supply-digital-services-to-private-consumers)

### Krok 7 — Integracja z aplikacją (Supabase)
1. Skonfiguruj **webhooki** Stripe → endpoint aplikacji: `checkout.session.completed`, `customer.subscription.created/updated/deleted`, `invoice.paid`, `invoice.payment_failed`.
2. Na podstawie zdarzeń ustawiaj `subscriptionTier` użytkownika w Supabase (`free` / `pro` / `team`) — spójnie z `derivePlan()` w `entitlements.ts`.
3. Mapuj `price ID` → plan (Pro/Team) w configu.
4. [x] `past_due` zachowuje płatny dostęp podczas prób odzyskania płatności;
   downgrade do Free następuje po statusie `canceled` lub `unpaid`.
5. [x] Ponowienia webhooka odzyskują zdarzenia oznaczone `error` i osierocone
   `processing`, zachowując blokadę równoległego przetwarzania.
6. [x] Webhooki czytają okres subskrypcji z aktualnego kształtu API Stripe:
   najpierw `subscription.items.data[0].current_period_end`, potem starsze
   top-level/invoice fallbacki. Opłacona faktura subskrypcyjna wywołuje
   odświeżenie profilu, a downgrade do Free najpierw sprawdza, czy klient nie
   ma innej aktywnej albo trialowej subskrypcji.

### Krok 8 — Testy
1. Tryb **test mode**: zakup jako konsument PL (VAT 23% w cenie), konsument DE (19%), konsument ES (21%).
2. Zakup B2B z numerem VAT-UE → sprawdź **reverse charge** (VAT 0, oznaczenie na fakturze).
3. Sprawdź fakturę (dane, numeracja, stawka), webhook → poprawny `subscriptionTier` w Supabase.
4. Test anulowania przez Customer Portal i `payment_failed` → downgrade.

---

## 5. Prezentacja cen na stronie `/pricing`

- **Dla konsumentów UE: ceny brutto** (z VAT) — tak ustawiamy `inclusive`. Ta sama cena „na rękę" niezależnie od kraju; różni się tylko rozbicie VAT na fakturze.
- **B2B z VAT-UE:** po podaniu numeru cena netto (reverse charge).
- **Waluty:** PLN dla PL, EUR dla strefy euro/ES, GBP dla UK, USD globalnie. Selektor waluty lub auto-detekcja po kraju.
- **Omnibus:** przy promocjach pokazać najniższą cenę z 30 dni (patrz `SITE_ARCHITECTURE.md` §4.6).

---

## 6. Checklist dla agenta (kolejność)

- [x] Potwierdzony podmiot PL: SPORTPREDICTOR SP. Z O.O., czynny podatnik VAT
- [x] Dane prawne firmy i publiczna marka TMC Studio w Stripe
- [x] Stripe Tax: origin PL, kategoria usług elektronicznych, ceny brutto i monitoring progów
- [x] Rejestracja Poland domestic, VAT 23% od 2026-08-09
- [ ] OSS Union scheme wyłącznie po potwierdzeniu faktycznej rejestracji/decyzji księgowego
- [~] Produkty Pro + Team, ceny mies./rok, **tax behavior = inclusive**, tax code SaaS. LIVE PLN+USD gotowe; EUR/GBP pozostaja na kolejny etap lokalizacji cen.
- [ ] Checkout: automatic tax, billing address, collect + validate VAT ID (reverse charge)
- [x] Customer Portal: faktury, dane klienta i VAT ID, płatności, anulowanie na koniec okresu, linki prawne i powrót do aplikacji
- [x] Checkbox zgody na świadczenie + utrata prawa odstąpienia, zapis w Stripe i metadanych
- [x] Automatyczna faktura, numeracja i stopka z danymi prawnymi sprzedawcy
- [x] Webhook zakupowy → Supabase `subscriptionTier`; mapowanie LIVE price→plan
- [~] Polityka `payment_failed`, maile i logika `unpaid` skonfigurowane oraz pokryte testami jednostkowymi; pozostaje symulacja zdarzenia Stripe end-to-end bez obciazenia.
- [ ] Testy: B2C DE/ES, B2B reverse charge i anulowanie na koniec okresu
- [x] Test LIVE B2C PL: VAT, 3D Secure, faktura, webhook, aktywacja Pro i Portal

---

## 7. Do potwierdzenia z księgowym (nie agent)
1. Kraj rejestracji firmy i forma prawna.
2. Czy rejestrujemy OSS od startu, czy dopiero po €10 000.
3. Próg i moment rejestracji UK VAT.
4. Czy/kiedy monitorujemy progi nexus w USA.
5. Wymogi formalne polskiej faktury (numeracja, dane, JPK).

---

## Źródła
- [VAT Rates in Europe, 2026 — Tax Foundation](https://taxfoundation.org/data/all/eu/value-added-tax-vat-rates-europe/)
- [The One Stop Shop — European Commission](https://vat-one-stop-shop.ec.europa.eu/one-stop-shop_en)
- [What is EU VAT & VAT OSS? — Stripe](https://stripe.com/guides/introduction-to-eu-vat-and-european-vat-oss)
- [Stripe Tax](https://stripe.com/tax) · [Collect customer tax IDs — Stripe Docs](https://docs.stripe.com/tax/checkout/tax-ids) · [Tax codes & behavior — Stripe Docs](https://docs.stripe.com/tax/products-prices-tax-codes-tax-behavior)
