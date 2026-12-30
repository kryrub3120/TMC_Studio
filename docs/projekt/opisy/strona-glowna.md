# Strona główna: 5 wersji do wyboru

Stan: propozycja, Krystian wybiera. Kod zaczyna się po wyborze, w osobnym wątku na Sonnecie.

- Całe strony, komputer i telefon, na żywo: https://claude.ai/artifact/TYGBBj4BjCCxSRUjEfqiL5 (konto B).
- Źródła: `docs/handoff/makiety/strona-glowna/` (`node gen.mjs` robi `strona/a.html` do `e.html`). Obrazy i filmy (`strona/m/`) są poza
  repo, we wspólnych plikach projektu. Filmy to te same pliki co w `apps/web/public/landing`.

| Wersja | Pomysł |
| --- | --- |
| A. Film | Gotowy efekt od pierwszej sekundy, duży film, potem trzy akcje. |
| **B. Boisko na wejściu (polecana)** | Odwiedzający przesuwa zawodnika na stronie, akcja biega, potem 2,5D i „Zapisz film”. |
| C. Tydzień trenera | Od pomysłu w niedzielę do treningu i odprawy, na osi czasu. |
| D. Trener, sztab, klub | Trzy wejścia, każde z własnym filmem i ceną. |
| E. Krótka | Kilka ekranów pod telefon, reklamy i rolki. |

## Ustalenia wspólne dla każdej wersji

- Ceny i zakres planów są dzisiejsze. Makieta ich nie zmienia.
- Plan Pro ma napis „Polecany”, nie „Najpopularniejszy”.
- Wszędzie „2,5D”, nie „3D”.
- Bez opinii, liczb klientów i logo klubów, dopóki nie są prawdziwe.
- Żółte znaczniki „Film N” to miejsca na nowe filmy. Na gotowej stronie ich nie ma.
- Zdanie o Team: wspólna drużyna, sesje i baza, praca na żywo.
- Teksty trafiają do `packages/ui/src/locales/{en,pl,es}.ts`.

## Wersja B, gdy zostanie wybrana

- Boisko na stronie nie ładuje edytora. To mały osobny rysunek (SVG), edytor otwiera się dopiero po kliknięciu.
- Przeciągnięcie działa myszą, palcem i klawiaturą, a strona dalej się przewija poza zawodnikiem.
- „Otwórz całą tablicę” przenosi ułożoną akcję do edytora, bez konta.
- „Zapisz film”: z góry za darmo, 2,5D w Pro. Uprawnienia bez zmian.
- Przy `prefers-reduced-motion` akcja pokazuje od razu stan końcowy.
- Testy: komputer, iPad i telefon w pionie; przewijanie strony na telefonie; przeniesienie akcji do edytora.
