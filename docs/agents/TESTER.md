# Współpraca z testerem (OpenCode)

Tester to **OpenCode z modelem DeepSeek**: agent wspomagający do drobnych zadań (klikanie po stronie, przeglądy,
proste ustawienia w panelach). Uruchamia go Krystian i Krystian go loguje; wyniki trafiają do czatu projektu.
Zadania pisze koordynator.

## Uwaga: prompt w głównym czacie uruchamia się sam

Od 28.12 zlecenia przekazuje skrypt z czatu koordynatora: blok od linii „Zlecenie testowe” (z linią `KONTO: FREE`, `PRO`,
`TEAM` albo `BRAK`) do linii „Koniec zlecenia”. Jedna wiadomość to jedno zlecenie. Szczegóły: `docs/HANDOFF.md` §3.

Nasze zalecenia z tego wynikające (nie są słowami Krystiana):

- Każdy blok z promptem w głównym czacie traktuj jak uruchomiony. Wstawiaj tylko zadania gotowe i bezpieczne.
- Testy zmian zlecaj dopiero po wdrożeniu zmiany na stronę.
- Każdy prompt ma warunki zatrzymania i mówi, jakie konto ma być zalogowane; przy innym każe się zatrzymać.
- Szkice i propozycje opisuj słowami, bez bloku z promptem.

## Podział testów na konta

Zasada od Krystiana (28.12): testy zawsze dzielimy na konto **Pro**, **Free** i **Team** i oznaczamy konto.
Wylogowywanie jednego konta i logowanie drugiego w tej samej przeglądarce robi problemy, więc idziemy po kolei:

1. wszystko na **Pro**, aż zrobione,
2. potem wszystko na **Free**,
3. potem **Team**.

**Nigdy dwa konta równolegle** (Krystian, 28.12): zamykamy temat na jednym koncie, dopiero potem następne, inaczej
tester wylogowuje się z aplikacji. Nasz wniosek: OpenCode uruchamia prompty od razu, więc koordynator wkleja w czacie
jedną grupę naraz, a następną dopiero po wyniku poprzedniej. Zadanie 7 (dwa konta naraz) łamie tę zasadę z natury:
jest osobne, na samym końcu i tylko po uzgodnieniu z Krystianem.

Każdy tekst zaczyna się od oznaczenia konta. Zadania bez logowania trzymamy osobno i puszczamy w oknie prywatnym,
bez wylogowywania otwartego konta. Tak samo układamy listy testów dla Krystiana.

**Logowania przez Google nie zlecamy testerowi:** jego przeglądarka ma aktywną sesję Google i „Kontynuuj z Google”
od razu loguje to konto (28.12, L2: zalogowało się konto Pro). „Wstecz” od Google sprawdza Krystian.

## Jak pisać zadanie

- Gotowy tekst do wklejenia, **każde zadanie osobno**, po polsku.
- Punkty z numerami z listy testów (`docs/HANDOFF.md` §4).
- Praca tylko na nowych projektach i sesjach „TEST” (na koncie Pro „TEST PRO”). Innych rzeczy nie zmienia i nie usuwa.
- Jasne „zatrzymaj się i napisz” (płatność, prośba o hasło albo kod, inne konto niż oczekiwane).
- Nic nie kupuje, nie publikuje, nie zmienia kodu, nie robi PR.
- **Nie dostaje** dostępu do Stripe ani Supabase. Netlify tylko w zadaniach, na które Krystian się zgodzi.
  Żadnych kluczy, haseł ani danych klientów.
- Do testów konto testowe, nie główne konto Krystiana.

Na końcu każdego zadania dopisz format raportu:

```
Na początku raportu podaj: plan konta, liczbę projektów, przeglądarkę i wersję z „Co nowego”.
Odpowiedz listą: numer, „ok”, „źle” albo „nie dało się sprawdzić”. Nie zgaduj.
Przy „źle” podaj: dokładne kroki od początku, pełny tekst komunikatu, czy po odświeżeniu dzieje się to samo,
godzinę i zrzut ekranu.
Powtórz każdy błąd drugi raz, zanim go zgłosisz.
```

Zrzuty zostają na dysku Krystiana: poproś, żeby wrzucił do czatu te z błędami.

## Co zrobić z wynikiem

- „ok” zaznaczamy jako **„sprawdził OpenCode”**. To nie jest potwierdzenie Krystiana (stan `ok` na „Stanie projektu”
  zostaje dla tego, co sprawdził sam).
- Błąd: najpierw odtwarzamy sami, potem przyczyna i propozycja. Kod po zgodzie Krystiana.
- Poprawki z jednej rundy w **jeden PR**.
- Potem aktualizujemy „Stan projektu” i listę testów.

## Stan zadań (28.12.2026)

Zrobione:

| Nr | Zadanie | Wynik |
| --- | --- | --- |
| 1 | Postmark: strumień Broadcast | zrobione (strumień istnieje) |
| 2 | Buffer: kanały | zrobione (Instagram, TikTok, X) |
| 3 | Testy na Macu (konto Free) | M7 źle (poprawione w #453, sprawdza to zadanie 10), S7 bez rysunków; reszta M2–M8, S1–S10 bez S5 ok |
| 9 | Testy na koncie Pro | 28.12: M5, M7, M9, M10, P2, S7 ok (sprawdził OpenCode; Chrome, 0.25.0). Szło na koncie Krystiana z jego projektami, nie na osobnym testowym |
| 10 | Kosz na koncie Free | 28.12: KO1–KO3 ok |
| 6 | Konto darmowe i logowanie | 28.12: D1, D3, L4 ok; D2 źle (przy 11 zawodnikach brak widocznego komunikatu); L2 nie dało się sprawdzić. D2 poprawione w #458; 28.12 OpenCode ok (Free, Chrome w szerokości telefonu), prawdziwy telefon i iPad niesprawdzone |
| 5 | Przegląd stron w 3 językach | 28.12: 7 błędów (cennik, łamane wyrazy, literówka), poprawione; USD/EUR po hiszpańsku załatwił #454 |
| 11 | N1–N9 na koncie Free | 28.12: ok (Chrome, 1440 px), bez PDF tablicy (Pro). Przy okazji znaleziona kopia tablicy, poprawka #464 |
| 14 | Powtórka 7 błędów z zadania 5 | 28.12: ok, bez logowania, 390 i 1440 px |

Bez wyniku, w tej kolejności:

| Konto | Nr | Zadanie | Stan |
| --- | --- | --- | --- |
| Postmark i Netlify | 12 | Identyfikator strumienia Broadcast z Postmarka jako `POSTMARK_BROADCAST_STREAM` w Netlify (tylko Production) i wdrożenie | czeka na wynik |
| Google | 13 | Konto usługi Google: rola przeglądającego w Analytics i pięciu domenach Search Console, włączenie dwóch API | czeka na wynik |
| bez logowania | 8 | Konkurencja i ceny | w toku |
| Instagram | 4 | Literówka | przekazane |
| Team | 7 | Dwa konta naraz | na końcu, po uzgodnieniu z Krystianem |

## Teksty zadań bez wyniku

Do każdego dopisz format raportu z góry.

## Bez logowania

### 8. Konkurencja i ceny

```
BEZ LOGOWANIA, w oknie prywatnym. Nie wylogowuj konta w zwykłym oknie.
Zbadaj w przeglądarce narzędzia do rysowania ćwiczeń i taktyki piłkarskiej: TacticalPad, Coach Tactic Board, Once Sport, SoccerTutor Tactics Manager, Tactical-Board.com, Planet Training i 3 inne, które znajdziesz.
Dla każdego podaj z linkiem do źródła: cenę miesięczną i roczną, co jest za darmo, okres próbny, animacje, 3D lub 2,5D, eksport filmu, PDF sesji, pracę zespołową, gotową bibliotekę ćwiczeń, języki, aplikację na iPada.
Porównaj z https://tmcstudio.app i cennikiem na tej stronie.
Na końcu: 5 rzeczy, które mają inni, a TMC nie, i 5, w których TMC jest lepsze.
Nie zakładaj kont, nie kupuj, nie podawaj danych. Jeśli ceny nie widać, napisz „brak na stronie”, nie zgaduj.
```

## Instagram (nie dotyczy kont TMC)

### 4. Instagram, literówka

W miejsce `STARA` i `NOWA` wstaw nazwy (podaje je Krystian, nie zapisujemy ich tutaj).

```
KONTO: tylko Instagram, bez logowania do TMC Studio.
Pracujesz w przeglądarce. Jestem zalogowany na Instagramie na koncie „STARA”.
1. Sprawdź, że aktywne jest to konto. Jeśli inne, zatrzymaj się.
2. Edytuj profil → nazwa użytkownika: zmień na „NOWA”.
3. Jeśli jest zajęta, sprawdź warianty, które Ci podam, ale nic nie zapisuj, tylko napisz, co jest wolne.
4. Popraw tę samą literówkę w wyświetlanej nazwie i opisie, jeśli tam jest.
Nic nie publikuj i nie zmieniaj innych ustawień. Jeśli Instagram prosi o kod lub hasło, zatrzymaj się i napisz.
```

## Na samym końcu, po uzgodnieniu z Krystianem: konto Team, dwa konta naraz

### 7. Dwa konta, wspólna praca

```
KONTO: TEAM (dwa konta w jednym Teamie). Jeśli plan jest inny, zatrzymaj się i napisz.
Testujesz https://tmcstudio.app na dwóch kontach testowych: A w zwykłym oknie, B w oknie prywatnym. Loguję je sam. Oba są już w jednym Teamie; jeśli nie są, zatrzymaj się i napisz.
Pracuj tylko na nowych projektach i sesjach „TEST”. Niczego innego nie zmieniaj, nie usuwaj i nie kupuj.
K3. Otwórz tę samą sesję TEST na A i B, wpisz coś w różnych polach: po odświeżeniu oba wpisy zostają.
K4. Otwórz tę samą grafikę: A rysuje, B widzi to na żywo i może „Przejąć rysowanie”.
K5. Na A: Biblioteka → „Daj Teamowi”. Na B grafika się pojawia.
```
