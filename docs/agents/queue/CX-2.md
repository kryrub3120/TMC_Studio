# Zadanie CX-2 (Codex, 20.12.2026)

Każde zadanie = osobny worktree, gałąź `agent/codex/<ID>`, PR do `main`. Nie scalać bez „scal N” Krystiana.
Wspólne zasady: przeczytaj AGENTS.md i CLAUDE.md. Nie ruszaj silnika canvasa (packages/board, store zapisu
`documentSlice.ts`), migracji, płatności, auth. Każdy nowy tekst w `packages/ui/src/locales/{en,pl,es}.ts`.
Fix błędu = test, który bez fixa nie przechodzi. Na koniec: `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`
i raport (co zrobione, wyniki, propozycja opisu commita).



**Problem (test produkcji 19.12, punkt 5):** ta sama tablica ma w TMC Studio dwa zestawy kolorów:
podgląd w edytorze ćwiczenia (`GraphicPreview` w `CoachingWorkspace.tsx`, `renderBoardSvg` z
`packages/board-svg`) maluje gospodarzy kolorem akcentu (pomarańczowy), a gości na granatowo, a tablica
(Konva) używa ustawień drużyn z dokumentu (czerwony / niebieski). Przyczyna:
`packages/board-svg/src/elements.ts` ok. linii 52 — dla `team: 'home' | 'away'` bierze akcent strony,
a `teamSettings` dokumentu tylko dla innych drużyn.

**Decyzja (Claude):** strony Rondopedia/Throwinpedia ZOSTAJĄ w kolorach marki (bez zmian w ich HTML i
snapshotach). W TMC Studio podgląd ma wyglądać jak tablica.

**Zrób:**
- W `packages/board-svg` opcja renderu, np. `teamColors: 'brand' | 'document'` (domyślnie `'brand'`).
  `'document'` = kolory z ustawień drużyn dokumentu (te same co Konva w `packages/board`; przeczytaj, skąd
  tablica bierze kolor gracza i odtwórz tę samą kolejność: kolor elementu → ustawienia drużyny → domyślne).
- `GraphicPreview` w TMC przekazuje `teamColors: 'document'`.
- Nie zmieniaj `packages/board` (silnik canvasa).

**Test:** w `packages/board-svg/src/board.test.ts` przypadek z `teamSettings` (home czerwony, away niebieski):
tryb `'document'` daje te kolory, tryb domyślny jak dotąd (istniejące snapshoty bez zmian).

