# Zasady edytora — uzgodnione z Krystianem

Wartości ogólne: `AGENTS.md` §0. Tu są konkretne decyzje o edytorze (stan 2026-12-23).
To cel przebudowy, **nie opis obecnego kodu** — część nie jest jeszcze wdrożona.
Nowa decyzja = dopisz tutaj w tym samym PR.

## Zdecydowane

- Boisko zawsze wyeksponowane.
- Prawy przycisk myszy otwiera menu radialne jak na iPadzie, nie pionową listę.
- Jeśli skład to kafelki z koszulkami, układają się poziomo, nie pionowo.
- 2,5D: jedna klatka = grafika (bez „Play again”), animacja od dwóch klatek.
- 2,5D pokazuje całe wybrane boisko; kamera nie robi sama zbliżenia bez możliwości oddalenia.
- Każda zmiana sprawdzana na komputerze, telefonie, iPadzie i w trybie do druku.
- Biblioteka, skład, ćwiczenie, konspekt i ustawienia: łatwe do klikania, nowoczesne na iPada i komputer.
- W konspekcie datę wybiera się z kalendarza, domyślnie dziś albo jutro.

## Kierunek do potwierdzenia na makiecie

- Jeden edytor: widok zwykły wygląda i działa jak Focus, a Focus tylko chowa belki (ten sam dolny pasek).

## Sterowanie: mysz, gładzik, dotyk, rysik, telefon

Zasada (Krystian, 23.12): każde urządzenie pracuje inaczej i każde ma być przemyślane. Nie wszystko wdrażamy od razu,
ale przy każdej zmianie interakcji wiemy, co robi na każdym z nich, i nie psujemy tego, co działa.
Zmieniasz gest, klik lub skrót = popraw tabelę w tym samym PR.

### Działa dziś

Spisane z kodu (`main`, 23.12) i `docs/agents/IPAD_TOUCH.md`, **nie sprawdzone ręcznie na sprzęcie**.

| Wejście | Działanie |
| --- | --- |
| Lewy klik | Zaznaczenie (`⌘`/`Ctrl`/`Shift` dodaje do zaznaczenia); klik w puste boisko odznacza |
| Lewy + przeciągnięcie | Przesunięcie elementu; na pustym boisku zaznaczenie ramką, a po powiększeniu przesuwanie widoku |
| `Spacja` + przeciągnięcie | Przesuwanie widoku |
| Dwuklik | Na zawodniku szybka edycja numeru; na elemencie zakładka właściwości; kończy strefę wielokątną |
| Prawy klik | Menu kontekstowe (pionowa lista — do zmiany) |
| Kółko nad zaznaczonym elementem | Zmiana rozmiaru |
| `⌘`/`Ctrl` + kółko | Zoom w miejscu kursora (szczypanie na gładziku w Chrome i Firefox działa tą samą drogą) |
| `Alt` + kółko | Obrót zaznaczonych zawodników |
| Dotyk: stuknięcie zawodnika / dwa na boisku / przytrzymanie 500 ms | Menu kołowe zawodnika / menu dodawania / menu |
| Dotyk: dwa palce | Zoom i przesuwanie widoku |
| Dotyk: stuknięcie 2 lub 3 palcami | Cofnij / ponów |
| Rysik | Jak palec; w „Rysuj” jest tryb „Tylko rysik” |
| Telefon | Te same gesty dotykowe; Focus nie włącza się sam (tylko na tablecie) |

### Cel na później (niezrobione albo niepotwierdzone)

- **Mysz:** prawy klik = menu radialne jak na iPadzie.
- **Gładzik Mac:** przesuwanie dwoma palcami bez klawiszy (dziś samo przewijanie nie rusza widoku); szczypanie w Safari
  (w kodzie nie ma obsługi gestów Safari); ustalić, które gesty i skróty Maca obsługujemy.
- **iPad / tablet:** z rysikiem i bez równie wygodnie; ignorowanie dłoni i wielodotyk sprawdzić na sprzęcie (`IPAD_QA.md`).
- **Telefon:** najpierw oglądanie i pokazywanie, potem przesuwanie: ćwiczenie w Focus, odtworzenie animacji,
  szybki eksport. Rysowanie na telefonie nie jest priorytetem.

## Współistnienie pasków, tabela ekranów, testy przed scaleniem

Do uzupełnienia po przeglądzie integracji nowego edytora. Dopisuj tutaj, nie w nowym pliku.
