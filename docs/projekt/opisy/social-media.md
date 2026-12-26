# Social Media w panelu administratora

Krystian wybrał 26.12.2026 mały dział („Tak, mały dział”): `#plan` i `#nowa`. `#start` jest odłożone. Klikalne źródło: `docs/handoff/makiety/social-media/index.html`
(`#plan`, `#nowa`, `#start`).

## Ocena

Pełny moduł z koncepcji: nie teraz. Warto zrobić mały dział, który planuje publikacje i liczy konta z linków.
Publikowanie i odpowiedź na „START” na próbę załatwiają gotowe narzędzia.

| Część koncepcji | Ocena | Dlaczego |
| --- | --- | --- |
| Linki kampanii i liczenie kont | Tak, najpierw | Tego nie da żadne narzędzie z zewnątrz, a dziś nie wiemy, skąd przyszło konto |
| Plan tygodnia, opis, film do pobrania | Tak, w tym samym kroku | Mało pracy, bez zgód platform |
| Podpowiedzi AI w panelu | Później | Opisy można dziś pisać w Claude, w panelu dochodzi klucz, budżet i limity |
| Publikowanie przez API Instagrama | Później | Planer w Meta Business Suite albo Metricool robi to bez kodu |
| „START” i prywatna wiadomość | Później, po próbie | Powiadomienia o komentarzach wymagają Advanced Access, czyli App Review i weryfikacji firmy |
| TikTok i X przez API | Nie | TikTok odrzuca narzędzia tylko dla własnych kont, X liczy 0,20 USD za post z linkiem |

## Co już jest w repo

- Panel ma role, dziennik zmian i dział Newsletter, który jest dobrym wzorem (`apps/admin/src/Newsletter.tsx`).
- Netlify uruchamia `service-check` co 5 minut, więc zadanie w tle jest możliwe. Nie ma kolejki zadań ani webhooków Mety.
- `track(EVENTS.SIGNUP)` działa tylko przy koncie na e-mail i tylko po zgodzie na statystyki. Konto przez Google
  zapisuje się jako `auth_success`, tak samo jak zwykłe logowanie. Źródła konta nie ma w bazie.

## Pierwszy krok (przyjęty)

1. Krótkie linki `tmcstudio.app/r/<kod>`: zliczają wejście i przekierowują tylko na nasze strony.
2. Kod przy zakładaniu konta (e-mail i Google), ostatni kliknięty link z 7 dni, raz na konto. Zapis kodu w przeglądarce
   i podstawę prawną sprawdzić z prawnikiem, bez zgody konto trafia do „Nie wiadomo”.
3. Strona `tmcstudio.app/ig` z ostatnimi animacjami. Link w opisie rolki nie jest klikalny, więc bio prowadzi tutaj,
   a każda animacja ma własny kod.
4. Dział „Social Media” dla właściciela: plan tygodnia, nowa publikacja, wyniki.

Kolejność PR-ów: najpierw linki i zapis źródła konta (migracja, pgTAP, funkcja), potem ekrany działu, na końcu `/ig`.
Zapis źródła konta jest wyłączony, dopóki Krystian nie potwierdzi podstawy prawnej; same wejścia liczą się bez danych osoby.
Link przyjmuje tylko adresy naszych stron, nigdy dowolny adres. Przyciski „Zaproponuj opis”, „Skróć” i „Po angielsku”
wymagają AI, więc w pierwszej wersji ich nie ma. Migracja na produkcję tylko po osobnym „tak” Krystiana.

## Kiedy wrócić do „START” i publikowania z panelu

Po czterech tygodniach regularnych publikacji, gdy komentarzy jest za dużo na ręczne odpowiedzi, a linki pokazują,
że Instagram daje konta.

## Źródła

- [Meta: wymagania webhooków Instagrama](https://developers.facebook.com/documentation/instagram-platform/webhooks/setup)
- [Meta: prywatne odpowiedzi](https://developers.facebook.com/documentation/instagram-platform/private-replies)
- [TikTok: zasady](https://developers.tiktok.com/doc/content-sharing-guidelines)
- [X: ceny](https://docs.x.com/x-api/getting-started/pricing)
- [Metricool: plan darmowy](https://help.metricool.com/en/article/main-differences-between-free-and-paid-plans-bl0v9/)

## Wdrożenie (#414)

Zrobione: linki `/r/<kod>`, strona `/ig`, ekrany `#social` (plan i publikacja) w TMC Admin. Źródło konta jest w bazie i w Studio,
ale wyłączone. Włączenie po potwierdzeniu podstawy prawnej: migracja z `GRANT EXECUTE ON FUNCTION
public.claim_signup_source(TEXT, TIMESTAMPTZ) TO authenticated`, `VITE_SOCIAL_SOURCE=true` w Netlify, polityka prywatności
i pole w eksporcie danych konta. Inaczej niż w makiecie: film zapisuje się w Studio, nie ma „Dodaj plik” ani przycisków AI.
