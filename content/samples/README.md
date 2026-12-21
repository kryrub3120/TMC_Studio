# Przykładowe ćwiczenia (do podglądu stron)

Osiemnaście **nieprawdziwych** ćwiczeń, żeby zobaczyć Rondopedię, Throwinpedię i Defensopedię z treścią, zanim powstaną
prawdziwe rysunki: karta w bibliotece, strona ćwiczenia, diagram, wydruk, zapis i dodanie do planu,
zajawka Premium.

| Kod | Strona | Kategoria | Dostęp |
| --- | --- | --- | --- |
| R-901 | Rondopedia | Klasyczne 4v1, rozgrzewka | Darmowe |
| R-902 | Rondopedia | Z jokerem 4+1v2 | Darmowe |
| R-903 | Rondopedia | Pozycyjne 4v4+3 | Premium |
| R-904 | Rondopedia | Z przejściem 3+2v3 | Darmowe |
| A-901 | Throwinpedia | Strefa ultraniska | Darmowe |
| A-902 | Throwinpedia | Strefa niska | Darmowe |
| A-903 | Throwinpedia | Strefa średnia | Darmowe |
| A-904 | Throwinpedia | Strefa wysoka | Premium |
| D-901…D-910 | Defensopedia | Po jednym w każdym z 10 działów | Darmowe |

Jak je rozpoznać:

- kody **R-9xx / A-9xx / D-9xx** są zarezerwowane dla przykładów, prawdziwe ćwiczenia mają R-001…R-899, A-001…A-899 i D-001…D-899;
- tytuły zaczynają się od „Przykład:” / „Sample:” / „Ejemplo:”;
- w notatkach redakcyjnych (`drill_editorial.notes`) jest „PRZYKŁAD”;
- strony mają `noindex` i nie trafiają do `sitemap.xml` (`isSampleDrill` w `packages/site-kit/scripts/drill-pages.mjs`).

Pliki:

- `rondopedia-przyklady.csv`, `throwinpedia-przyklady.csv`, `defensopedia-przyklady.csv` — w formacie eksportu zakładek
  „Moje ronda” / „Moje auty” / „Moja obrona”;
- `boards/{kod}.json` — diagramy (zamiast projektu w TMC Studio kolumna „Diagram” wskazuje ten plik);
  generuje je `node --experimental-strip-types scripts/content/sample-boards.ts`, test pilnuje zgodności.
  To zwykłe dokumenty TMC Studio (boisko „czyste” 1050×680 dla rond, połowa boiska w pionie dla autów),
  więc „Otwórz w TMC Studio” otwiera je do edycji. Konwencje TMC: podanie = linia ciągła ze strzałką,
  ruch = linia przerywana, numery akcji, orientacja ciała (ręce) i pole widzenia atakujących;
- diagramy obrony (`D-9xx`) mają cztery kroki: ustawienie wyjściowe i trzy akcje, z tymi samymi zawodnikami w każdym
  kroku, więc animują się w TMC Studio. Broniący zespół ma kolor marki;
- tłumaczenia EN/ES: `content/translations/{kod}.{en|es}.json` (to fikcyjna treść, więc także Premium mogą być w publicznym repo).

## Wgranie

Workflow **Content import** na `main`, plik `content/samples/rondopedia-przyklady.csv`, potem
`content/samples/throwinpedia-przyklady.csv` i `content/samples/defensopedia-przyklady.csv`; najpierw bez `apply` (raport), potem z `apply`.

## Usunięcie

1. W każdym CSV zmień `Status` na `Duplikat / odrzucone` i uruchom import z `apply` — ćwiczenia znikają ze stron
   (status `archived`), po przebudowie stron znikają też ich adresy.
2. Ostatecznie można skasować wiersze `drills` o kodach `R-9xx` / `A-9xx` / `D-9xx` (treści znikają kaskadowo). Najpierw usuń
   pozycje planów (`training_plan_items`) z tymi ćwiczeniami: pozycja bez ćwiczenia i bez własnego tytułu łamie
   ograniczenie tabeli. Potem usuń ten katalog i pliki tłumaczeń `*-9xx.*.json`.
