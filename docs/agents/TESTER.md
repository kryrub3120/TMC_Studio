# Współpraca z testerem (OpenCode)

Tester to **OpenCode z modelem DeepSeek**: agent wspomagający do drobnych zadań (klikanie po stronie, przeglądy,
proste ustawienia w panelach). Uruchamia go Krystian i Krystian go loguje; wyniki trafiają do czatu projektu.
Zadania pisze koordynator.

## Uwaga: prompt w głównym czacie uruchamia się sam

Od Krystiana (28.12): gdy OpenCode jest otwarty, śledzi główny czat projektu i od razu uruchamia wklejone tam prompty
z testami. Krystian nie musi ich przeklejać.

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

## Jak pisać zadanie

- Gotowy tekst do wklejenia, **każde zadanie osobno**, po polsku.
- Punkty z numerami z listy testów (`docs/HANDOFF.md` §4).
- Praca tylko na nowych projektach i sesjach „TEST” (na koncie Pro „TEST PRO”). Innych rzeczy nie zmienia i nie usuwa.
- Jasne „zatrzymaj się i napisz” (płatność, prośba o hasło albo kod, inne konto niż oczekiwane).
- Nic nie kupuje, nie publikuje, nie zmienia kodu, nie robi PR.
- **Nie dostaje** dostępu do Stripe, Supabase ani Netlify, żadnych kluczy, haseł ani danych klientów.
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

Bez wyniku, w tej kolejności:

| Konto | Nr | Zadanie | Stan |
| --- | --- | --- | --- |
| Pro | 9 | Testy na koncie Pro | przekazane |
| Free | 10 | Kosz (KO1–KO3, po #453) | wpisane w czacie projektu |
| Free | 6 | Konto darmowe i logowanie | przekazane (po zadaniu 10, bo się wylogowuje) |
| bez logowania | 5 | Przegląd stron w 3 językach | przekazane |
| bez logowania | 8 | Konkurencja i ceny | przekazane |
| Instagram | 4 | Literówka | przekazane |
| Team | 7 | Dwa konta naraz | na końcu, po uzgodnieniu z Krystianem |

## Teksty zadań bez wyniku

Do każdego dopisz format raportu z góry.

## Konto Pro

### 9. Testy na koncie z Pro (to, co zablokował plan darmowy)

```
KONTO: PRO. Jeśli zalogowane jest inne, zatrzymaj się i napisz.
Testujesz https://tmcstudio.app na testowym koncie z planem Pro, loguję je ja. Pracuj tylko na nowych projektach i sesjach „TEST PRO”. Innych rzeczy nie zmieniaj, nic nie kupuj, nie zmieniaj kodu.
M5. Ustawienia: dodaj logo klubu, zrób PDF sesji w kolorze i czarno-biały: logo jest i nie jest zniekształcone. Potem usuń logo.
M7. Usuń projekt, „Cofnij”, usuń znowu, przywróć z kosza: projekt wraca z całym rysunkiem.
M9. „Udostępnij”: „Utwórz link” nic nie pobiera, „Zapisz film” zapisuje film, który się odtwarza.
M10. Przeciągnij zawodnika i strzałkę daleko za linie: zatrzymują się niedaleko boiska.
P2. Animacja z 3 krokami: włącz 2,5D, odtwórz i zapisz film 2,5D.
S7. Sesja z własnym rysunkiem i animacją: utwórz link i otwórz w oknie prywatnym. Rysunek i animacja są widoczne, bez nazwisk, godziny i miejsca.
```

## Konto Free

### 10. Kosz (po #453)

```
KONTO: FREE. Jeśli plan konta jest inny, zatrzymaj się i napisz.
Testujesz https://tmcstudio.app na testowym koncie Free, loguję je ja. Najpierw odśwież stronę. Używaj tylko grafik „TEST”. Niczego nie kupuj.
KO1. Mając razem 3 grafiki, usuń otwartą: znika z boiska i otwiera się inna.
KO2. Zmień coś na boisku, potem przywróć usuniętą z kosza: wraca bez komunikatu o limicie.
KO3. Usuń otwartą i kliknij „Cofnij”: ta sama grafika wraca na boisko.
Jeśli konto ma 3 inne grafiki bez „TEST”, zatrzymaj się i napisz.
```

### 6. Konto darmowe i logowanie (okno prywatne)

```
KONTO: FREE, w oknie prywatnym. Jeśli plan konta jest inny, zatrzymaj się i napisz.
Testujesz https://tmcstudio.app w oknie prywatnym. Konto testowe z darmowym planem loguję ja. Tylko klikasz i zapisujesz wyniki, niczego nie kupujesz i nie zmieniasz kodu.
D1. Na koncie darmowym dodaj do składu 11 zawodników: wszyscy się zapisują i zostają po odświeżeniu.
D2. Spróbuj dodać dwunastego: jest jasny komunikat, a nie błąd.
D3. Kliknij zapis filmu 2,5D: pojawia się propozycja Pro. Zamknij ją, tablica zostaje bez zmian.
L2. Wyloguj się, kliknij „Google” i wróć „wstecz” bez logowania: okno wraca z komunikatem.
L4. Zaloguj się adresem test@example.com i zmyślonym hasłem, jeden raz: komunikat jest po polsku i zrozumiały.
```

## Bez logowania

### 5. Przegląd stron w trzech językach

```
BEZ LOGOWANIA, w oknie prywatnym. Nie wylogowuj konta w zwykłym oknie.
Przejrzyj w przeglądarce, bez logowania, strony: https://tmcstudio.app, https://rondopedia.com, https://throwinpedia.com, https://defensopedia.com, https://tacticsmadeclear.store.
Każdą sprawdź po polsku, angielsku i hiszpańsku, w szerokości 1440 px i 390 px. Otwórz stronę główną, cennik, blog, regulamin, politykę prywatności i 3 przykładowe ćwiczenia, jeśli są.
Szukaj: martwych linków, tekstu w złym języku, literówek, uciętych lub nachodzących napisów, brakujących obrazków, różnych cen za to samo w różnych miejscach.
Nie kupuj, nie wysyłaj formularzy, nie zapisuj się do newslettera, nie zmieniaj kodu.
„Wkrótce” przy zakupie Defensopedii jest celowe.
Wynik: tabela z adresem, językiem, szerokością, opisem problemu i zrzutem. Najpierw rzeczy poważne. Osobno napisz, czego nie sprawdziłeś.
```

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
