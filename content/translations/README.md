# Tłumaczenia ćwiczeń (C3-5)

Jeden plik na ćwiczenie i język: `{kod}.{en|es}.json`, np. `R-001.es.json`. Kształt pliku i reguły:
`packages/content/src/translations.ts` (`validateTranslationFile`, `missingTranslationFields`).

- Polski tekst jest w arkuszu; tu są wszystkie pola tłumaczone (tytuł, opis, kroki, role, punkty, błędy, progresje…).
- Listy mają tyle pozycji co w polskim tekście, kroki tę samą numerację, role te same numery zawodników.
- **Repozytorium jest publiczne.** Tłumaczeń ćwiczeń Premium nie dodajemy tutaj. Leżą na Dysku w folderze
  „TMC Centrum sterowania/Tłumaczenia Premium” (te same nazwy plików); import czyta je z `--translations <katalog>`.
