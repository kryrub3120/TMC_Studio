# Zadanie CX-1 (Codex, 20.12.2026)

Każde zadanie = osobny worktree, gałąź `agent/codex/<ID>`, PR do `main`. Nie scalać bez „scal N” Krystiana.
Wspólne zasady: przeczytaj AGENTS.md i CLAUDE.md. Nie ruszaj silnika canvasa (packages/board, store zapisu
`documentSlice.ts`), migracji, płatności, auth. Każdy nowy tekst w `packages/ui/src/locales/{en,pl,es}.ts`.
Fix błędu = test, który bez fixa nie przechodzi. Na koniec: `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`
i raport (co zrobione, wyniki, propozycja opisu commita).



**Problem (test produkcji 19.12, punkt 5):** trener otwiera ćwiczenie ze strony (`/import/drill/<KOD>`),
samouczek/„Szybki start” jest pominięty (UX-4, PR 170). Po odświeżeniu strony panel wraca, bo
`skipAutoGuide` w `apps/web/src/app/coaching/CoachingWorkspace.tsx` (ok. linii 547) zależy od
`startedFromContentImport` w `apps/web/src/app/AppShell.tsx` (ok. linii 615), czyli od stanu nawigacji,
który ginie przy odświeżeniu.

**Zrób:**
- Ustal trwały sygnał, że projekt pochodzi z importu ćwiczenia (np. pole w `exerciseDetails` ustawiane przez
  import, jeśli już istnieje — sprawdź, co zapisuje trasa importu; nowego pola w bazie NIE dodawaj).
- `ExerciseWorkspace` nie pokazuje automatycznie samouczka ani „Szybkiego startu” dla takiego projektu,
  także po odświeżeniu i po ponownym otwarciu z listy projektów. Ręczne otwarcie samouczka nadal działa.
- Zwykłe nowe ćwiczenie (nie z importu) zachowuje się jak dziś.

**Test:** jednostkowy dla warunku + rozszerzenie `e2e/content-import.spec.ts`: import → `page.reload()` →
brak „Szybkiego startu” / samouczka.

