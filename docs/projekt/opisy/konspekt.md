> Opis przyjętej makiety. Gdy różni się od [zasad projektu](../README.md) albo tabeli różnic w [ekranach](../ekrany.md), wygrywają one.

# Tworzenie konspektu: wdrożenie (Sonnet)
Makieta: https://claude.ai/artifact/TLyr55NDSshWe1fgdAdb5g (źródła: `zrodla/`, składa je `gen.py`; to wzór zachowania, nie kod do wklejenia).
Status: ZAAKCEPTOWANE przez Krystiana 25.12.2026, 23:56 („Tak, wdrażamy całość”). Zasadę zamykania ze strzałką (`cofanie.md`) też zatwierdził, 23:56. Rejestr warstw i obsługę wstecz robi wdrożenie cofania; tutaj tylko z nich skorzystać. Kod aplikacji bez zmian. Stan kodu: main 0c26487, 25.12.2026.
Uwagi: `testy-25.12/uwagi-krystiana.md`, punkty 4.8–4.11 i ich weryfikacja. Zaakceptowany dolny pasek (`konspekt/`) zostaje.

## Układ
- Dolny pasek: nazwa i termin | ćwiczenia i „+” | suma minut, pod nią status | Cały konspekt | Więcej | PDF | zamknij.
- Jeden panel z prawej na całą wysokość (400 px laptop, 360 px iPad w poziomie): „Więcej” albo „Dodaj ćwiczenie”. Boisko się przesuwa i zostaje całe widoczne. iPad w pionie: ten sam panel pod boiskiem, 460 px, pola w dwóch kolumnach.
- Okienka nad paskiem zostają tylko dla rzeczy krótkich: nazwa i termin, pojedyncze ćwiczenie.
- „Cały konspekt” = lista w miejscu boiska, ten sam pasek i panel. Zastępuje `SessionWorkspace` i to, co dziś otwiera „+ Nowe → Konspekt”.
- Telefon: konspekt na cały ekran, nazwa i data u góry, dół 72 px plus `env(safe-area-inset-bottom)`. Wejście z menu tablicy („Konspekt”, „Dodaj do konspektu”); pozycje zgłoszone wątkowi telefonu, jego odpowiedzi jeszcze nie ma. Zmienia to regułę „telefon: podgląd i PDF, bez układania” z `integracja-edytora/zasady-edytora.md`.

## Lewe menu i lista na dole
Życzenie Krystiana z 25.12.2026, 23:49. Podstawa już jest: `ProjectLibraryStrip` z `initialFilter`, otwierany przez `onOpenProjectsDrawer(typ)`; dziś `selectPanel` w `BoardPage.tsx` używa go tylko dla „Biblioteka”, a „Ćwiczenie” i „Konspekt” od razu otwierają pasek `RailCoaching`.
- Lewe menu: Biblioteka (wszystko), Grafiki (nowa pozycja), Ćwiczenia, Konspekty, odstęp, Dodaj, Skład, Formacje, Boisko. Ta sama pozycja drugi raz zamyka listę. Pozycje mają 58 px i kurczą się do 44 px na niskim oknie.
- Lista 230 px w miejscu dolnego paska. X wraca do tego, co było pod nią, więc otwarty konspekt nie ginie.
- Przy lewym menu nie ma filtrów typu, bo wybiera je menu. Bez lewego menu (iPad w pionie, telefon) typy są przyciskami nad listą; na telefonie lista jest na cały ekran. iPada w pionie z listą nie ma w makiecie.
- Pierwszy kafelek, przyklejony po lewej: „+ Nowy konspekt / Nowe ćwiczenie / Nowa grafika”; w Bibliotece trzy naraz. Zastępuje „+ Nowe” z `ProjectLibraryStrip`. Limity Free i gościa bez zmian.
- Klik w konspekt albo ćwiczenie: lista ustępuje jego paskowi. Grafika nie ma swojego paska, więc lista zostaje i można przeglądać dalej.
- Konspekty: najpierw nadchodzące od najbliższego, potem minione od najnowszego. Miniatura to do czterech ćwiczeń. Szukanie: nazwa, data słownie, ćwiczenia w środku. Konspekt bez daty: na końcu.
- „Kalendarz” nad listą: dzień z konspektem go otwiera, pusty zakłada nowy na ten dzień. Dwa konspekty jednego dnia (stare dane): pokazać listę przefiltrowaną do tego dnia.
- Zostają bez zmian, choć nie ma ich w makiecie: menu karty (koło), przeciąganie do folderu, nowy folder, przejście do pełnej biblioteki.
- Skróty: ⌘P otwiera Bibliotekę jak dziś. Tylko przy otwartej liście: 1/2/3 = grafiki/ćwiczenia/konspekty, N = nowy, K = kalendarz, strzałki, Enter, Esc. Lista musi wtedy zatrzymać zdarzenie, bo 1-6 to formacje, a N i K działają na tablicy.
- Testy: każda pozycja pokazuje tylko swój typ; pusty dzień zakłada jeden konspekt z tą datą; zmiana na boisku i natychmiastowe otwarcie innego projektu z listy niczego nie gubi (niezmiennik 1); 1 przy otwartej liście nie zmienia formacji.

## Zamykanie
Zasada, wymiary i komponent `CloseButton`: `cofanie.md` (zatwierdzone 25.12.2026). Tutaj:
- X (48 x 48, środek 34 px od prawej krawędzi ekranu): dolny pasek, lista z lewego menu, panel z prawej, bo widać obok nich boisko. Panel i lista: 28 px od swojej góry.
- „← Tablica” w prawym górnym rogu ekranu: „Cały konspekt” (wraca do tablicy z paskiem; pasek nie ma wtedy X, Shift+F nadal przełącza) oraz na telefonie konspekt i lista.
- Telefon, „Więcej” i „Dodaj ćwiczenie”: w tym samym rogu „← Konspekt”. Okienko „Nazwa i termin”: X w tym samym rogu. Zawsze jeden przycisk naraz.
X, strzałka, Esc i wstecz robią to samo. Wstecz nie działa w makiecie.

## Nazwa i data (jedno źródło daty)
- Data jest tylko w `sessionPlanDetails.date`. Domyślna nazwa to „Trening” / „Training” / „Entrenamiento”. Widok, biblioteka i nazwa pliku PDF składają nazwę z datą przy wyświetlaniu, np. „Trening, 28.12.2026.pdf”.
- `defaultSessionNameWithDate` i własny wzór z ustawień: usunąć `{date}` razem z myślnikiem przed nim.
- Pełna data wpisana w nazwę (dd.mm.rrrr) po zatwierdzeniu znika z nazwy i ustawia kalendarz. „4-3-3” i podobne zostają.
- Istniejące konspekty: datę z końca nazwy ukrywać przy wyświetlaniu, zapisać dopiero przy najbliższej edycji. Samo otwarcie nie brudzi dokumentu (`changeSeq`).
- Zmiana dnia PRZENOSI konspekt. Dziś `pickDate` w `useSharedPlan.ts` otwiera plan innego dnia, a szkic jest trzymany pod kluczem daty (`sharedPlan.ts`: `drafts[date]`, `flushPlan`, timery). Przeniesienie musi zachować `id` i nie zostawić szkicu ani timera pod starą datą.
- Dzień zajęty: nic nie nadpisywać, pokazać „Otwórz tamten” albo „Zostaw …”. Po przeniesieniu komunikat z „Cofnij”.
- „+ Nowy konspekt”: najbliższy wolny dzień od jutra. Limity Free i gościa bez zmian (`createProject`, `onLimit`).
- Pierwsze „Dodaj do konspektu” na dany dzień otwiera od razu „Nazwa i termin”.
- Nazwę wspólnego planu dziś można tylko przeczytać: `changePlan` ma już pole `name`, ale przy aktualizacji `flushPlan` zapisuje tylko `document`.

## „Więcej”
- Sztab jako przyciski z `coachingProfile.staff` plus pole na inne osoby (w makiecie pominięte). Cztery pola tekstowe dzielą resztę wysokości, min. 84 px; przewijanie dopiero, gdy okno jest za niskie. Długi tekst przewija się w swoim polu.
- Ten sam panel dostaje „Więcej” przy ćwiczeniu (serie, kategoria, opisy); nie ma tego w makiecie.
- Pola z dzisiejszej pełnej strony nie mogą zniknąć: grupy zawodników (`squadGroups`), `staffAssignments`, TD/HSD/Sprint, mikrocykl, mezocykl, liczba zawodników. W „Cały konspekt” są jako rozwijane sekcje; makieta pokazuje uproszczone pola.

## Dodaj ćwiczenie
- Szuka w: nazwa, kategoria, folder, cel, `sourceDrillCode`. Bez rozróżniania wielkości liter i polskich znaków.
- Kategorie: sześć z `boardRail.categories`, potem własne użytkownika. Uwaga: kategoria to dowolny tekst zapisany w języku użytkownika, a import może mieć inne nazwy; ćwiczenie bez dopasowania musi być widoczne pod „Wszystkie” i „Inne”.
- Folder jako drugi filtr (`folderId`). Najpierw „Ta tablica”, potem ostatnio używane. Klik dodaje i zostawia panel otwarty; karta pokazuje, ile razy ćwiczenie jest w konspekcie.

## Status zapisu
Te same stany i teksty co przy ćwiczeniu: zapisany, zapisuję, offline, nie zapisano z „Ponów”. Dla wspólnego planu stan brać z `drafts` i wyniku `flushPlan`, nie ze stanu tablicy. Zastępuje żółtą kropkę. „Zapisany” dopiero po potwierdzeniu z chmury; gość nie widzi „w chmurze”.

## Klawiatura
| Skrót | Działanie |
| --- | --- |
| Shift+T | otwórz / zamknij konspekt |
| Shift+W, Shift+E, Shift+I, Shift+F | nazwa i termin, dodaj ćwiczenie, więcej, cały konspekt |
| Shift+⌘P | PDF; ten sam skrót co dziś `export-pdf`, przy otwartym konspekcie dotyczy konspektu |
| strzałki | dni w kalendarzu, karty ćwiczeń, ćwiczenia w pasku |
| Option+←/→, −/+, Delete | kolejność, 5 minut, usuń; tylko gdy fokus jest na ćwiczeniu w pasku |
| Enter w szukaniu | dodaje pierwszy wynik |
| Esc | kalendarz, lista, okienko, panel, konspekt |
- Dodać do `shortcutMap.ts` (z kontekstem konspektu), do listy skrótów, palety ⌘K i dymków `data-tip-keys`. Porównywać `e.code`, bo Option na Macu zmienia `e.key` (błąd 4a z weryfikacji).
- Kolizja do rozdzielenia: w `shortcutMap.ts` te kombinacje są wolne, ale `useKeyboardShortcuts.ts` nie sprawdza Shifta przy T, W, I, F i E, więc dziś Shift+T dodaje tekst, Shift+W włącza druk, Shift+I i Shift+F przełączają inspektor i Focus, a Shift+E zmienia kształt zaznaczonej strefy. Dodać `!e.shiftKey` w tych gałęziach i test, że sama litera działa jak dotąd.
- W polach tekstowych litery nie są skrótami. Skróty ćwiczenia zatrzymują zdarzenie, żeby nie zmieniły kroku ani nie usunęły zaznaczenia na boisku.
- Dymki: tylko mysz i klawiatura, jak dziś. Fokus w wyszukiwarce ustawiać tylko bez dotyku, inaczej na iPadzie wyskoczy klawiatura.

## Testy (bez zmiany mają nie przechodzić)
- Zmiana daty z 26 na 22.12: ekran, biblioteka, tytuł i plik PDF pokazują 22.12, a 26.12 nigdzie nie zostaje.
- Przeniesienie w trakcie niewysłanego zapisu: jeden konspekt w chmurze, pod nową datą. Zajęty dzień: oba konspekty bez zmian.
- „Więcej” bez przewijania przy 1440x800, 1280x720 i 1194x834. Makieta była mierzona przy 1440x820, 1180x820 i 820x1180.
- Szukanie po kategorii, folderze i numerze; brak wyników.
- Status po zerwaniu sieci i po powrocie. Wszystkie skróty, także z układem polskim na Macu.
- Stary konspekt z wypełnionymi polami pełnej strony: nic nie ginie.
- Siatka ekranów z `zasady-edytora.md`, jasny motyw, druk, EN i ES.

## Proponowany podział
0. Lewe menu i listy (najmniejsza zmiana, może iść pierwsza). 1. Nazwa, data, status w pasku. 2. Panel z prawej i wyszukiwarka. 3. Skróty. 4. „Cały konspekt” zamiast osobnej strony. 5. Telefon.

## Czego makieta nie robi
Tylko ciemny motyw i polski. Górny pasek i dolna połowa lewego menu są tłem. Bez zapisu, PDF i limitów. Nie sprawdzone na prawdziwym iPadzie, telefonie ani w Safari.
