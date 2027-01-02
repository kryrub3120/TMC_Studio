# Projekt całej aplikacji

Jedno miejsce na wygląd TMC Studio i jego połączenie z Rondopedią i Throwinpedią. Nowy pomysł trafia najpierw
tutaj, dopiero potem do kodu.

- **Stały link:** https://claude.ai/artifact/RUfkP3GDB9qrk5P82Ep4gf (konto B). Nie twórz drugiej strony, aktualizuj tę.
- **Na innym koncie** link działa dopiero, gdy Krystian go udostępni. Bez tego otwórz `strona/index.html` w przeglądarce:
  to ta sama strona z tymi samymi obrazami.
- **Ekrany, uwagi, decyzje i różnice w ustaleniach:** [`ekrany.md`](ekrany.md).
- **Szczegóły do wdrożenia:** [film i druk](opisy/film.md), [konspekt](opisy/konspekt.md), [napisy](opisy/napisy.md),
  [X i cofanie](opisy/cofanie.md), [PDF i znak](opisy/pdf-znak.md), [telefon](opisy/telefon.md),
  [kliknięcia](opisy/klikniecia.md), [Social Media w adminie](opisy/social-media.md), [wydruk sesji, kosz i ikonki](opisy/wydruk-kosz.md),
  [drużyny, Team i Klub](opisy/druzyny.md), [przeglądanie sesji i linki](opisy/sesja.md),
  [strona główna](opisy/strona-glowna.md), [okna w jednym stylu](opisy/okna.md),
  [animacja na start i wprowadzenie](opisy/wprowadzenie.md).
  „Save image / PDF”, Udostępnij i lista linków: `docs/handoff/makiety/zapis-pdf/` (PR #399).

## Zasady

| Temat | Zasada |
| --- | --- |
| Boisko | Najważniejsze, zawsze całe widoczne. Lewe menu, górny pasek i dół mają stałe miejsca. |
| Kolory edytora | Ciemny: tło `#0B1220`, paski `#111B2E`, akcent `#2EE6A6`. Jasny: `#F6F8FC`, `#FFFFFF`, `#12CFA0`. Akcent = główna czynność, jeden zielony w całym edytorze (wybór koordynatora). |
| Kolory rodziny | Studio `#ACFA68` na ciemnym, `#3F7B0A` na jasnym; Rondopedia `#FF572C`; Throwinpedia `#235BEA`; Defensopedia `#7A3FF2`; tusz `#101D26`; papier `#FCFCF9`. |
| Czcionki | Inter: interfejs. Anton: tytuły i Podpis, wielkimi literami. Barlow Condensed 600/700: pozostałe napisy na boisku i numery. |
| Przyciski | Co najmniej 44 px. X i „← Nazwa”: 48 px, białe na `#2A3D60`, obwódka 1,5 px `#7F93B8`. |
| X | Zamyka panel, pasek albo okno nad boiskiem. Prawy górny róg, środek 34 px od prawej i 28 px od góry (telefon 30 i 28). |
| „← Nazwa” | Wraca z innego ekranu („← Tablica”, „← Pokaz”, „← Konto”). Ten sam róg co X, nigdy oba naraz. |
| Drzwi z nazwą | Wyjście z aplikacji do Rondopedii albo Throwinpedii. Z lewej, na telefonie w menu. |
| Wstecz | X, Esc i „wstecz” cofają jeden krok. Na samej tablicy „wstecz” pyta o wyjście, drzwi pytają tak samo (wybór koordynatora). Pytania mają „Anuluj”, bez X. |
| Okna (na stronie od 31.12, #500) | Wzór: logowanie. Róg 20 px, przyciski i pola 52 px, jeden zielony przycisk. Pytanie ma „Anuluj”, każde inne okno X w rogu ekranu. Szczegóły: [okna](opisy/okna.md). |
| Kliknięcia | Przyjęte przez Krystiana 26.12: 1 klik wybiera, 2 otwierają do pracy, prawy przycisk otwiera koło. Lista w `ekrany.md`. |
| Napisy | Trener: ciemny pasek `#0B1425` ze znacznikiem `#FFD60A`. Zawodnik: biały. Opis: granat bez znacznika. Druk: czarne na białym. |
| Pliki | Znak TMC i tmcstudio.app pod boiskiem, w każdym planie (znak 5,2%, adres 3,1% krótszego boku). Kształt pliku idzie za boiskiem. PDF: A4. |
| Droga z pedii | Ćwiczenie, „Edytuj w TMC Studio”, tablica z tym ćwiczeniem, wyjście prosto na stronę tego ćwiczenia. |

Reguły zachowania edytora są w [`EDITOR_RULES.md`](../EDITOR_RULES.md). Gdy się różnią, wygrywa nowsza decyzja Krystiana.
Różnicę dopisz do `sprzecznosci`, nie rozstrzygaj jej po cichu.

## Jak aktualizować

1. **Uwaga Krystiana:** dopisz ją do `uwagi` w `strona/dane.js` z kolejnym numerem i podnieś `nastepnyNr`.
2. **Projekt (Opus):** zmień ekran, obraz makiety daj do `cel`, stan `propozycja`.
3. **Krystian akceptuje:** stan `robota`. Kod robi osobny wątek na Sonnecie, numer PR dopisz do `pr`.
4. **Po scaleniu i sprawdzeniu tmcstudio.app:** nowy zrzut w `dzis`, usuń `cel` i `brak`, stan `strona`.
5. Zmień `stanNa`. Po zmianie obrazów: `python3 docs/projekt/strona/wymiary.py`. Zawsze: `node docs/projekt/generuj.mjs`
   (sprawdza też, czy niczego nie brakuje).
6. Zaktualizuj stronę pod stałym linkiem: tylko zmienione pliki, to samo `slug`
   `c63849f4-ba50-4d78-9cb8-af2c8a81f5f0` i aktualna `base_version`. Na innym koncie powstanie nowy link: wpisz go wyżej.
7. Wypchnij zmianę w małym PR `docs(projekt): …`.

Obrazy: WebP, do 1440 px szerokości, nazwa `<ekran>-pc`, `-ipad` albo `-tel`, makieta z przedrostkiem `c-`.
Repo jest publiczne: na zrzutach tylko przykładowe dane, bez prawdziwych klubów, nazwisk, adresów i ćwiczeń Premium.

## Czego tu nie ma

- Zrzuty pedii pochodzą z kodu w `apps/rondo` i `apps/auty` z przykładowymi ćwiczeniami, nie z żywych stron.
- Defensopedia i sklep nie są jeszcze częścią projektu. Z panelu administratora jest tylko dział „Social Media”.
- Zrzuty są z Chromium. Safari i fizyczne urządzenia nie były sprawdzane.
