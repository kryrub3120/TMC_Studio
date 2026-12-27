# Błędy, których nie powtarzamy

Przeczytaj przed zmianą. Po każdym nowym błędzie dopisz jedną linię: co się stało → co teraz robimy.
Niezmienniki kodu (błąd = P0): `CLAUDE.md`.

## UI i widoki

- Tryb do druku pokazuje starszy układ, a w Focus gubi paski (zgłoszone 23.12) → każdą zmianę UI sprawdzaj z `W`;
  nowy pasek lub panel z warunkiem `!isPrintMode` to świadoma decyzja, nie domyślny wyjątek.
- 2,5D samo przybliżało jednego zawodnika i pokazywało „Play again” przy jednej klatce (23.12) → testuj stany brzegowe:
  puste boisko, 1–2 zawodników, 1 klatka.
- Prawy klik i Focus dostały osobne, różne menu (23.12) → jedna akcja, jeden komponent na wszystkich urządzeniach.
- Kontrolki mniejsze niż 44 px na dotyku (audyt `TOUCH_TARGETS.md`) → sprawdzaj `pointer: coarse`.
- Emulacja to nie iPad: Pencil, dłoń i wielodotyk wymagają sprzętu → napisz w PR, czego nie sprawdzono
  (`IPAD_QA.md`).

- Między 768 a 1023 px (duży telefon w poziomie, wąskie okno) górny pasek nachodził na siebie, bo testy miały 390 i 1366
  (27.12) → układ sprawdzaj też na 768×700 myszą i 844×390 dotykiem.

## Funkcje i płatności

- Nowe panele pozwalały pobrać PDF bez Pro i poza limitem (przegląd PR #336) → każda nowa droga do eksportu
  lub zapisu przechodzi przez te same uprawnienia (`docs/ENTITLEMENTS.md`) albo jest jawną decyzją Krystiana.

- Strażnik opiekuna klubu blokował też `transfer_ownership()`, a test nie wywoływał tej funkcji (26.12) → każde nowe RPC
  dostaje test pgTAP, który je wywołuje i sprawdza udany wynik.

- Logowanie Google stanęło na produkcji (27.12): okno zamknięte tuż po `location.assign` cofało historię (`backStack`)
  i przerywało wyjście ze strony → gdy strona wychodzi na inny adres, nie zamykaj okien. W teście odpowiedź obcego
  serwera musi być opóźniona, bo natychmiastowa ukrywa błąd (`e2e/google-login`).

- Przycisk „Zapisz” był aktywny, zanim animacja była gotowa, a zapis kończył się po cichu (`return`) → przycisk,
  który nie ma jeszcze z czego działać, jest nieaktywny. W teście opóźnij fonty, bo z pamięci podręcznej błąd znika.

## Proces i agenci

- Netlify nie wysyła GitHubowi statusów wdrożeń: „automatyczny” smoke ruszał tylko po workflow migracji i sprawdzał
  starą stronę → test po wdrożeniu sam pyta stronę, który commit serwuje (`/version.json`).
- PR przemycił migrację na produkcję (#64) → przed merge przejrzyj `git diff --name-only origin/main...HEAD`.
- DeepSeek zmienił router spoza zakresu (#203) i skopiował istniejący licznik (#207) → czytaj cały diff;
  w zadaniu podaj pliki, sygnatury i czego nie ruszać.
- Na iPhonie dolny pasek „nie działał” tylko w podglądzie Netlify (#418): pusta nakładka Netlify Drawer (CSP
  blokuje jej treść) zjadała dotknięcia → chowamy ją w `index.css`, pilnuje `e2e/preview-drawer.spec.ts`.
- Dwóch agentów w jednym folderze przełączało sobie gałęzie → każdy we własnym `git worktree`.
- Pozostałe pułapki środowiska (Node, Netlify, Supabase, proxy): `COORDINATOR.md` §6.
