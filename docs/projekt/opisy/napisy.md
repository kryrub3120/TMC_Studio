> Opis przyjętej makiety. Gdy różni się od [zasad projektu](../README.md) albo tabeli różnic w [ekranach](../ekrany.md), wygrywają one.

# Napisy na boisku: wdrożenie (Sonnet)
Makieta: https://claude.ai/artifact/E6PUHEjtej3Q8YSEQuL4LQ (źródło: makieta/project, rysowanie: zrodla/main.js, wzór, nie kod do wklejenia). Kod aplikacji bez zmian.
Status: ZAAKCEPTOWANE przez Krystiana 25.12.2026, 23:41, wersja B z personalizacją (kolor, tło, wielkość, zapamiętanie). Można wdrażać. Zasady napisów dopisać do `docs/EDITOR_RULES.md` w tym samym PR.
Sprawdzane na main 0c26487. Numery i nazwy sprawdź przed zmianą.

## Zasada
- Trener = pasek ze znacznikiem z lewej: Podpis i Napis. Zawodnik = biały: Dymek, Myśl. Opis = granat #0b1425 bez znacznika: Detal, nazwy.
- Styl startowy: ciemne tło #0b1425, znacznik #ffd60a, wielkość średnia.
- Litery dobiera `inkOn`: granat albo biały, zależnie od kontrastu z tłem (najgorszy przypadek ok. 4,3:1).
- Anton: tylko Podpis, zawsze wielkie litery (samo wyświetlanie, dokument bez zmian). Barlow Condensed 600/700: reszta, także numery. Oba OFL; podpiąć lokalnie przez @fontsource, z latin-ext.
- Bez obrysu liter. Podpis na pochylonym pasku (0,14), Napis i Detal prostokąt z małym rogiem, Dymek zaokrąglony z ogonkiem, Myśl okrągła z kropkami.

## Personalizacja (styl napisów)
- Kolor: kolor drużyny (`coachingProfile.myKit.primaryColor`, a bez niego pierwsza drużyna z tablicy), #ffd60a, #ffffff, #75efd0, #ff7a6b, #7a3ff2, #0b1425, własny.
- Tło: `dark` granat, `light` biały, `color` wybrany kolor (wtedy bez znacznika). Gdy znacznik zlewa się z tłem (kontrast < 1,6), obok niego jest cienka kreska w kolorze liter.
- Wielkość: małe 0,88, średnie 1, duże 1,2 (Podpis najwyżej 1,08, bo pas pod boiskiem jest stały). Zmienia też Dymek, Myśl i Detal. Minimum w pliku mnoży się przez ten sam współczynnik, więc małe = ok. 3,2%.
- Czcionek nie da się zmieniać. Dymek, Myśl, Detal i nazwy nie zmieniają koloru, żeby było widać, kto mówi.
- Gdzie: panel po kliknięciu napisu. Komputer i iPad: wszystko w dwóch rzędach. Telefon: zakładki Kolor, Tło, Wielkość.
- „Wszystkie” zmienia styl projektu i kasuje wyjątek klikniętego napisu; inne wyjątki zostają. „Tylko ten” zapisuje wyjątek na elemencie. Powrót na „Wszystkie” usuwa wyjątek.
- „Zapamiętaj dla nowych projektów”: styl na koncie w `coachingProfile` obok `myKit`; gość: w tej przeglądarce. Nowy projekt kopiuje styl do dokumentu, więc zapisane projekty i udostępnione linki się nie zmieniają. „Przywróć wygląd TMC” cofa styl projektu, nie konta.
- Bez blokady planem. Jeśli miałaby być w Pro, decyduje Krystian.

## Wielkości
| napis | tablica | minimum w pliku (krótszy bok) |
| --- | --- | --- |
| Podpis | pod boiskiem | 5,6%, pasek 1,42 × litery, jeden wiersz, długi się zmniejsza |
| Napis, Dymek, Myśl, Detal | 23 | 3,6% |
| Nazwa | 14,5 | 2,4% |
| Numer | 22 (dziś 14) | rośnie z pionkiem |
Limity pasa pod boiskiem i miejsce znaku: film.md. W 2,5D wszystkie napisy stoją przodem do widza (dziś tekst z klawisza T leży na trawie); Dymek trochę wyżej, żeby nie zasłaniał zawodnika.

## Druk i czarno-białe
Białe tło, czarne litery i ramka; Napis ma grubszą ramkę niż Dymek. Podpis czarny, bez paska. Kolor projektu jest pomijany, nie kasowany. Pasek drużyny w nazwie: kolor w druku, czarny lub biały w czarno-białym.

## Istniejące projekty
- Nowy wygląd liczy się przy rysowaniu. Samo otwarcie nie zapisuje dokumentu (`changeSeq` bez zmian).
- Element ze starymi wartościami domyślnymi (T: #ef4444, Napis: #0b1425 + #75efd0, fontSize 22/18, Inter) dostaje styl projektu i nową wielkość.
- Kolor lub wielkość zmienione ręcznie zostają; zmienia się tylko czcionka i dobór liter. Tekst bez tła zostaje bez tła, litery wg jasności boiska.
- `captionStyle.color` ustawiony = kolor projektu. Brak = domyślny żółty. `captionStyle.align` wybrany ręcznie zostaje; bez wyboru miejsce wg kształtu kadru.
- Styl projektu trzymać w `captionStyle` (`color` jest, dojdą np. `background` i `size`), żeby starsze wersje aplikacji nadal czytały dokument. Sprawdzić `validateBoardDocument`.
- Styl zapamiętany na koncie nie wchodzi do starych projektów.

## Gdzie w kodzie
- `packages/core`: `bubble.ts` (LOOK, FONT_SIZE), `board.ts` createText, `textFont.ts`; tu wspólna funkcja wyglądu napisu dla wszystkich miejsc.
- `packages/board`: `TextNode.tsx`, `PlayerLabel.tsx`, numer w `PlayerNode.tsx`, `drawPointer.ts`.
- `apps/web/src/stage`: `ShowRenderer.ts` (drawTitle, drawBubble, drawSprite, drawName, numer), `AnimationShow.tsx` loadFonts: dziś ładuje tylko Anton i Inter, bez Barlow pierwszy film wyjdzie czcionką zastępczą.
- `coachDock.css` `.coach-title` (podpis na tablicy), `CaptionStylePicker.tsx` (paleta), `EffectPanels.tsx` i `CaptionForm.tsx` (ten sam wybór koloru przy Napisie), `packages/ui/src/colors.ts` i skróty Option/Shift + strzałki: ta sama paleta.
- `packages/board-svg/src/index.ts` (tekst w SVG nie ma dziś tła) i czcionki PDF w `assets/pdf-fonts`.
- Klawisz T tworzy to samo co przycisk Napis.

## Testy (bez zmiany mają nie przechodzić)
- `inkOn`: 6 kolorów palety i kilka własnych, kontrast min. 4,2:1.
- Stary dokument: domyślne elementy w kolorze projektu, ręczny kolor zostaje, otwarcie nie brudzi dokumentu.
- Nowy projekt bierze styl z konta, istniejący nie; gość ma styl z przeglądarki.
- „Wszystkie” zmienia Podpis i Napisy jednym krokiem cofania; „Tylko ten” zmienia jeden element.
- Druk i czarno-białe: czarne litery na białym w 2D, 2,5D, PNG, PDF, GIF, SVG.
- Polskie znaki „Źdźbło, żółć, gęsią jaźń” w obu czcionkach, też w PDF. Teksty interfejsu en/pl/es.

## Nie sprawdzone
Makieta nie jest aplikacją: prawdziwa paleta GIF-a, eksport PDF i fizyczny iPad do sprawdzenia przy wdrożeniu.
