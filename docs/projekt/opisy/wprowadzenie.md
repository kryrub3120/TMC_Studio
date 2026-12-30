# Animacja na start i krótkie wprowadzenie

Status: PROPOZYCJA (31.12.2026), czeka na akceptację Krystiana. Kod po akceptacji, osobny wątek na Sonnecie.
Obrazy: `strona/img/c-start-*` (ruchome), `c-wprowadzenie-*`. Źródło: `docs/handoff/makiety/wprowadzenie/`
(`start.mjs` = ustawienie i ruchy, do przeniesienia; `nagranie.mjs`, `shot.mjs` = nagranie na działającej aplikacji,
pasek jest tam wstrzyknięty, to wzór wyglądu, nie kod).

## Co jest dziś (sprawdzone na main 53e18fa)

- Pierwsze wejście: 22 nieruchomych zawodników (`createInitialBoard`), jeden krok, „Odtwórz” nieaktywne, żadnej podpowiedzi.
  Na dole baner cookies zasłania pasek z krokami.
- Samouczek z 8 kroków (`TutorialOverlay`) otwiera się tylko z Pomocy (`tutorialVisibility.ts`). Zostaje bez zmian.
- Nietknięta tablica startowa nie jest zapisywana lokalnie, nie zajmuje miejsca gościa i nie staje się projektem
  (`flushLocalSave`, `adoptLocalDocument`, `countProjects`). To ma działać tak samo z nową animacją.

## Kto to widzi

Tylko gdy wszystko naraz: brak tablicy w `localStorage`, brak otwartego projektu, `tutorialCompleted` i nowa flaga
`introDone` są `false`, wejście nie jest z `/import/…` ani z linku, a konto (jeśli zalogowane) ma pobraną i pustą listę
projektów. Zanim lista się pobierze, zalogowany widzi dzisiejszą tablicę, nie animację.
Gość, który zaloguje się na konto z projektami w trakcie wprowadzenia: wprowadzenie znika, a nietknięta animacja
zmienia się w dzisiejszą tablicę. Jeśli już ją zmienił, zostaje jak każda praca gościa.
`introDone` zapisuje się w ustawieniach interfejsu (`useUIStore`, obok `tutorialCompleted`) po X, po dokończeniu
i po każdym „Zacznij własną”. Kolejne puste tablice są takie jak dziś.

## Animacja

- 8 swoich i 7 rywali, trzy kroki z podpisami: „Atak prawą stroną”, „Szukaj trzeciego”, „Bieg za plecy”. Kończy się
  przed strzałem, żeby gol należał do trenera. Trzy kroki, bo gość ma limit 5, a przy 4 pojawia się już zapowiedź limitu.
- EN: „Attack down the right”, „Find the third man”, „Run in behind”. ES: „Ataque por la derecha”, „Busca al tercero”, „A la espalda”.
- Boisko pełne. Telefon w pionie: boisko pionowe (`portrait` w `start.mjs`).
- Podstawić tylko jako początkowy dokument w `documentSlice.ts` (`initialDoc`). `createDocument` i `createInitialBoard`
  zostają bez zmian: używają ich nowe projekty, sesje i import.
- Rusza sama raz, ok. 0,6 s po narysowaniu tablicy, na płaskim boisku, bez pętli. Dotknięcie boiska ją zatrzymuje.
  `prefers-reduced-motion`: nie rusza sama, tablica stoi od razu na kroku 3.
- Samo odtworzenie nie może ustawić `isDirty` ani zapisać tablicy.

## Wprowadzenie

Jeden pasek na dole, nigdy na boisku. Komputer i iPad: w miejscu grupy efektów i widoku (`focus-effects` i widok),
ta sama łączna szerokość i wysokość, żeby reszta paska ani boisko nie drgnęły. Telefon: w rzędzie narzędzi, jak „Dodaj”,
48 px, rząd kroków zostaje.

| Nr | Tekst | Wskazanie | Dalej, gdy |
| --- | --- | --- | --- |
| 1 z 3 | Dokończ akcję: dodaj ruch. | obwódka na „Ruch +” | powstał nowy krok |
| 2 z 3 | Przeciągnij piłkę do bramki. | obwódka na piłce i przerywana strzałka do bramki | piłka albo dowolny zawodnik przesunięty |
| 3 z 3 | Odtwórz swoją animację. | obwódka na „Odtwórz” | odtwarzanie doszło do końca |
| koniec | Gol! To Twoja pierwsza animacja. | brak | |

- EN: „Finish the move: add a step.”, „Drag the ball into the goal.”, „Play your animation.”, „Goal! Your first animation.”
- ES: „Termina la jugada: añade un movimiento.”, „Arrastra el balón a la portería.”, „Reproduce tu animación.”, „¡Gol! Tu primera animación.”
- W EN i ES użyć tej samej nazwy przycisku, którą ma dziś „Ruch +” (`motionBar.add`). Na końcu telefon pokazuje samo „Gol!”.
- Jeśli piłka nie trafiła do bramki, koniec brzmi „Gotowe! To Twoja pierwsza animacja.” (telefon: „Gotowe!”).
- Obwódka `#FFD60A`, 3 px, z poświatą, delikatnie pulsuje (bez ruchu przy `prefers-reduced-motion`), nie przechwytuje
  dotyku. Pasek: `role="status"`. X 44 px z prawej; Esc i wstecz robią to samo (`useLayer`).
- Pasek pojawia się po końcu pierwszego odtworzenia i dopiero po odpowiedzi na cookies (`CookieConsentBanner`).
- Klawisze działają tak samo jak przyciski. Cofnięcie kroku (`Cofnij`, „−”) wraca do właściwego zdania.
- Otwarcie innego narzędzia, panelu, Focusa, 2,5D, projektu albo nowej grafiki kończy wprowadzenie.
- Tryb druku: pasek działa, obwódka `#0B1425`.

## Koniec

- „Zobacz w 2,5D” (główny): dzisiejszy `open-show`, bez zmian w uprawnieniach i bez okna zakupu.
- „Zacznij własną”: dzisiejsza zwykła tablica (`newDocument()`, telefon w pionie: boisko pionowe). Gość: zastępuje
  ćwiczebną tablicę bez pytania i nie liczy się do limitu. Konto: dzisiejsza droga „Nowa grafika”; dokończona animacja
  zostaje w bibliotece jako zwykła grafika.
- Koniec znika przy pierwszej kolejnej zmianie na boisku, więc „Zacznij własną” nigdy nie skasuje innej pracy.

## Testy

- E2E: komputer 1440×900, 1280×720, iPad 1180×820 i 820×1180, telefon 390×844 i 844×390. Boisko ma ten sam prostokąt
  przed paskiem, w trakcie i po nim.
- Jednostkowe: kto widzi (każdy warunek osobno), samo odtworzenie nic nie zapisuje, konto z projektami nic nie widzi,
  X i ponowne wejście daje dzisiejszą tablicę, nietknięta animacja nie zostaje projektem po zalogowaniu.
- Dokument startowy przechodzi `validateBoardDocument`. Teksty w `en`, `pl`, `es`.
- Istniejące E2E zaczynają od 22 zawodników. Te bez `tutorialCompleted: true` trzeba przejrzeć, nie osłabiać.
