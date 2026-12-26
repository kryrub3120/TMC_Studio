> Opis przyjętej makiety. Gdy różni się od [zasad projektu](../README.md) albo tabeli różnic w [ekranach](../ekrany.md), wygrywają one.

# PDF-y i znak TMC Studio: wdrożenie (Sonnet)
Makieta: https://claude.ai/artifact/6kxA4tuXynRHBvjEpVEEkx (źródło `strona/index.html`, składa ją `zrodla/gen.py`; to wzór wyglądu, nie kod do wklejenia). Przykładowe pliki: `pliki/`.
Status: zaakceptowane przez Krystiana 25.12.2026, 23:56 („Tak, wdrażamy całość”). Podgląd przed scaleniem. Kod aplikacji bez zmian. Sprawdzane na main 0c26487, 25.12.2026.
Żądanie Krystiana (25.12, 23:35): znak TMC Studio i adres strony zawsze, także na zwykłym obrazku; dopracować układy PDF-ów.

## Stan dziś
| plik | znak | skąd |
| --- | --- | --- |
| PNG, wszystkie kroki PNG, JPG, GIF z tablicy | jest | `markedBoard` w `utils/exportUtils.ts` |
| Film, GIF i obraz z pokazu | jest | `ShowRenderer`, `mark: true` w `ShowHost.tsx` |
| PDF tablicy, SVG | brak | `useExportController.ts` używa `boardCanvas` zamiast `markedBoard` |
| PDF konspektu | brak | `utils/sessionPdf.ts` |
| PDF ćwiczenia i „Drukuj” (`window.print`) ćwiczenia oraz konspektu | brak | `app/coaching/CoachingWorkspace.tsx` |
- Sprawdzone na plikach z aplikacji: PNG, GIF, PDF tablicy, SVG, PDF ćwiczenia i konspektu. JPG tylko z kodu. PNG i GIF z planu Free i Pro są identyczne co do bajtu, więc znak nie zależy od planu.
- Cennik, FAQ i decyzja z 22.12.2026 (`docs/SITE_ARCHITECTURE.md` §7.4) mówią: znak w każdym planie. Oferty nie zmieniać.
- Nieaktualne dokumenty do poprawy: `docs/FEATURE_SPEC.md` („Pro has none”), `docs/WEBSITE_LAUNCH_PLAN.md` („znika w Pro”). `marketing/01_PROGRAM_AMBASADORSKI.md` i `00_PLAN_GTM.md` obiecują ambasadorom Pro bez znaku: tekst zmienić dopiero po decyzji Krystiana.

## Znak
- Jedna funkcja rysuje znak wszędzie (dziś `stage/drawMark.ts`): postać, „TMC STUDIO”, `tmcstudio.app`. Bez ustawienia do wyłączenia.
- Miejsce w obrazie, filmie, GIF-ie i SVG: pas pod boiskiem z `film.md`. Poziom i kwadrat: po prawej, w linii z podpisem. Pion: pod podpisem, od lewej linii. Nigdy na liniach.
- Wielkość: postać 5,2% krótszego boku pliku (dziś 4,75%), adres 3,1% (dziś 2,2%). Pełne krycie zamiast 78%.
- PR „kadr” (gałąź claude/project-thread-z797dm) dodaje do `drawMark` opcjonalną pozycję i `markWidth`. Wielkość zmieniać w `markSize`, wtedy pas w plikach dopasuje się sam. Sprawdzić, czy jest już scalony.
- Kolory na trawie: jak dziś, litery białe. Na białym: postać #17803f i #0e8f86, litery #0b1425. Czarno-białe: wszystko #0b1425. Jasność liczyć z pokazanego boiska (`isLightPitch`), także dla niebieskich i innych boisk.
- Obraz z tablicy (PNG/JPG/SVG) dostaje ten sam kadr co film: tło w kolorze boiska aż do brzegu. Koniec przezroczystego marginesu, w którym giną białe bramki.
- W PDF-ach znak jest wektorem, a całość linkiem do https://tmcstudio.app (`pdf.link`).

## Wspólne dla PDF-ów
- A4, prawdziwy tekst, nie zrzut strony. Na każdej stronie stopka: znak z adresem po lewej, „1 / 2” po prawej, także przy jednej stronie. Treść nigdy nie wchodzi na stopkę.
- Herb i nazwa klubu u góry po prawej. Bez herbu zostaje nazwa, bez klubu nic (tarcza w makiecie to tylko miejsce).
- „Kolor” i „Do druku” jak w `film.md`, ten sam zapamiętany wybór. Konspekt i ćwiczenie startują od „Kolor”, PDF tablicy od „Do druku”.
- `packages/board-svg` rysuje dziś zawsze zielone pasy i białe linie, bez względu na `pitchSettings`. Musi brać kolory boiska, inaczej nie da się zrobić „Do druku” ani innych boisk.
- Puste pola się nie pokazują. Bazą jest PR 378 (gałąź claude/project-thread-ekafor): `printable` w `sessionPdf.ts` zamienia „↔” na „←→”, `exportUtils.ts` ma obsługę błędu i limit 15 s, nazwiska są w `packages/board-svg/src/names.ts`, nazwa z datą w `utils/sessionName.ts`. Zacząć po jego scaleniu i niczego z tego nie cofnąć.

## Konspekt (`sessionCard.ts`, `sessionPdf.ts`)
- Tytuł = nazwa bez daty, pod nim data i godziny. Nazwa pliku i zasady daty: `konspekt.md`.
- Pasek czasu: nazwa ćwiczenia i minuty; gdy się nie mieści, sam numer.
- Fakty: czas, zawodnicy, miejsce, sztab (nazwiska zamiast liczby osób), MD. Najwyżej cztery w rzędzie, reszta w następnym. Cel, mikrocykl, mezocykl, TD/HSD/Sprint pod nimi.
- Ćwiczenie: obrazek 38% szerokości w proporcjach kadru, NIE stałe 16:10 (stąd zielone boki przy połowie boiska). Kadr z `fitPreviewToElements`, wysokość obrazka maks. 226 pkt CSS (ok. 60 mm).
- Obok: nazwa, godzina i czas, kategoria, organizacja, wskazówki. Wiersze zaczynające się od „•”, „-” albo średniki zamienić na punkty listy.
- Kod z biblioteki (`sourceDrillCode`, np. A-903) nie stoi w nazwie, jeśli nazwa go powtarza. Nazwy w projekcie nie zmieniać.
- Ćwiczenia nie dzielić między stronami. Notatki w trzech kolumnach. Jeśli na ostatniej stronie zostałyby same notatki, najpierw zmniejszyć obrazki (do 80%), dopiero potem dodać stronę.
- Strona 2 i dalsze: mała nazwa i data u góry.

## Ćwiczenie
- Pionowe A4 rysowane jak konspekt zamiast zrzutu strony przez html2canvas. Duże boisko, pod nim dwie kolumny: organizacja i sprzęt, wskazówki i progresja. Długi tekst przechodzi na następną stronę (test `e2e/coaching-pdf.spec.ts` trzeba dostosować, sens zostaje).
- „Drukuj” w ćwiczeniu i konspekcie otwiera ten sam PDF zamiast `window.print()`.

## PDF tablicy
- Zasady z `film.md` („Przycisk Drukuj”): A4, kierunek jak boisko, jeden krok na stronę, nazwa i „Krok 1 z 3” u góry, podpis na dole. Dochodzi znak po prawej w linii z podpisem. Osobnej stopki z numerem nie ma, bo jest numer kroku.
- Obraz JPEG ok. 2400 px albo wektor. Dziś strona ma 106 x 71 cm i 13,7 MB; cel: poniżej 1 MB na krok.

## Kolejność
1. Znak na PDF tablicy, SVG, konspekcie i ćwiczeniu w dzisiejszym układzie (mały PR, spełnia „zawsze” od razu). 2. PDF konspektu. 3. PDF ćwiczenia i „Drukuj”. 4. PDF tablicy razem z przyciskiem „Drukuj” z film-orientacja. 5. Pas pod boiskiem dla PNG/JPG/SVG razem z PR 1 z film-orientacja.

## Testy (bez zmiany mają nie przechodzić)
- Każdy rodzaj pliku zawiera znak, w planie Free i Pro; w PDF na każdej stronie jest tekst `tmcstudio.app` i link.
- 3 ćwiczenia z krótkimi notatkami = 1 strona; 5 ćwiczeń = 2 strony, żadne nieprzecięte; długi polski tekst nie wchodzi na stopkę.
- „Przejścia (obrona ↔ atak)” wychodzi z widoczną strzałką. Brak herbu, klubu i pustych pól nie zostawia dziur.
- PDF tablicy: A4, tyle stron ile kroków, białe tło w „Do druku”.
- Zawodnik w lewym dolnym rogu boiska nie jest zasłonięty znakiem.

## Nie sprawdzone
Wydruk na prawdziwej drukarce, Safari, iPad, 2,5D z większym znakiem. Pliki w `pliki/` zrobiła przeglądarka z makiety, nie aplikacja.
