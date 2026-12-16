# C8-2 — raport z 16 grudnia 2026

Kontrolę rozpoczęto na `8705d92`. Po aktualizacji do `adb203c` powtórzono trzy
zestawy Playwright oraz rejestrację, zapis planu i wywołanie druku. Pomiędzy tymi
wersjami nie zmieniły się aplikacje, pakiet site-kit ani funkcje Netlify.

## Ścieżki z WORKFLOWS.md

Ręczna kontrola w Chromium przez Playwright, język polski, widoki 390 × 900 i 1440 × 900.
Plan i cennik sprawdzono w Rondopedii, a e-book w sklepie.

| Ścieżka | Wynik | Co poprawione |
| --- | --- | --- |
| Rejestracja e-mailem | Obie szerokości OK. Nowy adres, link z Mailpit, powrót przez PKCE do karty R-001. | Bez zmian |
| Plan treningu | Obie OK. Dodano R-001 z karty, zapisano plan na 10 min, odczytano go w podglądzie wydruku. | Bez zmian |
| Druk A4 | Obie OK. Przycisk wywołał `window.print`. Osobno sprawdzono oba PDF-y z Chromium. Każdy miał jedną stronę A4 z nazwą planu, ćwiczeniem, czasem i kodem QR. | Bez zmian |
| Cennik → Stripe Sandbox | 390 px OK miesięcznie (19 zł), 1440 px OK rocznie (190 zł). W obu sesjach Rondopedia Premium z 7 dniami próby. | Bez zmian |
| E-book „50 rond na cały sezon” | Obie OK. Zgoda, zapis (202), otwarcie linku, kliknięcie „Potwierdź zapis” (200). W bazie oba wpisy mają datę potwierdzenia. | Bez zmian |

## Warunki i granice kontroli

- Lokalny Supabase z migracjami repozytorium i testową skrzynką Mailpit. W serwowanych
  fiksturach podmieniono konfigurację Supabase i powiązano identyfikator R-001 z UUID
  lokalnego rekordu. Przeglądarka korzystała z lokalnej obsługi żądań i przekierowań.
- Lokalna funkcja `create-checkout` dostała adresy powrotu z dozwolonej domeny Rondopedii
  i użyła klucza testowego. Kontrola kończyła się na ekranie Stripe Sandbox.
  Nie zatwierdzano płatności ani nie sprawdzano webhooka.
- Funkcje `subscribe` i `confirm-subscription` działały lokalnie. Link pochodził z treści
  wiadomości przechwyconej przed wysłaniem do Postmark. Dostarczalność poza środowiskiem
  lokalnym i druk na fizycznej drukarce pozostają poza zakresem.

## Automatyzacja

Playwright uruchomiono na Node 20.19.2. Do testów układu skopiowano osobno dla każdej
aplikacji zawartość `test-results/a11y/dist/` do jej `dist/` w izolowanym worktree.
Tych plików nie należy wdrażać.

| Polecenie | Wynik |
| --- | --- |
| `pnpm e2e:sites` | 9/9, trzy witryny w PL, EN i ES z symulowanymi usługami |
| `pnpm e2e:site-a11y` | 27/27, axe i klawiatura na 390 i 1440 px, próg serious/critical |
| `pnpm exec playwright test -c e2e/content-mobile` | 6 zaliczonych, 6 celowo pominiętych. Układ 360 px na trzech witrynach i potwierdzenie e-booka w trzech językach tylko w sklepie. |
