# Droga do Pro: ustalenia z kodu dla makiety

Zgoda Krystiana: karta z 2026-12-23, "Poprawki + makieta drogi do Pro". Audyt: https://claude.ai/artifact/J8crDs85TFbwPcTpYVXN1f
Stan: origin/main `9332bdc`. Makieta nie jest zaczęta. Pilne błędy cennika naprawia osobny wątek (`pilne-poprawki.md`).

## Dzisiejsza ścieżka
- Pokaz: `apps/web/src/stage/AnimationShow.tsx` + `show.css` (nowy styl: tło #0b1220, akcent #75efd0 z tekstem #092d28). Otwiera go `usePlaybackStore.setShowOpen(open, still)`.
- Kłódki: `videoLock` i `pictureLock`. Gość: konto. Free: 2D zapisuje, 2,5D wymaga Pro. Pro: wszystko. Oglądać 2,5D może każdy.
- `ShowHost.tsx`: "Zobacz Pro" woła `close()` i otwiera ogólny `PricingModal`; "Zaloguj się" też zamyka pokaz. Nie zapamiętuje się, co użytkownik chciał zapisać.
- Zakup: `PricingModal` -> `/.netlify/functions/create-checkout` -> Stripe -> `/board?checkout=success` -> `usePaymentReturn` (do 3 prób, webhook bywa później) -> `UpgradeSuccessModal`. Strona ładuje się od nowa, więc powrót do zapisu wymaga zapamiętania zamiaru. Dla gościa zamiar zakupu trzyma już `tmc-pending-upgrade` w `AppShell.tsx`.
- Menu eksportu (TopBar): PNG, PNG wszystkie kroki, JPG, PDF (Pro), GIF, SVG. Brak MP4 i 2,5D. Menu zmienia też wątek "Napraw eksport, druk i 2,5D".

## Wideo
- `stage/exportVideo.ts`: MP4 1080p, 30 kl./s; zapas WebM, potem GIF. Pion/poziom to parametr `portrait`, dziś liczony z proporcji okna w `save()` i `savePicture()`. Renderer przyjmuje dowolny rozmiar, więc wybór formatu jest mały. Kwadratu nie ma: trzeba dodać rozmiar i sprawdzić kadr.
- Na dotyku działa udostępnianie systemowe, ale po przygotowaniu pliku potrzebne jest drugie dotknięcie. Na komputerze plik się pobiera.
- Eksport trwa i pokazuje procenty. Zamknięcie pokazu go przerywa.

## Ceny i zasady, których nie zmieniać bez Krystiana
- Pro 29 zł/mies., 290 zł/rok; Team 99/990 zł; poza PL $9/$90 i $29/$290 (`pricingConfig.ts`).
- TMC Studio Pro nie ma okresu próbnego w kodzie. 7 dni próby mają biblioteki i Pass. Nie obiecywać próby.
- Znak TMC jest w każdym planie, także Pro. "Bez znaku" nie jest korzyścią Pro.
- Team nie ma wspólnych projektów. "Priorytetowe wsparcie" jest niepotwierdzone.
- Otwarte: jedno darmowe wideo 2,5D na próbę (moja propozycja, Krystian jeszcze nie odpowiedział).

## Do objęcia makietą
Wideo w eksporcie; wybór pion/poziom; okno Pro z animacją użytkownika w tle; logowanie i cennik w stylu edytora; powrót do zapisu po zakupie, także gdy aktywacja się opóźnia lub zakup anulowano; stany gość/Free/Pro; komputer, iPad, telefon; jasny motyw; dłuższe napisy EN i ES.
Pokaz z jednym krokiem to grafika: zapis obrazu, bez wideo.
Zrzuty dzisiejszego stanu: obok, w tym folderze.
