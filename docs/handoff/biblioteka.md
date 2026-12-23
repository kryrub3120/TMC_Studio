# Biblioteka: opcja A, pasek pod boiskiem. Notatki do wdrożenia

Wybór użytkownika: karta z 2026-12-23, "Opcja A: pasek pod boiskiem".
Makieta: https://claude.ai/artifact/TZS5v3oQqbagfi81es9eZ6 (plansze Main = komputer, IpadA = iPad, Wheel i WheelFolder = menu radialne). Źródła plansz: folder `docs/handoff/makiety/biblioteka/` obok. Plansze B i C są odrzucone.
Stan kodu: nic nie zmieniono. Punkt startu: origin/main 9332bdc.

## Projekt
- Biblioteka w lewym pasku ikon otwiera i zamyka pasek. Pasek zajmuje miejsce dolnej belki. Boisko się zmniejsza, ale jest widoczne w całości.
- Panel: od paska ikon do prawej krawędzi, 10px od dołu, wysokość ok. 242px (komputer) / 234px (iPad), promień 22, padding 10.
- Rząd 1, wszystko 44px: Wszystko / Grafika / Ćwiczenia / Konspekty; foldery z kropką koloru (dotknięcie filtruje, można na nie upuścić kartę); szukaj; "+ Nowe" (zamienia typy na + Grafika / + Ćwiczenie / + Konspekt, sam staje się "Anuluj"); zamknij.
- Rząd 2: karty przewijane w poziomie, 180px / 168px, podgląd 16:10, nazwa, typ, "···" z polem 44px. Otwarty projekt ma obwódkę 3px. Najpierw ulubione, potem ostatnie.
- Klik otwiera projekt na boisku, a pasek ZOSTAJE otwarty.
- Pusty wynik: "Nic tu nie pasuje" + "Pokaż wszystko".
- Prawy klik lub "···": koło 276px, nigdy pionowa lista, zawsze w całości na ekranie. Otwórz, Nazwa, Folder, Usuń (czerwone, na dole), Kopia, Ulubione/Odepnij. Folder zamienia to samo koło na foldery + Bez folderu + Wróć. Nazwa: poziome pole z "Gotowe". Usuń: komunikat "Usunięto projekt / Cofnij".
- Ikony w lewym pasku 34px (dziś 20px), podpisy 12px.
- Kolory makiety: tło #0d1526, panel #0b1425, akcent #75efd0 z tekstem #092d28. Akcent w aplikacji (tokens.css) to #2EE6A6 / #12CFA0, a aplikacja ma też jasny motyw, którego makieta nie pokazuje.

## Ustalenia z kodu (przeczytane, nic nie uruchamiano)
- `apps/web/src/hooks/useProjectsController.ts`: `selectProject` zapisuje brudny dokument, ładuje projekt i woła `onCloseDrawer()`. `startProject` też zamyka. Dla paska zamykanie po wyborze trzeba pominąć, zachowując zapis przed zmianą. `isDrawerOpen` uruchamia pobranie projektów i folderów.
- `apps/web/src/app/AppShell.tsx`: stan `projectsDrawerOpen`, `libraryFilter`, handlery projektów. Ćwiczenie i konspekt zastępują BoardPage własnym widokiem (poza `boardEditorOverride`), więc pasek tylko w BoardPage zniknie po otwarciu takiego projektu. To trzeba rozstrzygnąć.
- `apps/web/src/app/orchestrators/ModalOrchestrator.tsx` ok. 243-275: tu renderuje się ProjectsDrawer ze wszystkimi handlerami.
- `apps/web/src/app/board/BoardPage.tsx`: `selectPanel('library')` woła `onOpenProjectsDrawer('all')`. Na dole są SquadBench i SmartBottomBar w bloku `!focusMode`; pasek może wejść w to miejsce. `rail` jest wyłączony na małych ekranach, w trybie druku i w samouczku, więc w print friendly nie ma lewego paska.
- `apps/web/src/app/board/BoardRail.tsx`: ikony 20px, `nav` w-20, testid `rail-library`.
- `apps/web/src/app/board/TouchActions.tsx` + `touchActions.css`: `PlayerWheel`, `.player-wheel`. Wzór wyglądu koła. Przy krawędzi (poniżej 142px) przechodzi w siatkę; projekt chce koła dosuniętego do ekranu.
- `packages/ui/src/ProjectsDrawer.tsx`: obecna pełnoekranowa biblioteka. `showLegacyComposer = false`, więc linie ok. 1399-2417 są martwe, razem ze zmianą nazwy: dziś z biblioteki nie da się zmienić nazwy projektu. `ProjectPreview`, `ProjectItem`, `FolderItem` są do ponownego użycia.
- "Cofnij" po usunięciu: dziś usuwanie pyta o potwierdzenie i nie widziałem przywracania. Bez migracji można np. opóźnić usunięcie na czas komunikatu.
- Teksty: `packages/ui/src/locales/{en,pl,es}.ts`, grupy `projects.*`, `boardRail.*`.
- E2E dotykające biblioteki: coaching-pdf, guest-import, desktop-focus, library-organize, library-workflow, production-smoke, responsive. Szukają `[data-tour="projects-panel"]`, `library-type-*`, `create-*-project`, `recent-projects`. Także `packages/ui/src/tutorialSteps.ts:176`. Uwaga: library-workflow oczekuje, że panel znika po utworzeniu projektu.
- Tagi, przypinanie, zaznaczanie wielu i foldery zagnieżdżone są w obecnej bibliotece, a makieta ich nie pokazuje. Nie usuwać po cichu.

## Sprawdzenie
- Użytkownik chce testów także w print friendly.
- Makieta: sprawdzona logika i wygląd plansz. Prawdziwego klikania, dotyku i przeciągania nie sprawdzano.
- Zasady zapisu i testów: CLAUDE.md. Centralnego dokumentu decyzji z AGENTS.md nie czytałem.
