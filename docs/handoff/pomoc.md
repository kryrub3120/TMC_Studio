# Pomoc: Opcja A, panel z boku. Notatki do wdrożenia

Wybór użytkownika: karta z 2026-12-23, "Opcja A: panel z boku".
Makieta: https://claude.ai/artifact/D61f9aEe5LsJhXkZR8R9et (źródła: folder `docs/handoff/makiety/pomoc/`). W Main.dc.html zostały nieużywane gałęzie Opcji B (variant "B"), pomiń je.
Kod aplikacji nie był zmieniany. Kod czytany na origin/main 9332bdc.

## Projekt
- Pomoc to dział tego samego panelu co konto i ustawienia (384px komputer, 400px iPad, od prawej, boisko się zwęża). Zależy od PR wątku "Wdróż panel konta i ustawień".
- Wejścia: przycisk z napisem "Pomoc" w górnej belce i w Focusie oraz dział Pomoc w panelu konta. Bez znaku "?": klawisz "?" i lista skrótów należą do wątku "Pokaż skróty klawiszowe w dymkach".
- Start: szukaj, 3 najczęstsze pytania, 8 tematów, potem Samouczek, Skróty klawiszowe (tylko komputer), Zgłoś błąd, Napisz do nas.
- Odpowiedź: kroki z numerami, skróty (tylko komputer), "Pokaż w edytorze", ewentualna akcja (np. Porównaj plany, Zapisz teraz), "Zobacz też".
- "Pokaż w edytorze" podświetla prawdziwy przycisk (obwódka i dymek "Tutaj"). Panel zostaje otwarty. Gdy przycisku nie ma w Focusie, makieta wychodzi z Focusa. Przy przyciskach nad panelem (Konspekt, Eksport, inicjały) jest sama obwódka, bez dymka.
- Szukanie bez polskich znaków, trafienia w tytule najpierw. Brak wyników: "Nic nie znaleźliśmy" i "Napisz do nas".
- Działa też w trybie do druku (jasne kolory). Animacja dymka wyłączona przy prefers-reduced-motion.

## Kod
- Znikają: `packages/ui/src/HelpSidebar.tsx`, `FloatingHelpButton.tsx`, prawdopodobnie `FaqSearch.tsx`, `FaqCategory.tsx`, `FaqItem.tsx`. Sprawdź użycia: `SettingsModal.tsx` też importuje `helpFaqData`.
- Stan: `useUIStore.helpSidebarOpen`, `toggleHelpSidebar`; podpięcie w `BoardPage.tsx` ok. 660-690; `tutorialVisibility.ts` chowa samouczek przy otwartej pomocy.
- Treść: `packages/ui/src/helpFaqData.ts` (role guest/free/pro/team, akcje CTA) i `faq.*` w `locales/{pl,en,es}.ts`. Teksty z makiety są tylko po polsku, potrzebne en i es.
- HelpSidebar ma też status zapisu z przyciskiem Zapisz i restart samouczka. Status jest w górnej belce, samouczek zostaje w Pomocy.
- Zgłoś błąd: `/report-bug`. Napisz do nas: support@tacticsmadeclear.store.

## Do uważania
- Treść opisuje NOWY układ (Ruch +, Widok, Formacje, Biblioteka po lewej). Każdą odpowiedź sprawdź z ekranami, które faktycznie weszły do main. Zapisywanie ustawienia z paska Formacje i "+ Nowe" w bibliotece to założenia z makiet.
- Makieta nie filtruje pytań po planie, a kod to robi. Zachowaj filtrowanie: np. klub tylko dla team, rejestracja tylko dla gościa.
- Pominięte lub połączone stare pytania: rejestracja gościa, powrót po edycji presetu, nielimitowane projekty, osobne płatności klubu, usuwanie członka. Rejestrację gościa trzeba przywrócić dla gości.
- Linki prawne (Prywatność, Regulamin, Cookies, Informacje prawne) są w makiecie konta w dziale Pomoc, a w tej makiecie ich nie ma. Nie zgub ich.
- Telefon nie był projektowany.
