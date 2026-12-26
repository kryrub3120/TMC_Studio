# Lista udostępnionych linków w panelu konta: wdrożenie (Sonnet)
Makieta: część „Lista linków” na tej samej stronie co zapis i PDF (`index.html`).
Status: ZAAKCEPTOWANE przez Krystiana 26.12.2026, 14:51 („Wdrażaj, link bez terminu”). Życzenie (26.12.2026, 14:47): lista i zarządzanie linkami; pytał, jak długo link ma być ważny.
Kod sprawdzony na main 26.12.2026. To punkt 3 („Udostępnione”) z opisu udostępniania.

## Ważność
Bez terminu, dopóki właściciel nie wyłączy linku. Tak już działa baza: `shared_animations` nie ma daty końca. Lista mówi to pierwszym zdaniem. Wyboru terminu nie robić, chyba że Krystian o to poprosi.
Link znika też po usunięciu projektu i konta (`ON DELETE CASCADE`).

## Wejścia
- Panel konta, nowy wiersz „Shared links / Udostępnione linki” pod „Konto”, z liczbą linków. Tylko po zalogowaniu (`ACCOUNT_VIEWS`).
- Udostępnij, karta linku: „All your links (5)”. Przy błędzie `share_limit` ten sam przycisk obok komunikatu.
- Podstrona ma „← Account” po prawej, z zasad cofania. Wstecz i Esc: pytanie, podstrona, konto, zamknięcie. Wejście z Udostępnij: powrót prowadzi do Udostępnij, więc przycisk ma tam „← Share”.

## Wiersz
- Podgląd 1200x630 zmniejszony do 104x58, nazwa z chwili udostępnienia, „Shared” z datą albo „Updated”, gdy `updated_at` jest późniejsze niż `created_at`, i widok. Data w języku aplikacji. Najnowsze na górze (`updated_at`).
- „Copy link”: przycisk zmienia się na „✓ Copied”. Gdy schowek odmówi, pokazać adres do zaznaczenia.
- „Open”: strona `/a/:id` w nowej karcie.
- „Turn off”: pytanie z nazwą tablicy, „Cancel” i „Turn off”, wzór `showConfirmModal`. Bez X. Po potwierdzeniu wiersz znika i jest „Link turned off.”. Błąd: wiersz zostaje, komunikat z „Spróbuj jeszcze raz”.
- Cofnąć się nie da: `revoke_shared_animation` kasuje kopię i nazwę. Ponowne udostępnienie daje nowy adres. Pytanie mówi to wprost.

## Licznik
- Darmowe konto: „5 of 20” i pasek. Przy 20: karta „All 20 links are in use” z „See Pro”.
- Pro i klub: sama liczba. Limit w bazie to 500; pokazać „480 of 500” dopiero od 450. Progi są tylko w `share_animation`, w aplikacji trzymać je w jednej stałej.
- Konto po Pro może mieć więcej niż 20: „34 of 20” nie pokazywać, tylko liczbę i kartę o limicie. Istniejące linki działają dalej.

## Dane
- Właściciel ma już `SELECT` na swoich wierszach, migracja nie jest potrzebna. Lista: `id, title, view, created_at, updated_at`, `revoked_at is null`. NIGDY `payload` ani `preview` w tym zapytaniu (do 500 kB i 400 kB na wiersz).
- Podgląd osobno, dla wierszy widocznych na ekranie (`get_shared_preview`). Brak podglądu: samo boisko.
- Po 20 wierszy, dalej „Pokaż więcej”.
- `sharedAnimations.ts`: dodać `listSharedAnimations`, także dla kont testowych (`devShares`).
- Stany: wczytywanie (szare wiersze), błąd z „Spróbuj jeszcze raz”, pusty z „Share this board”.
- Wyłączenie linku otwartej tablicy ma też zaktualizować kartę w Udostępnij.

## Testy (bez zmiany mają nie przechodzić)
- Udostępnij, wejdź na listę, skopiuj, wyłącz: `/a/:id` przestaje działać, licznik spada, Udostępnij znów proponuje nowy link.
- „Cancel”, Esc i wstecz w pytaniu niczego nie wyłączają.
- Lista nie pobiera `payload`. Obce linki się nie pokazują (pgTAP, jeśli nie ma).
- 0, 5, 20 i 34 linki na darmowym koncie; Pro. Długie nazwy. EN, PL, ES. 1440x820, 1180x820, 820x1180, 390x844, jasny motyw.
