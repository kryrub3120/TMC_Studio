# Historia 25–28.12.2026

Co zrobiono i dlaczego. Bieżący stan jest w [`HANDOFF.md`](../HANDOFF.md), szczegóły zmian w
[`CHANGELOG.md`](../../CHANGELOG.md) i w opisach PR.

## 25.12: teksty prawne, błędy z testów, makiety

- Nowe teksty prawne, zgoda przy płatności i potwierdzenie umowy mailem (#376, #377, #375), bo przed startem
  sprzedaży potrzebne były teksty zgodne z prawem. Prawnik i księgowa ich przed publikacją nie widzieli.
- Skróty, chmurki i drobne błędy z testów na komputerze (#378).
- Krystian przyjął makiety: film i druk, napisy (ciemny pasek ze znacznikiem, z personalizacją), konspekt i lewe
  menu, telefon w pionie, cofanie, PDF-y i znak.

## 26.12: wdrożenie makiet (0.24.0)

- Film, GIF i obraz w kształcie boiska, okno zapisu, „Save image / PDF”, znak TMC na plikach (#380, #382, #385,
  #402, #403, #412). Bez osobnego „Drukuj” na pasku (decyzja Krystiana).
- Konspekt i lewe menu (#386, #389, #400), napisy (#387, #396, #405), telefon w pionie (#383, #395, #408).
- Jedna zasada X, „←” i „Wstecz” oraz kliknięć (#381, #394, #401, #409, #411), bo te same gesty działały różnie
  w różnych miejscach.
- Linki do animacji i ich lista (#372, #391, #404). Link nie wygasa, dopóki właściciel go nie wyłączy.
- Jeden żywy projekt całej aplikacji w `docs/projekt` (#406), żeby nic nie ginęło między kontami.
- KSeF w regulaminie i FAQ (#388), blokada zakupów z UK do rejestracji VAT (#397), mały dział Social Media
  (#413, #414). Wydanie 0.24.0 (#415).

## 27.12: urządzenia, TMC Admin, Team i Klub (0.25.0)

- Naprawy z testów na Macu i iPadzie, telefon i tablety z Androidem (#417, #418, #429, #430).
- Google Analytics po zgodzie (#420), wydruk sesji i kosz (#419), panel TMC Admin (#421, #428), drużyny, Team
  i Klub (#422, #424–#427), nowe okno logowania (#431). Wydanie 0.25.0 (#432).

## 27–28.12: poprawki po testach 0.25.0

Krystian przetestował 0.25.0. Zasada: jeden PR na obszar, scalane po kolei, po każdym krótka lista testów.

- #434: paczka poprawek (górny pasek, przerwany zapis filmu, komunikaty).
- #438 (najpilniejsze): skład i sztab przechodziły po wylogowaniu na następne konto w tej samej przeglądarce.
- #437: przy zakładaniu konta (także przez Google) nie było informacji o regulaminie ani maila. Prawnik
  potwierdził: zdanie bez pola do zaznaczenia, zapis wersji i godziny, mail „Witamy”.
- #439, #440: gładzik na Macu klatkował i był za mało czuły; język znikał z górnego paska po zalogowaniu i przy
  wejściu ze strony głównej.
- #436: na iPhonie strona się przybliżała i ucinała, a konto Pro mogło kupić Pro drugi raz.
- W toku w chwili pisania: przeglądanie sesji treningowej (#441, zastąpił #435).
- Powstała strona „Stan projektu” (`stan-projektu/`), bo Krystian chce jednej kartki: co jest, a czego nie ma.
