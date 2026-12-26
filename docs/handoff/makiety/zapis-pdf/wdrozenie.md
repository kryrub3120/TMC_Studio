# Zapis obrazu i PDF, link w Udostępnij: wdrożenie (Sonnet)
Makieta: `index.html` (otwórz w przeglądarce; wzór wyglądu, nie kod do wklejenia). Odwołania do innych `wdrozenie.md`: pliki projektu, w repo są ich makiety w `docs/handoff/makiety/`.
Status: ZAAKCEPTOWANE przez Krystiana 26.12.2026, 14:30 („Wdrażaj, bez osobnego Drukuj”). Kod aplikacji bez zmian. Sprawdzone 26.12.2026 na tmcstudio.app i main 8525cb1.
Życzenie Krystiana (26.12): napis przy aparacie „Save image / PDF”, PDF także dla wybranego kroku, widoczny link w Share.

## Przyczyny dziś
- Aparat (`focus-picture`, `FocusSettings.tsx`) nie ma napisu przy żadnej szerokości. New animation i Share mają go na szerokim oknie.
- Aparat otwiera okno na „This step”, a `STEP_FORMATS` w `AnimationShow.tsx` nie zawiera `pdf`. PDF jest tylko w `FILM_FORMATS`, czyli pod „Whole film”. Przy jednym kroku PDF widać (`STILL_FORMATS`).
- PDF jednego kroku nie istnieje: `exportPDF` w `exportUtils.ts` zawsze idzie po wszystkich krokach.
- „Copy link” jest pod opisem, widokiem i boiskiem. Ćwiczenie z biblioteki (`sourceDrillCode`) ma zamiast niego jeden szary wiersz. Zasada bez linku zostaje.

## Przycisk
- Teksty: „Save image / PDF” / „Zapisz obraz / PDF” / „Guardar imagen / PDF”; krótkie „Image / PDF” / „Obraz / PDF” / „Imagen / PDF”. `aria-label` i dymek zawsze pełne. Klik otwiera okno na: Obraz, Jeden krok, krok z tablicy.
- Focus: pełny napis od 1728 px i na iPadzie w poziomie, krótki od 1024 do 1727 px i na iPadzie w pionie. Nigdy sama ikona od 768 px. Telefon: „Save” z `telefon-pion/wdrozenie.md`.
- Zmierzone na żywej stronie (px; pasek ma limit `50vw - 156px`):
| okno | limit | EN pełny / krótki | PL | ES |
| --- | --- | --- | --- | --- |
| 1280 | 484 | 454 / 420 | 477 / 434 | 493 / 439 |
| 1440 | 564 | 566 / 532 | 605 / 562 | 651 / 597 |
| 1512 | 600 | 566 / 532 | 605 / 562 | 651 / 597 |
| 1728 | 708 | 610 / 576 | 681 / 638 | 722 / 668 |
| 1920 | 804 | 719 / 685 | 792 / 749 | 847 / 793 |
- ES nie mieści się przy 1440 (krótki) oraz 1728 i 1920 (pełny): najpierw schować napis „Playback”, potem nazwę pliku. Zapisu nie skracać do ikony.
- iPad 1180: do przełącznika 2D jest 783 px, pełny ma 675 / 716 / 776. iPad 820: krótki 479 / 495 / 533, miejsca 588 / 575 / 551.
- Zwykły widok: przycisk i „Save film” zastępują „Export”. Od 1800 px pełne napisy, 1440 do 1799 „Image / PDF” i „Film”, Szukaj jako ikona; 1024 do 1439 jeden „Save”. Gość ma szerszy pasek („Sign In”): przy 1440 schować napis „Focus”. Pomiary robione jako gość, szerokość po zalogowaniu jest wyliczona, sprawdzić.
- To zmienia próg z `film-orientacja/wdrozenie.md` („Od 1280 px” dwa przyciski).
- Osobnego przycisku „Drukuj” z tamtego opisu nie robić (decyzja Krystiana, 26.12). PDF jest w tym przycisku i pod skrótem ⇧⌘P.

## Okno „What to save?”
- Kolejność: plik, kroki, widok (tylko obraz), wygląd, boisko w pliku. Rodzaj pliku nigdy nie znika.
- Sześć kafelków zawsze w tej samej kolejności: Obraz, PDF, Film z góry, Film w 2,5D, GIF, JPG albo SVG. Ostatni po wybraniu pokazuje „Rodzaj pliku”.
- Kroki: obraz, PDF, JPG i SVG mają „Jeden krok / Wszystkie kroki”; filmy i GIF „Cały film / Jeden krok / Każdy osobno”. Przy jednym kroku pod spodem numery. Tablica z jednym krokiem: bez tego wiersza i bez filmów.
- Zmiana pliku zachowuje wybrany krok. PDF: jeden krok = 1 strona, wszystkie = strona na krok, w jednym pliku.
- PDF startuje od „Do druku”, po wyjściu z PDF-a wygląd wraca. „Wygląd pliku” opisuje `film-orientacja/wdrozenie.md`; jeśli go jeszcze nie ma, nie czekać z PDF-em i pominąć ten wiersz.
- „Boisko w pliku” przy PDF dziś się nie pokazuje, bo PDF drukuje tablicę. Pokazać dopiero, gdy PDF umie obrócić boisko.
- Podgląd PDF-a to kartki A4 z nazwą, „Step 2 of 3”, podpisem i znakiem, wszystkie strony obok siebie.
- Główny przycisk mówi, co zrobi: „Save PDF: step 2”, „Save PDF: 3 pages”. Bez Pro przy PDF: „Next: Pro plan”, jak dziś.
- Powrót: „← Board” w rogu ekranu, z `cofanie/wdrozenie.md`.
- Kod: `exportPDF` dostaje listę kroków; numer na stronie to numer kroku w animacji, nie strony. `showIntent` już niesie `scope`, `scene` i `format`, więc po zapłaceniu wraca się do PDF-a tego samego kroku.

## Udostępnij
- Karta linku jako pierwsza rzecz pod tytułem, z pełnym przyciskiem „Copy link”. Po skopiowaniu adres, „Copied” i „Turn link off”.
- Przełącznik „Add the link to the post” schodzi do części o poście.
- Biblioteka: ta sama karta w tym samym miejscu, z kłódką, obwódką i powodem. Bez przełącznika linku.
- Lista kroków „Create account, Prepare, Open X” zostaje jak dziś, w makiecie jej nie ma.
- Zmiana widoku, boiska albo nazwisk po skopiowaniu: dzisiejszy tekst `linkStale` w karcie.

## Testy (bez zmiany mają nie przechodzić)
- Trzy kroki, aparat na kroku 2: PDF jest widoczny, plik ma 1 stronę A4 z „Step 2 of 3”. Wszystkie kroki: 3 strony. Po zapisie tablica stoi na kroku 2, `changeSeq` bez zmian.
- Zmiana kroków i pliku w dowolnej kolejności: zawsze sześć kafelków.
- Focus na 1024, 1280, 1440, 1728, 1920, 1180x820, 820x1180 w EN, PL i ES: napis przy aparacie widoczny, pasek nie wchodzi na 2D / 2.5D.
- Udostępnij na 1440x820: „Copy link” widać bez przewijania. Ćwiczenie z `sourceDrillCode`: karta z powodem, bez „Copy link”.
- JPG i SVG nadal dają się zapisać.

## Podział
1. Napis i PDF dla kroku (małe, naprawia to, na co trafił Krystian). 2. Karta linku. 3. Zwykły widok bez „Export”, razem z „Save film”.
