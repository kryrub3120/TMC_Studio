# TMC Admin — test panelu na iPadzie

_Krótka instrukcja dla testera. Cloud (konto i zapis na serwerze) dopiero wdrażamy — do tego czasu panel działa w trybie lokalnym. Adres panelu i konta testowe dostaniesz od koordynatora. Otwieraj w Safari, w jednej karcie; nie używaj okna prywatnego._

## 1. Tryb lokalny czy konto chmurowe
- **Lokalnie:** brak logowania, brak konta i przycisku „Wyloguj”. Pod paskiem widzisz notkę „Tryb deweloperski: szkice zapisują się wyłącznie lokalnie…”, a status zapisu brzmi „Zapisano lokalnie”. Szkice zostają tylko w tej przeglądarce.
- **Chmura (po wdrożeniu):** najpierw ekran „Zaloguj się na konto TMC” (wpisz e-mail istniejącego konta, „Wyślij link”, potem „Sprawdź skrzynkę” i otwórz link w tej samej przeglądarce). Po zalogowaniu w pasku widać rolę („Właściciel” albo „Edytor”), „Biblioteki: …”, „Konto” z e-mailem, „Wyloguj”, notkę „Tryb chmury…” i status „Wszystko zapisane w chmurze”.
- Ekran blokady chmury („Chmura TMC Admin jest wyłączona”, „Brakuje konfiguracji chmury”) albo „Brak dostępu do TMC Admin” oznacza, że chmura nie jest jeszcze gotowa do testu — zgłoś to koordynatorowi.

## 2. Szkice: rondo i aut
1. Stuknij „+ Rondo” i „+ Wrzut z autu” — w lewej liście przybywają dwa szkice („Rondo” i „Wrzut z autu”). W chmurze zobaczysz tylko biblioteki przypisane do konta (patrz pkt 8).
2. Nadaj im różne tytuły (np. „Test iPad rondo”, „Test iPad aut”) i wpisz opis. Po chwili status zmienia się na „Zapisano lokalnie” (lokalnie) lub „Zapisano w chmurze” (chmura).
3. Stuknij „Duplikuj” — powstaje kopia z dopiskiem „(kopia)”; w liście widać licznik rewizji („rew. …”).
4. Odśwież stronę — szkice, tytuły i opis nadal są (w chmurze wczytują się z konta).

## 3. Rysunek
1. Wybierz szkic i stuknij „Rysuj w TMC” (przy szkicu z rysunkiem przycisk nazywa się „Edytuj rysunek”).
2. W oknie tablicy stuknij „Dodaj zawodnika” i przeciągnij zawodnika palcem.
3. Stuknij „Zapisz i wróć” — okno się zamyka, w podglądzie widać diagram, a przycisk zmienia nazwę na „Edytuj rysunek”.
4. Stuknij „Zapisz” i poczekaj na status zapisu, potem odśwież stronę — rysunek nadal jest.
5. „Anuluj” pyta „Wyjść bez zapisania rysunku?” — potwierdzenie zamyka okno bez zmiany rysunku.

## 4. Sprawdzenie na drugim urządzeniu (chmura)
1. Na iPadzie zapisz zmianę i poczekaj na „Zapisano w chmurze” lub „Wszystko zapisane w chmurze”.
2. Na drugim urządzeniu zaloguj się tym samym kontem, odśwież stronę i otwórz ten sam szkic — zmiana jest widoczna.
3. W trybie lokalnym zmiana nie pojawi się na drugim urządzeniu (szkice są tylko na iPadzie) — tak ma być.

## 5. Konflikt wersji (chmura)
1. Otwórz ten sam szkic na dwóch urządzeniach. Na pierwszym zmień opis i stuknij „Zapisz”; poczekaj na „Zapisano w chmurze”.
2. Na drugim zmień opis i stuknij „Zapisz”. Pojawia się status „Konflikt wersji” i komunikat „Szkic został zmieniony w chmurze…”. Twoje zmiany zostają na tym urządzeniu.
3. Wybierz „Zapisz moją wersję” (Twoja wersja trafia do chmury) albo „Wczytaj wersję z chmury” (zostaje wersja z chmury, Twoje zmiany przepadają). Po wyborze status wraca do zapisanego.

## 6. Brak sieci
1. Wyłącz Wi‑Fi na iPadzie i zmień opis szkicu.
2. Lokalnie: panel działa dalej i pokazuje „Zapisano lokalnie”; odśwież dopiero po przywróceniu sieci.
3. Chmura: pojawia się „Zapis wstrzymany: …”, „Zmiany czekają na zapis…” i plakietka „Oczekujące zapisy: …”. Nie zamykaj karty ani nie odświeżaj — zmiany są tylko w pamięci.
4. Włącz Wi‑Fi i stuknij „Ponów zapis” albo „Zapisz”; poczekaj na „Zapisano w chmurze” / „Wszystko zapisane w chmurze”.
5. Chmura otwarta bez sieci pokazuje „Chmura jest niedostępna” z przyciskiem „Ponów”; przy wysyłaniu linku bez sieci: „Brak połączenia z chmurą…”.

## 7. Wylogowanie (chmura)
1. Stuknij „Wyloguj”. Bez oczekujących zapisów panel wraca do ekranu „Zaloguj się na konto TMC”.
2. Przy niezapisanych zmianach pojawia się pytanie „Masz niezapisane zmiany. Wylogować się i porzucić oczekujące zapisy?” — „Anuluj” zostaje w panelu, „OK” wylogowuje.
3. Po wygaśnięciu sesji zobaczysz „Sesja wygasła” i przycisk „Zaloguj ponownie”.
4. W trybie lokalnym nie ma konta ani wylogowania.

## 8. Różne role (chmura; konta testowe od koordynatora)
1. „Właściciel”: w pasku rola „Właściciel”, lista „Biblioteki: …” i przyciski tylko przypisanych bibliotek; przy pełnym dostępie widać „Biblioteki: Rondo · Wrzut z autu”, „+ Rondo” i „+ Wrzut z autu”.
2. „Edytor”: w pasku rola „Edytor”, tylko przypisane biblioteki i pasujące przyciski tworzenia; szkice spoza jego bibliotek się nie pokazują.
3. Konto bez ról dostaje ekran „Brak dostępu do TMC Admin” z przyciskiem „Wyloguj się”.

## 9. Zgłoszenie
- Zapisz, co zrobiłeś/aś, czego oczekiwałeś/aś i co się stało. Dopisz tryb (lokalny/chmura), orientację iPada i wersję iPadOS. Nie wklejaj haseł ani linków logowania.
