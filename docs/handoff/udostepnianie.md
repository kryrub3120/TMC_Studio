# Udostępnianie animacji (X i link): opis do wdrożenia

Makieta (klikalna): https://claude.ai/artifact/Mve2LX66oPSTXR62WFjWki, źródło obok w `docs/handoff/makiety/udostepnianie/`.
Stan kodu: origin/main `e9ac127`, 23.12.2026. Kod nie jest zaczęty.
Czytaj razem z `docs/handoff/droga-do-pro.md` i `docs/handoff/integracja-edytora.md`.

"Decyzja" = powiedział to Krystian. "Propozycja" = moja, czeka na jego wybór.

- Decyzja: robimy A i B, spięte z drogą do Pro i resztą edytora.
- Decyzja: zapis 2,5D tylko w Pro, bez próby. Mały znak TMC na pokazie zostaje.
- Decyzja (23.12.2026): darmowe konto udostępnia film i link z góry, udostępnianie w 2,5D tylko w Pro.
- Propozycja: cała reszta tego opisu.

## 1. Zasada
Post zawsze ma link do strony animacji. Film jest dodatkiem: przyciąga w X, a link sprowadza ludzi do nas.

Pętla: post, strona animacji, "Otwórz i zmień", własna kopia, darmowe konto przy udostępnieniu, Pro przy 2,5D.

## 2. Co jest dziś w kodzie
- `stage/exportVideo.ts`: `canShare` działa tylko na dotyku i wysyła sam plik, bez opisu. Na komputerze jest `download`.
- Nie ma przycisku X, publicznej strony projektu ani linku do udostępnienia.
- Nie opieraj udostępniania na `projects.is_public`; potrzebny osobny, wąski odczyt.
- `netlify.toml`: nieznany adres daje 404, `X-Frame-Options: DENY`. Strony publiczne są prerenderowane, więc strona animacji potrzebuje funkcji serwera dla podglądu linku.
- `AppShell.tsx` + `lib/contentImport.ts`: gotowa ścieżka "otwórz jako nowy projekt" z limitami gościa i Free. Rozszerzyć ją, nie pisać drugiej.
- `exerciseDetails.sourceDrillCode` mówi, że projekt pochodzi z naszej biblioteki.

## 3. Co wiemy o X
- Zwykły link do X (web intent) przyjmuje text, url, hashtags, via, related, in_reply_to. Dokumentacja nie opisuje filmu: https://docs.x.com/x-for-websites/post-button/guides/web-intent
- Karta z odtwarzaczem ma stare wymagania i wzmiankę o zatwierdzaniu, zakazuje też zakupów i interakcji poza odtwarzaniem. Nie opieramy się na niej: https://developer.x.com/en/docs/x-for-websites/cards/overview/player-card
- Robimy `summary_large_image`: duży obraz, dotknięcie otwiera naszą stronę. Film z linku nie zagra w samym X.
- Zasięg postów z linkiem: Musk w lipcu 2026 miał napisać, że kary nie ma od ponad roku. Pomiary są mieszane, więc nie obiecywać zasięgów: https://siela.in/blog-does-x-penalize-links
- NIE sprawdzone na urządzeniu: czy aplikacja X na iOS i Androidzie przyjmuje film i tekst naraz z okna udostępniania. Dlatego opis z linkiem trafia też do schowka. Sprawdzić przed scaleniem.

## 4. Pasek "Udostępnij"
Wejścia: pokaz (główny przycisk, "Zapisz film" zostaje obok), górna belka na komputerze i iPadzie, dolny pasek na telefonie, panel "gotowe" po zapisie filmu.
To ten sam dolny pasek co "Co zapisać?": jeden otwarty naraz, animacja gra nad nim, krzyżyk i Esc zamykają.

- Opis posta: domyślnie nazwa projektu, można zmienić. Link dokleja się sam. Bez hashtagów.
- Film i link (domyślnie) albo Sam link.
- Z góry albo 2,5D. Bez Pro wybór 2,5D gra podgląd, a przycisk prowadzi do paska Pro.
- Nazwiska: domyślnie wyłączone. Przełącznik widoczny tylko, gdy zawodnicy mają nazwiska.
- Kształt filmu jak ekran. Wybór Poziomo / Pionowo zostaje w "Zapisz film".
- Podgląd nad paskiem pokazuje dokładnie to, co pójdzie w świat.

| | Film i link | Sam link |
| --- | --- | --- |
| Komputer | film się przygotowuje i pobiera, potem "Otwórz X" z opisem i linkiem, trener przeciąga plik | X otwiera się od razu |
| iPad, telefon | film się przygotowuje, "Wybierz aplikację" otwiera okno systemu, opis z linkiem jest w schowku | X otwiera się od razu |

- Nowe okno i okno systemu wymagają świeżego kliknięcia, dlatego po przygotowaniu filmu jest drugi przycisk.
- Jeden krok = obraz zamiast filmu, link działa tak samo.
- Błąd filmu nie blokuje linku: "Nie udało się zrobić filmu. Udostępnij sam link".
- "Kopiuj link" działa bez X (WhatsApp, Messenger).

## 5. Połączenie z drogą do Pro
| | Gość | Darmowe konto | Pro i Team |
| --- | --- | --- | --- |
| Otworzyć czyjąś animację i kopię | tak | tak | tak |
| Udostępnić z góry | po założeniu konta | tak | tak |
| Udostępnić w 2,5D | konto, potem Pro | Pro | tak |

- Zapamiętany zamiar dostaje rodzaj działania: zapis albo udostępnienie, plus tryb, widok, opis i nazwiska.
- Po logowaniu lub zakupie wraca ten sam pasek i działanie rusza dalej. W pasku Pro: "Pokaż to w 2,5D" i "Udostępnij z góry za darmo".
- Darmowe konto nie publikuje strony w 2,5D. Sprawdza to serwer, nie tylko przycisk.
- Po wygaśnięciu Pro istniejące linki 2,5D działają dalej, nowych nie można tworzyć. (Propozycja)
- Limit na start: 20 działających linków na darmowym koncie, przeciw nadużyciom. (Propozycja)

## 6. Strona animacji `/a/:id`
- Boisko na cały ekran, odtwarzanie, przewijanie, nazwa, "Otwórz i zmień". Znak TMC i "Zgłoś" u góry. Bez paneli i bez autora.
- Pokazuje widok wybrany przez autora. Nie ma przełącznika 2,5D ani pobierania. Strona z góry nie wysyła niczego, co włącza 2,5D.
- 2,5D na stronie: nagrania ekranu nie da się zablokować. Nagrać można tylko to, co Pro już opublikował, i zostaje na tym znak TMC.
- Rysuje ją `ShowRenderer` z danych, bez pliku MP4 na serwerze.
- "Otwórz i zmień" tworzy własną kopię, nie zmienia oryginału. Gość bez konta. Kopia dłuższa niż limit kroków otwiera się cała, nowych kroków dodać nie można.
- Istniejąca praca gościa nie może zniknąć: użyć tej samej ochrony co przy imporcie z biblioteki.
- Styl jak pokaz. Tryb do druku nie wpływa na udostępniane kolory. Jasny motyw zmienia tylko paski.
- Ruch włącza się sam, chyba że system prosi o ograniczenie ruchu.

## 7. Prywatność
- Link to zamrożona kopia z chwili udostępnienia. Późniejsze zmiany w projekcie nie wychodzą same. Ponowne udostępnienie aktualizuje ten sam link.
- Stronę widzi każdy, kto ma link. `noindex`, brak w mapie strony, losowy identyfikator (w makiecie skrócony, w kodzie min. 16 znaków).
- Do kopii trafia tylko biała lista: widoczne elementy, nazwy kroków, boisko, kolory drużyn, styl podpisów. Bez składu, notatek, konspektu, opisu ćwiczenia, ukrytych elementów i danych konta.
- Wyłączone nazwiska: `label` usuwa się z danych, nie tylko ukrywa. Bez numeru zostaje pusty znacznik. Nazwisk w polach tekstowych i nazwach kroków nie wykryjemy, trener widzi je w podglądzie.
- "Wyłącz link" działa od razu, także dla obrazu podglądu. Lista linków w panelu konta: "Udostępnione".
- Usunięcie projektu lub konta usuwa linki. Usunąć je też z `_accountDeletion.ts` i dodać do `_accountExport.ts`.
- Czego nie cofniemy: filmu wrzuconego na X, obrazu zapamiętanego przez X i kopii otwartych przez innych.
- Ćwiczenia Premium (`sourceDrillCode`): bez publicznego linku, tylko film. Inaczej płatna treść wycieka za darmo. (Propozycja)
- Dla prawnika: regulamin i polityka prywatności muszą opisać publiczne linki, zgłoszenia i dane dzieci.

## 8. Technicznie
- Nowa tabela, np. `shared_animations`: id, user_id, project_id, document (jsonb), view, preview_path, created_at, updated_at, revoked_at. Tylko migracją.
- Zapis i odczyt przez funkcje: właściciel swoje, publicznie tylko jeden rekord po id i tylko niewyłączony. Nikt nie może wylistować tabeli. Zasady `SECURITY DEFINER` z CLAUDE.md, testy pgTAP.
- Dokument przechodzi `validateBoardDocument` i limit rozmiaru na serwerze. Tekst zawsze jako tekst. Limit częstości: `_rateLimit.ts`.
- Funkcja Netlify pod `/a/*` zwraca stronę z `og:title`, `og:image`, `twitter:card`. Reguła przed `/*`. Dla wyłączonego linku 410.
- Obraz podglądu 1200×630 robi przeglądarka przy udostępnianiu (`exportImage` z nowym rozmiarem). Widok jak na stronie, całe boisko, bez nazwisk, gdy są wyłączone.
- Udostępnienie czeka na zapisany dokument, ale nie zmienia go i nie podbija `changeSeq`.
- Zdarzenia bez treści: otwarcie paska, wybrany tryb, wejście na stronę, "Otwórz i zmień", konto z linku. Zgodnie ze zgodą na analitykę.
- Teksty w `packages/ui/src/locales/{en,pl,es}.ts`.

## 9. Kolejność
1. PR 1 (opcja A): pasek "Udostępnij" z filmem i opisem. Link w opisie prowadzi na razie na tmcstudio.app, bez "Sam link", "Kopiuj link" i "Wyłącz link". Dopiero po scaleniu drogi do Pro.
2. PR 2 (opcja B): tabela, strona, link, wyłączanie, "Otwórz i zmień". Przed włączeniem na produkcji teksty od prawnika.
3. PR 3: lista "Udostępnione" w panelu konta.

## 10. Testy
- Siatka ekranów z zasad edytora, także do druku i Focus.
- Wyłączone nazwiska: nie ma ich w odpowiedzi serwera, obrazie ani filmie.
- Notatki, skład i ukryte elementy nie wychodzą w kopii.
- Wyłączony link: strona, dane i obraz niedostępne. Obca osoba nie wyłączy cudzego linku.
- Darmowe konto z ręcznie wysłanym żądaniem 2,5D dostaje odmowę.
- Zamiar przeżywa logowanie, zakup i rezygnację.
- Ręcznie: iPhone, iPad i Android z aplikacją X; prawdziwy podgląd linku w X, WhatsAppie i Messengerze.

## 11. Czego makieta nie pokazuje
- Prawdziwego X: post jest neutralnym przybliżeniem.
- Błędów, jednego kroku, listy w panelu konta, jasnego motywu, EN i ES.
- Nazwiska w makiecie są zmyślone.
