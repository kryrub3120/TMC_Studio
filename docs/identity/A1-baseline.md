# UWAGA — GOŚĆ TRACI OSTATNIĄ NIEZAPISANĄ ZMIANĘ PRZED AUTOZAPISEM

W kroku 2 po przejściu do importu zostają **2 z 3 elementów**. Dotyczy obu bibliotek, darmowych ćwiczeń i Premium. Zwykłe odświeżenie bez importu daje ten sam wynik. Ostatnia pełna kopia lokalna pozostaje nienaruszona. Wstrzymać nowe skróty importu dla gości do decyzji w G1.

## A1 · stan odniesienia z 18 grudnia 2026

Baza `origin/main` — `d7486720d17edbe09c0e0a6d6464764b59621c3a`. Osobny worktree, Node 22.15.0, pnpm 9.15.0, instalacja z zamrożonym lockfile. Zakres obejmuje dwa pliki testowe, raport i PNG. Kod aplikacji, limity, integracje i wzorce regresji pozostają bez zmian.

### Studio i izolacja motywu

[public-to-board.spec.ts](../../e2e/public-to-board.spec.ts) — bezpośrednio oraz po kliknięciu CTA z `/`, `/pricing` i `/privacy` na `/board` otrzymano identyczny stan.

| Element | Klasy | style.colorScheme |
| --- | --- | --- |
| html | dark | pusty ciąg |
| body | bg-white text-slate-950 font-sans antialiased | pusty ciąg |

Canvas i narzędzia zawodników oraz strzałek są widoczne. Wstecz przywraca H1 landingu bez błędów konsoli i wyjątków strony. Wejście bezpośrednie nie pobiera innych fontów niż Inter, brak `.tmc-public`. Test dołącza do wyniku Playwright `direct-board.json` z klasami i URL fontów. **A1-1 nie wystąpił** w tym buildzie. Na starcie body nie ma klas `bg-surface` ani `text-text`, które usuwa hook. Nie ma podstaw do oznaczenia testu jako zawodzącego.

### Zrzuty

[Galeria PNG](baseline/) obejmuje 60 plików w PR, po 10 widoków × PL/EN/ES × 390/1440 px. Kolejne 60 PNG (320/768 px) jest wyłącznie lokalnie w `/Users/krystianrubajczyk/Documents/PROGRAMOWANIE/tmc-a1/docs/identity/baseline/`. Sprawdzono szerokości 120 plików. Nazwa ma format `<site>-<strona>-<lang>-<px>.png`.

| Serwis | Widoki przykładowe PL | Trasy PL |
| --- | --- | --- |
| Studio | [start](baseline/studio-start-pl-390.png), [cennik](baseline/studio-pricing-pl-390.png), [tablica](baseline/studio-board-pl-1440.png) | /pl/, /pl/pricing, /board |
| Rondopedia | [start](baseline/rondopedia-start-pl-390.png), [biblioteka](baseline/rondopedia-biblioteka-pl-1440.png), [karta](baseline/rondopedia-karta-pl-390.png) | /pl/, /pl/ronda/, /pl/ronda/dziadek-4v2/ |
| Throwinpedia | [start](baseline/throwinpedia-start-pl-390.png), [strefa](baseline/throwinpedia-strefa-pl-1440.png), [karta](baseline/throwinpedia-karta-pl-390.png) | /pl/, /pl/strefy/wysoka/, /pl/auty/dziadek-4v2/ |
| Sklep | [start](baseline/sklep-start-pl-1440.png) | /pl/ |

Playwright Chromium 160.0.8195.19, pełna strona, wysokość okna 844 px przy 320/390 i 900 px przy 768/1440. Zapisana odmowa analityki, pominięty samouczek, zatrzymane animacje, załadowane fonty. EN ma ścieżkę bez prefiksu, ES używa /es/, język tablicy ustawia `tmc-language`. Studio działało z Vite preview. Pozostałe aplikacje korzystały z prerenderu `node e2e/site-a11y/build.mjs`, bo zwykły build bez Supabase nie generuje kart. Kody R-001 i A-001 oraz nietypowy slug karty autu pochodzą z danych testowych repo. To lokalny zapis wyglądu z main, bez weryfikacji produkcji ani fizycznego telefonu.

### Pomiary

Mediany pięciu zimnych wejść na trasę. Google Chrome 159.0.8154.108 headless, EN, 1440 × 900, ten sam Mac, localhost, Vite preview ze zwykłego builda bez danych Supabase. Dla każdej próby nowy kontekst i wyłączony cache HTTP, bez ograniczeń CPU i sieci. Odmowa analityki i pominięty samouczek. Obserwacja do 2 s po załadowaniu strony i fontów. LCP to ostatni wpis PerformanceObserver, CLS to największe okno przesunięć bez niedawnej interakcji. Transfer to suma CDP Network.loadingFinished.encodedDataLength według typów Font i Script. W tle działały kontrole repo, więc czasów lokalnych nie należy przenosić na produkcję.

| Trasa | LCP (ms) | CLS | Fonty (B) | JS (B) | Pięć próbek LCP (ms) |
| --- | ---: | ---: | ---: | ---: | --- |
| Studio / | 340 | 0,003204 | 133 131 | 294 437 | 276, 304, 340, 488, 956 |
| Studio /board | 384 | 0,000094 | 48 296 | 523 047 | 912, 312, 400, 320, 384 |
| Rondopedia / | 68 | 0,000357 | 48 688 | 165 908 | 76, 80, 64, 68, 64 |
| Throwinpedia / | 80 | 0,023399 | 48 688 | 166 138 | 80, 84, 72, 84, 72 |

Dodatkowa seria na prerenderze użytym do zrzutów bibliotek (Chromium 160, lokalny serwer statyczny, po 5 prób) dała medianę CLS **0,137789 dla Rondopedii**, powyżej 0,1, i 0,023399 dla Throwinpedii. Przed R1 warto sprawdzić Rondopedię z treścią. Serie różniły się też przeglądarką i serwerem, więc nie da się przypisać różnicy samym danym.

### Polecenia z §5 na bazie

| Polecenie | Wynik |
| --- | --- |
| `pnpm test` | 444 zaliczone w 51 plikach, Turbo 15/15 z cache |
| `pnpm test:functions` | 271 zaliczonych w 17 plikach |
| `pnpm typecheck` | 19/19 zadań, cache |
| `pnpm build` | 11/11 zadań, 9 z cache |
| `pnpm lint` | 15/15 zadań z cache, 0 błędów, 116 ostrzeżeń |
| `pnpm check:bundle-secrets` | 0 wykrytych sekretów w apps/web/dist |
| `pnpm exec playwright test -c e2e/site-kit.config.ts` | 6 zaliczonych |
| `pnpm e2e` | **78 zaliczonych, 2 błędy, 1 pominięty** (production-smoke) |
| `pnpm exec playwright test -c e2e/content-mobile` | 6 zaliczonych, 6 pominiętych |
| `pnpm e2e:site-checkout` | 6 zaliczonych |
| `pnpm e2e:site-a11y` | 27 zaliczonych |
| `pnpm e2e:sites` | 9 zaliczonych |
| `pnpm check:lighthouse --threshold=95` | 9/9 stron, SEO i dostępność po 100 w PL/EN/ES |

W `animation-steps.spec.ts:129` i `save-integrity.spec.ts:52` helper `clearBoard` po 10 s nadal widział 22 elementy zamiast 0. Oba przypadki zatrzymały się na przygotowaniu tablicy. Powtórka tylko tych dwóch testów z tym samym buildem na porcie 3981 dała 2/2. Pełny przebieg pozostaje czerwony.

## G1 · import gościa

[guest-import.spec.ts](../../e2e/guest-import.spec.ts) — każdy wariant uruchamia się w osobnym kontekście. Testy otwierają ścieżki z kart, z lokalnym adresem Studio. Odpowiedzi PostgREST są symulowane jak w `content-import.spec.ts`. W Premium brak wiersza treści symuluje odmowę RLS. Test sprawdza reakcję aplikacji, bez oceny polityk serwera.

| Profil | Rondopedia R-001 | Throwinpedia A-001 | Premium R-002 i A-002 | Po anulowaniu / odświeżeniu |
| --- | --- | --- | --- | --- |
| Świeży gość | limit 1/1 | limit 1/1 | obie odmowy | brak lokalnego dokumentu przed i po, brak projektu w devCloud |
| Gość z własnym projektem | limit 1/1 | limit 1/1 | obie odmowy | identyczna pełna kopia dwóch kroków po autozapisie, niezapisana zmiana przepada |
| Free | import i ponowne otwarcie | import i ponowne otwarcie | obie odmowy | brak lokalnego dokumentu, po sukcesie dokładnie jedno ćwiczenie w devCloud, po odmowie zero |

Wykorzystano `test` z `e2e/fixtures.ts`. Helper `devLogin` obsługuje przycisk dostępny w DEV. Dla builda preview test ustawia odpowiadającą mu sesję Free z `useAuthStore.devLogin`. U gościa klucz devCloud pozwala klientowi treści użyć lokalnego adresu API bez sesji uwierzytelnionej. Po udanym imporcie Free nie ma przycisku anulowania. Natychmiastowe odświeżenie pokazuje Untitled Board. Z biblioteki można ponownie otworzyć zachowane ćwiczenie z właściwą treścią. Po odmowie Premium pojawia się komunikat bez modalu do zamknięcia.

### Reprodukcja limitu świeżego gościa

1. Otworzyć nowy kontekst bez sesji i bez `tmc-studio-board`, z danymi testowymi jak w specu.
2. Jako pierwszą stronę otworzyć `/import/drill/r-001?lang=pl&utm_source=rondopedia.com` albo `/import/drill/a-001?lang=pl&utm_source=throwinpedia.com`.
3. Zamiast ćwiczenia pojawia się „Osiągnięto limit trybu Guest” i „1 / 1”. Zamknąć X i odświeżyć. Projekt nie powstaje.

Świeża tablica demo ma 22 elementy. W `useProjectsController.createProject` gość ma już jeden projekt, jeśli są elementy lub więcej niż jeden krok. Odtworzono obserwację z ada913e. Do decyzji pozostaje sposób traktowania demo.

### Reprodukcja utraty edycji

1. Wyczyścić demo, dodać zawodnika w kroku 1. Dodać krok 2 i piłkę. Bez ręcznego zapisu poczekać na lokalną kopię z liczbami elementów [1, 2].
2. Dodać zawodnika w kroku 2. UI pokazuje [1, 3]. Przed upływem 2 s od edycji przejść w tej samej karcie pod jeden z adresów importu lub wykonać zwykłe odświeżenie.
3. Po zamknięciu limitu lub odmowie Premium oraz po kolejnym odświeżeniu wraca [1, 2]. Kontrola bez importu daje ten sam wynik. Krok 1 i dwa wcześniejsze elementy kroku 2 są zachowane. Problem występuje przy opuszczeniu strony przed autozapisem. Brak dowodu na nadpisanie zapisanej kopii przez import.

### Wynik nowych testów

`pnpm e2e public-to-board.spec.ts guest-import.spec.ts` — 22 przypadki, 15 zwykłych zaliczeń i 7 oczekiwanych niepowodzeń oznaczonych `test.fail()`. Dwa dotyczą limitu świeżego gościa, cztery utraty edycji przy imporcie, jedno utraty po odświeżeniu bez importu. Playwright raportuje 22 zaliczone zgodnie z oczekiwaniami. Oznaczenie następuje dopiero po sprawdzeniu warunków reprodukcji. Usunąć je w PR z odpowiednimi poprawkami.

### Poprawka G1 (18 grudnia 2026, wieczór)

- Świeży gość: limit liczy lokalny dokument (`hasLocalStorageDocument()`) albo niezapisaną zmianę, a nie elementy demo. Blokada tylko przy `hard-block`, więc 0 / 1 przepuszcza import. Zaimportowane ćwiczenie trafia do kopii lokalnej przez autozapis.
- Zamknięcie lub opuszczenie karty (`pagehide`, `visibilitychange` → hidden) zapisuje kopię lokalną od razu (`flushLocalSave`). Zegar autozapisu do chmury zostaje bez zmian.
- Oznaczenia `test.fail()` usunięte; 22/22 w `guest-import.spec.ts` i `public-to-board.spec.ts`.
