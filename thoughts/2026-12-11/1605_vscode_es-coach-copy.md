# VS Code (Copilot) - ES: naturalny język trenerski na stronach i w e-mailach

**Data:** 2026-12-11 16:05
**Iteracja:** 1

## Zadanie
Sprawdzić teksty hiszpańskie (ES) na stronach Rondopedia, Throwinpedia i sklepu
(`apps/*/src/site.ts`, `packages/site-kit/src/*-copy.ts`) pod kątem naturalnego języka
trenerskiego (przykład: „pausa” zamiast „descanso” przy przerwie w ćwiczeniu).
Zmieniać tylko teksty ES. Sprawdzić też e-maile ES (`docs/content-sites/emails/*.es.*`)
i uruchomić `pnpm emails:build`. Jeden PR z listą „było → jest”.

## Decyzje i uzasadnienie

- **Zakres ES-only.** Każda zmiana dotyczy wyłącznie wartości w blokach `es` / plikach `.es.*`.
  Bloki `en` i `pl` nietknięte — potwierdzone w diffie.
- **„pausa” zamiast „descanso” przy przerwie w ćwiczeniu.** W hiszpańskiej terminologii
  trenerskiej przerwa między seriami to *pausa*; *descanso* brzmi jak odpoczynek od pracy.
  Zmienione w `packages/ui/src/locales/es.ts` (`intervals`, `intervalsHint`, `restMinutes`,
  wpis changelogu `a8` i `v012`). To jedyne miejsce, gdzie ten termin faktycznie występował —
  w `apps/*/src/site.ts` i `*-copy.ts` nie było ani razu.
- **`consignas` → `pautas`.** *Consigna* w Hiszpanii funkcjonuje, ale w kontekście trenerskim
  naturalniejsze jest *pautas* (pautas para el entrenador). Ujednolicone z `coaching: 'Puntos clave'`.
- **`Puntos de coaching` → `Puntos clave`.** Kalka z angielskiego; trenerzy mówią
  *puntos clave* albo *aspectos técnicos*.
- **`Volver a intentar` → `Reintentar`.** Krótszy, standardowy przycisk w UI.
- **`Borrar filtros` → `Limpiar filtros`.** *Limpiar* to naturalne „wyczyść filtry”;
  *borrar* sugeruje trwałe usunięcie.
- **`coinciden` → `encajan`.** „Rondos que encajan con estos filtros” brzmi jak język trenera;
  *coincidir* to kalka z „match”.
- **`Gratis en su totalidad` → `Gratis y completo/completa`.** Fraza „en su totalidad” jest
  urzędowa; trener powie „gratis y completo”. Rodzaj dopasowany do rzeczownika
  (*rondo* → completo, *jugada* → completa).
- **`disposición` → `colocación`.** W ćwiczeniach *colocación* to ustawienie zawodników
  (por. `setup: 'Colocación'` już użyte w kartach).
- **`Colocación inicial` → `Posiciones iniciales`.** Naturalniejsze dla opisu ról w aucie.
- **`Jugadores implicados` → `Jugadores que intervienen`.** *Implicados* sugeruje
  zamieszanie w czymś, nie udział w akcji.
- **`Cobertura y segundo balón` → `Cobertura y segunda jugada`.** *Segunda jugada* to
  hiszpański termin trenerski na drugą piłkę po stałym fragmencie.
- **`Buscar un tiro` → `Generar un remate`.** *Remate* to strzał głową/nogą po dośrodkowaniu;
  *tiro* jest ogólne. W celach akcji ofensywnych naturalniejsze jest *generar un remate*.
- **`área de meta` → `área pequeña`.** Hiszpański trener mówi *área pequeña*; *área de meta*
  to kalka z angielskiego „goal area”.
- **`cambio de lado` → `cambio de orientación`.** *Cambio de orientación* to termin na
  przerzut na drugą stronę.
- **`se dibujó` → `está dibujado`.** Stan zamiast czynności — diagramy są rysowane w TMC Studio.
- **`Herramientas que se entienden` → `funcionan juntas`.** Angielskie „tools that work
  together” znaczy współpracę, nie wzajemne zrozumienie.
- **`Mejor precio` → `Mejor opción`.** „Best value” to *mejor opción*, nie *mejor precio*.
- **`Cuenta desde` → `Miembro desde`.** Naturalne w kontekście daty dołączenia.
- **`aceptas los` → `aceptas las`.** Zgoda z *condiciones* (rodzaj żeński).
- **`entre otras, en` → `entre otras revistas, en`.** Poprawne dopełnienie.
- **`Fundé y coordiné por primera vez` → `Fundé ... y fui su primer coordinador`.**
  Składnia „coordiné por primera vez” jest niezręczna.
- **`economy: 'Ahorro'` → `'Económico'`.** To tryb druku, nie oszczędność.
- **`practice: 'Práctica'` → `'Cómo entrenarlo'`.** Zgodne z etykietą w karcie autu.
- **`Subir`/`Bajar` → `Mover arriba`/`Mover abajo`.** Jednoznaczne przy zmianie kolejności.
- **E-maile ES:** `darse de baja` → `date de baja` (tryb rozkazujący), `los términos` →
  `las condiciones`, `esquemas y planes guardados se quedan` → `jugadas y planes guardados
  se mantienen` (w mailu o nieudanym płatności chodzi o bibliotekę autów, nie o schematy).
- **Nietknięte:** `Conservación` w `options`/`goalLabels` — to etykieta z bazy
  (`rondo_goal.possession`), spójna z `contentImport.test.ts` i `e2e/content-import.spec.ts`.
  Zmiana tylko w UI rozjechałaby się z danymi.
- **Nietknięte:** `Wroclaw` w stopce e-maili — nazwa firmy w rejestrze, nie tekst marketingowy.

## Co zrobiłem

Zmienione pliki (tylko wartości ES):

- `apps/rondo/src/site.ts` — meta, hero, pricing, FAQ, kitCopy, homeCopy, rondoCardCopy,
  rondoLibraryCopy, rondoCollectionCopy.
- `apps/auty/src/site.ts` — meta, hero, features, pricing, FAQ, blog, kitCopy, homeCopy,
  throwinCardCopy.
- `apps/store/src/site.ts` — productsCopy, workflow, steps, ebookIntro, samples, freeDetails,
  studioClub, aboutCopy (role analityka, articles), pricingCopy.
- `packages/site-kit/src/account-copy.ts` — `since`.
- `packages/site-kit/src/login-copy.ts` — `consent`.
- `packages/site-kit/src/plan-copy.ts` — `noMatches`, `earlier`, `later`.
- `packages/site-kit/src/print-copy.ts` — `economy`, `points`, `mistakes`, `practice`.
- `packages/ui/src/locales/es.ts` — `intervals`, `intervalsHint`, `restMinutes`,
  `coachingPoints`, changelog `a8` i `v012`.
- `docs/content-sites/emails/2-welcome.es.{html,txt}` — link wypisu.
- `docs/content-sites/emails/3-trial-ending.es.{html,txt}` — „las condiciones”.
- `docs/content-sites/emails/4-payment-failed.es.{html,txt}` — „jugadas ... se mantienen”.
- `netlify/functions/_emailTemplates.ts` — regenerowany przez `pnpm emails:build`.

## Napotkane problemy

- `pnpm typecheck`/`pnpm test` padały na brakujących `node_modules` w pakietach
  workspace (środowisko, nie kod). Po `pnpm install --frozen-lockfile` wszystko przechodzi.
- `@tmc/content-import` test failuje na ścieżce ze spacją (`TMC%20Studio%20`) — problem
  istniejący wcześniej, niezwiązany ze zmianą (test czyta `content/translations/`).
- `pnpm emails:build` zapisuje plik z podwójną spacją w ścieżce (`TMC Studio /netlify/...`)
  — kosmetyka outputu skryptu, plik trafia w dobre miejsce.

## Evidence

- `pnpm emails:build` → `Wrote .../netlify/functions/_emailTemplates.ts`
- `node scripts/build-email-templates.mjs --check` → `E-mail templates module is up to date.` (exit 0)
- `pnpm typecheck` → 19/19 tasks successful
- `pnpm --filter @tmc/site-kit test` → 99 passed
- `pnpm --filter @tmc/web test` → 227 passed (24 files)
- `pnpm test:functions` → 246 passed (14 files)
- `pnpm --filter @tmc/board-svg test` → 7 passed
- `pnpm lint` → 15/15 tasks, 0 errors (113 pre-existing warnings)
- `pnpm build` → 11/11 tasks, 66 prerendered pages
- `pnpm test` (całość) → fail tylko `@tmc/content-import` (ścieżka ze spacją, pre-existing)

## Wynik

Teksty ES na trzech stronach, w czterech plikach `*-copy.ts`, w locale aplikacji i w czterech
e-mailach ES używają naturalnego języka trenerskiego. Moduł szablonów e-maili jest aktualny.

## Status DoD

- [x] Zmienione tylko teksty ES (EN/PL nietknięte)
- [x] `pnpm emails:build` uruchomione, `--check` zielony
- [x] `pnpm typecheck` zielony
- [x] `pnpm test` — zielone poza pre-existing `content-import`
- [x] `pnpm test:functions` zielony
- [x] `pnpm lint` zielony (0 errors)
- [x] `pnpm build` zielony
- [x] Plik `thoughts/` zapisany

## Dla następnej iteracji / następnego agenta

- `Conservación` w filtrach celów pochodzi z bazy (`rondo_goal`), nie z `site.ts`.
  Zmiana wymagałaby migracji danych + aktualizacji `contentImport.test.ts`
  i `e2e/content-import.spec.ts` — poza zakresem tego PR.
- `Wroclaw` w stopce e-maili to nazwa firmy; nie „poprawiać” na `Wrocław` bez decyzji właściciela.
- Test `@tmc/content-import` failuje na ścieżce ze spacją w nazwie katalogu — warto naprawić
  osobno (np. `decodeURIComponent` na ścieżce).
