# Zryw + Razem — plan wdrożenia na trzech stronach

Stan na 18.12.2026. Krystian wybrał kierunek wizualny. Dokument jest planem pracy. Żadna pozycja poniżej nie oznacza wdrożenia. Krystian scala każdy PR do `main` po zielonym CI. Claude koordynuje kolejkę i sprawdza zamknięcie wcześniejszych P0 z checklisty launchu.

## 1. Co dokładnie przenosimy

Wzorzec to [rewizja ada913e](https://github.com/kryrub3120/TMC_Studio/tree/ada913e33b9d9436c13a8126b72a9469d3860382/scripts/design) z [PR #124](https://github.com/kryrub3120/TMC_Studio/pull/124), wariant `brand=6`. Odtwarzanie w README tej rewizji, w sekcji „Zryw + Razem”. Archiwizujemy zrzuty 1440 i 390 px obu bibliotek, ich kart i strony Studio. Przy porównaniach używamy tych samych danych, języka i stanu cookies.

| Produkt | Znak i akcent | Najważniejsze zadanie |
| --- | --- | --- |
| Rondopedia | Krąg graczy, #FF572C | Znaleźć rondo dla swojej grupy, przejrzeć kartę i wrócić do wyników |
| Throwinpedia | Wyrzut piłki, #235BEA | Wybrać strefę, odtworzyć schemat i odnaleźć role oraz sygnał |
| TMC Studio | Postać w ruchu, #ACFA68 na #101D26 | Obejrzeć akcję 4–3–3 i wejść do dotychczasowej tablicy |

Nagłówki marketingowe mają zwarte wersaliki jak w Razem. Prototyp używa Impact, podpis znaków używa Avenir Next Condensed Heavy Italic. Inter zostaje w opisach, formularzach i przyciskach. Zachować polskie i hiszpańskie znaki. Kolory dotyczą marki, nie zmieniają murawy, drużyn ani eksportu użytkownika. Na jasnym tle użyć ciemniejszego wariantu koloru tekstu zgodnie z kontrastem.

**Nie scalać kolejno #121–124.** #124 zawiera cztery commity od wspólnej bazy df33d31. Pierwszy zmienia też kod aplikacji i zachowanie filtrów. Wybrany wariant jest lokalną nakładką. Każdy produkcyjny PR startuje z aktualnego `origin/main` po scaleniu zależności. Nie przenosić całych commitów. Po odbiorze zachować odnośnik do rewizji i zaproponować właścicielowi zamknięcie zastąpionych szkiców bez scalenia.

Do produkcji przenosimy zaakceptowane SVG, wartości stylów i semantyczne komponenty. Wykluczamy serwer podglądu, konto demonstracyjne, przykładowe indeksy, `?brand`, podmianę napisów przez CSS, style wstrzykiwane w przeglądarce i globalne selektory prototypu. Testy mają sprawdzać prawdziwy build bez serwera na portach 4650–4653.

## 2. Granice bezpieczeństwa

- W Studio zakres obejmuje powierzchnie publiczne z [PublicRoutes.tsx](../apps/web/src/app/PublicRoutes.tsx). Własny kontener publiczny i klasy lokalne. Bez nadpisywania `:root`, `.dark`, `body`, `button`, `h1`, wspólnego motywu lub domyślnych tokenów dla wszystkich aplikacji. Szczególnie sprawdzić przejście klientowe landing → tablica → wstecz.
- Chronimy `packages/core`, `packages/board`, `packages/board-svg`, `packages/presets`, stan i hooki edytora, AppShell, canvas, orientację, skróty, historię, animacje, zapis, synchronizację, modele danych, migracje i eksport. Brak zmian auth, limitów, Stripe, Supabase, funkcji Netlify i konfiguracji wdrożeń. Osobno planować aktualizacje Konva i Tailwind.
- Przy zmianie logotypu sprawdzić także faviconę widoczną w karcie edytora. Jeżeli ma pozostać bez zmian, przypiąć ikonę tylko do publicznych dokumentów. W pakietach współdzielonych użyć jawnego włączenia dla konkretnej aplikacji. Sklep pozostaje wizualnie bez zmian.
- Bez zmian adresów, nazw zdarzeń, zgód, canonical, hreflang, treści strukturalnych i granicy danych Premium. Wydruk A4 oraz materiały eksportowane weryfikować poza stylami ekranowymi. Wykryte odstępstwo zgłosić osobno. Nie rozszerzać samodzielnie zakresu PR.

## 3. Kolejka zadań

Każdy identyfikator to osobne zadanie. Zmiany w repo mają osobną gałąź i PR z Conventional Commits. Przeglądy bez zmian trafiają do opisu odpowiedniego PR. Claude prowadzi status przez identyfikator, link do PR, SHA bazowe, wynik kontroli i decyzję właściciela.

| ID i wykonawca | Zależność | Zakres i wynik odbioru |
| --- | --- | --- |
| A0 · Claude | Start | Sprawdzić aktualny main, P0, nakładanie się otwartych PR i listę tras. Zarejestrować decyzję w centrali lub poprosić o wpis w PR. Zamrozić wzorzec z #124. |
| A1 · Codex | A0 | Na czystym main zapisać zrzuty, pomiary, stan testów i odtworzyć test gościa G1. Dodać testy przejścia między stronami publicznymi i edytorem. PR wyłącznie testowy, bez poprawek działania. |
| A2 · VS Code | A0, równolegle z A1 | Przygotować 3 symbole SVG z funkcji symbol w identity.mjs. Sprawdzić 16/24/32/48 px, oba tła i faviconę. Dostarczyć pliki źródłowe w brand/ i podgląd. Bez podpinania do aplikacji. |
| A3 · Claude | A1, A2 | Zatwierdzić źródło i warunki użycia fontów. Sprawdzić nazwę marki przy braku fontu. Jeśli brak praw do dystrybucji Impact lub Avenir, przedstawić porównanie dostępnego odpowiednika z wzorcem i uzyskać akceptację. Przygotować lokalne style i znaki z jawnym włączeniem, bez nowych usług i globalnych skutków. Opisać je w DESIGN_SYSTEM.md i BRAND_ASSETS.md. |
| R1 · Codex | A3 | Pilot w apps/rondo. Podłączyć nagłówek, stopkę, ikonę, RondoHome, RondoLibrary, RondoCard i kolekcje. Sprawdzić blog, Premium, login, konto, plan, 404 i druk. Zachować dotychczasowy mechanizm filtrowania i linków. |
| R2 · Codex | R1 po odbiorze | Usprawnienia UX osobno. Na telefonie liczba graczy i szybki dostęp do pozostałych filtrów. Na komputerze wyróżnione darmowe rondo zgodne z wynikami. Przy braku dopasowania nie pokazywać innego ćwiczenia jako wyniku. Sprawdzić powrót, sortowanie, reset, puste dane i błąd sieci. Nowy skrót bezpośredniego importu zależy od G1. |
| T1 · Codex | Odbiór R1 i R2 | W apps/auty podłączyć ten sam system do ThrowinHome, ZoneMap, ThrowinZone, ThrowinCard i pozostałych stron biblioteki. Sprawdzić strefy, sygnały, role, plan meczowy, wydruk i strony konta. Bez zmian geometrii mapy. |
| T2 · Codex | T1 po odbiorze | Uporządkować filtry i odsyłacze do stref. Sprawdzić cztery strefy, odznaczenie, historię URL, obsługę klawiaturą, odtwarzanie, pauzę i wybór kroku. Oddzielić przycisk filtrujący od linku otwierającego podstronę. |
| S1 · Codex | Odbiór obu bibliotek i A1 | W apps/web/src/pages tylko publiczny nagłówek, stopka, LandingPage, PublicPageShell, PricingPage, GrowthPage, strony pomocy i prawne. Sprawdzić rzeczywiste użycie wspólnych komponentów. Przycisk otwiera tę samą trasę /board. Przejść pełną matrycę Studio. |
| S2 · Codex | S1 po odbiorze | Demonstracja 4–3–3 z istniejącego lekkiego SVG. Ręczne fazy, odtwarzanie na żądanie, pauza, wyczyszczenie timera po wyjściu, ograniczony ruch. Nie ładować edytora ani tworzyć projektu przy oglądaniu demonstracji. |
| Q · VS Code | Przy każdym R/T/S przed scaleniem | Sprawdzić PL/EN/ES, obcięcia tekstu, widoczny fokus, etykiety, kontrast i odstępy. Zgłosić usterki z adresem i szerokością. Drobne poprawki w oddzielnym PR po zwolnieniu plików przez Codexa. Nowe teksty we wszystkich trzech słownikach zgodnie z CLAUDE.md. |
| W · Claude + Krystian | Po każdym PR aplikacyjnym | Claude porównuje diff, dowody i wynik CI. Krystian podejmuje decyzję o merge. Po deployu Codex weryfikuje produkcję. Dopiero po odbiorze przejść do następnego wdrożenia. |

Nie edytować równolegle tych samych plików. Claude odpowiada za wspólne pakiety, Codex za integrację i testy, VS Code za zasoby, copy i detale. Jeżeli zadanie aplikacyjne wymaga zmiany pakietu wspólnego, wydzielić tę zmianę dla Claude’a. Zmiany zachowania opisać w [WORKFLOWS.md](content-sites/WORKFLOWS.md) w tym samym PR. Przy wydaniu uzupełnić wersję, CHANGELOG i checklistę.

## 4. G1 — import gościa jako osobny tor

W lokalnym podglądzie po otwarciu darmowego ćwiczenia przez gościa pojawił się limit 1/1. Profil testowy Free przeszedł import. To obserwacja z demonstracji, do potwierdzenia na main. Nie uznawać zielonego testu Free za wynik dla gościa.

1. Codex sprawdza w osobnych kontekstach przeglądarki oba źródła i trzy stany użytkownika. Świeży gość, gość z własnym niezapisanym wieloetapowym projektem, konto Free. Korzystać z danych testowych.
2. Dla świeżego gościa oczekiwany jest import darmowego ćwiczenia zgodnie z WORKFLOWS. Dla istniejącej pracy obowiązuje ochrona danych i dotychczasowe limity. Porównać zawartość przed próbą, po anulowaniu i po odświeżeniu. Sprawdzić też odmowę Premium.
3. Jeżeli problem się potwierdzi, zapisać osobną reprodukcję i test zawodzący przed poprawką. Claude ocenia ścieżkę AppShell → useProjectsController oraz decyzję produktową. Naprawa wymaga osobnego zakresu. Nie kasować lokalnego stanu, nie zmieniać limitów, nie nadpisywać projektu.
4. Blokada dotyczy nowego bezpośredniego importu i komunikatów obiecujących gościowi tę ścieżkę. Zachować dotychczasowe linki do czasu weryfikacji. Jeśli zmiana względem main powoduje utratę danych, wstrzymać cały dotknięty PR.

## 5. Kryteria odbioru i dowody

| Kontrola | Co przekazać |
| --- | --- |
| Układ | Przed/po dla 320, 390, 768 i 1440 px, PL/EN/ES, z banerem zgody i po jego zamknięciu. Sprawdzić pion i poziom, powiększenie 200%, klawiaturę, prawdziwy telefon przed wydaniem. Brak poziomego przewijania i zasłoniętych akcji. |
| Biblioteki | Ten sam zestaw testowy na main i PR, stan ładowania, brak wyników, awaria, dostęp za darmo i Premium, zapisane, plany, druk. Nie publikować danych testowych. Sklep i jego checkout sprawdzić na testowych scenariuszach CI. |
| Studio | Wejście bezpośrednie i przez landing, odświeżenie, cofnięcie i zmiana języka. Na kopii testowej sprawdzić obie orientacje, gracza, strzałkę, cofnięcie i ponowienie, krok 2 z 3, odtwarzanie, zapis lokalny i chmurowy w środowisku testowym, ponowne otwarcie i eksport. Krok 1 i 3 bez zmian. Porównać motyw, fonty, wymiary narzędzi i canvas z main. |
| Szybkość | Ten sam sprzęt, Chrome i profil sieci. Mediana 5 zimnych wejść na stronę główną i /board. Porównać LCP, CLS, transfer fontów i JS. Proponowane progi do wyjaśnienia przed merge to pogorszenie mediany LCP o ponad 10%, CLS powyżej 0,1 lub nowy zasób marketingowy ładowany przy bezpośrednim starcie /board. |
| Ślad w PR | SHA, zakres plików, adres Preview, zrzuty, testy z wynikami, różnice względem main, znane ograniczenia, poprzedni dobry deploy i instrukcja cofnięcia. Nie aktualizować wzorców regresji bez wyjaśnienia różnic. |

Polecenia bazowe z repo, uruchamiane z katalogu głównego przed przekazaniem do scalenia.

```sh
pnpm test
pnpm test:functions
pnpm typecheck
pnpm build
pnpm lint
pnpm check:bundle-secrets
```

Scenariusze CI dla zmian wizualnych i integracji. Szczególnie ważne dla Studio są save-integrity, animation-steps, steps-operations, responsive, routing, tactical-board i content-import. Pełny przebieg CI nadal obowiązuje.

```sh
pnpm exec playwright test -c e2e/site-kit.config.ts
pnpm e2e
pnpm exec playwright test -c e2e/content-mobile
pnpm e2e:site-checkout
pnpm e2e:site-a11y
pnpm e2e:sites
pnpm check:lighthouse --threshold=95
```

Ostatnie polecenie sprawdza SEO i dostępność obu bibliotek oraz sklepu po buildzie. Nie mierzy szybkości ani Studio. Dla produkcyjnego wydania Studio obowiązuje [checklista WWW](WEB_LAUNCH_CHECKLIST.md) z `pnpm build:production`. Testy podglądu stanowią dodatkowy dowód. Weryfikacji działania na produkcji nie zastępują.

## 6. Wydanie i cofnięcie

1. Przed merge Claude zapisuje identyfikatory poprzednich dobrych wdrożeń Netlify dla wszystkich witryn objętych buildem. Krystian sprawdza Preview i zielone CI. Scalać pojedynczo, bez równoległego wydania innych zmian na tej samej witrynie.
2. Po wdrożeniu Codex sprawdza [Production smoke test](../.github/workflows/production-smoke.yml), w tym Production smoke, Content sites smoke i Premium content guard. Lighthouse produkcyjny działa według harmonogramu lub na żądanie. Sprawdzić także strony ręcznie i porównać błędy Sentry, zwłaszcza zapisu. Zanotować wynik po wdrożeniu i po 24 godzinach.
3. Jeżeli wystąpi nowy błąd zapisu, utrata pracy, awaria tablicy, ujawnienie Premium lub niedziałające logowanie, wstrzymać kolejne scalenia. Krystian decyduje o przywróceniu ostatniego dobrego deployu dotkniętej witryny. Przy zmianach wspólnych sprawdzić także pozostałe witryny. Nie czyścić danych użytkowników.
4. Codex przygotowuje osobny PR odwracający wadliwą zmianę na main zgodnie ze sposobem jej scalenia. Po odtworzeniu przeprowadzić ponownie smoke i scenariusz awarii. Claude zamyka incydent po potwierdzeniu zgodności źródeł z wdrożeniem.

## 7. Pierwsze przekazanie zadań

- **Claude** — zacznij od A0. Zwróć listę zależności, granice wspólnych stylów i decyzję dotyczącą fontów. Nie scalaj szkiców.
- **Codex** — po A0 wykonaj A1 i G1 na czystym main. Dostarcz testy, bazowe zrzuty oraz wynik dla każdego profilu. Bez zmian kodu produkcyjnego.
- **VS Code** — po A0 wykonaj A2. Pobierz zatwierdzone symbole z rewizji ada913e. Dołącz porównanie na jasnym i ciemnym tle. Nie zmieniaj komponentów.
