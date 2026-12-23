# Droga do Pro: opis do wdrożenia

Makieta (klikalna): https://claude.ai/artifact/MTxzCeeBgzgKQW6oZ34QeQ, źródło obok w `docs/handoff/makiety/droga-do-pro/`.
Stan kodu: origin/main `9332bdc`. Ustalenia z kodu: `docs/handoff/audyt-droga-do-pro.md`.
Zasady i siatka testów: `docs/handoff/integracja-edytora.md`.

Decyzja (Krystian, 23.12.2026): okno Pro w opcji A, pasek pod animacją. Opcji B i C nie wdrażać.
Reszta opisu to propozycja pokazana w makiecie. Krystian jej nie odrzucił, ale nie zatwierdzał punkt po punkcie.

Decyzja (Krystian, 23.12.2026): darmowe konto NIE dostaje filmu w 2,5D na próbę. Oglądanie 2,5D zostaje dla wszystkich, zapis tylko w Pro.

## Wspólne dla każdej opcji
1. Od drugiego ruchu jest odtwarzanie. Po pierwszym odtworzeniu w edytorze nad dolnym paskiem pojawia się „Zobacz to w 2,5D”.
2. Eksport to pasek na dole, animacja gra nad nim. Kolejność: film w 2,5D (Pro), film z góry (darmowe konto), GIF (darmowe konto), obraz (bez konta), PDF (Pro).
   Makieta pokazuje pięć głównych formatów. JPG i „wszystkie kroki” nadal muszą być dostępne, nie usuwać ich przy okazji.
3. Film: wybór Poziomo / Pionowo, domyślnie jak ekran. `exportVideo` ma już `portrait`. Kwadratu nie ma.
4. Pokaz nie zamyka się przy Pro ani przy logowaniu (dziś zamyka go `ShowHost.tsx`).
5. Gość: konto, potem płatność, w tym samym miejscu ekranu. Do zapisu filmu z góry wystarcza darmowe konto.
6. Zamiar trzeba zapamiętać przed przejściem do Stripe i przed logowaniem: projekt, krok, format, kształt, widok. Strona ładuje się od nowa. Dokument musi być wcześniej zapisany.
7. Powrót po zakupie: ten sam pokaz, „Płatność przyjęta, włączam Pro”, potem zapis startuje sam. Na dotyku udostępnienie wymaga drugiego stuknięcia.
   Gdy webhook się spóźnia, sprawdzać dłużej niż dzisiejsze 3 próby. Tego opóźnienia makieta nie pokazuje osobno.
8. Rezygnacja w Stripe: wraca okno Pro z tekstem „Płatność przerwana, animacja czeka”.
9. Cennik: na telefonie i iPadzie Pro pierwszy, przewijanie, stały krzyżyk, w karcie Pro gra animacja użytkownika. Ceny i lista funkcji bez zmian.

## Opcje okna Pro
- A: pasek pod animacją. WYBRANA. Używa jej też PDF.
- B i C: odrzucone, w makiecie zostają tylko do porównania.

## Otwarte pytania do Krystiana
- „Priorytetowe wsparcie” jest na dzisiejszej liście Pro, więc zostało. Do potwierdzenia, czy je dajemy.

## Czego makieta nie pokazuje
- Prawdziwego Stripe, okna udostępniania, błędu zapisu, zajętego e-maila.
- Stanu Pro bez okna zakupu jako osobnego ekranu (właściwość `acct` = `pro` w makiecie).
- Pokazu z jednym krokiem: to grafika, zapisuje się obraz.
- EN i ES. Najdłuższe napisy trzeba sprawdzić.
