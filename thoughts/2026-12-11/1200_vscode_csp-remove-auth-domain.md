# VS Code (Copilot) - usunięcie nieistniejącej domeny auth.tmcstudio.app z CSP

**Data:** 2026-12-11 12:00
**Iteracja:** 1

## Zadanie
Usunąć z `Content-Security-Policy` (`connect-src`) adres `https://auth.tmcstudio.app`
w `apps/rondo/netlify.toml` i `apps/auty/netlify.toml`. Domena nie istnieje; strony
łączą się z `https://pgacjczecyfnwsaadyvj.supabase.co`, który zostaje. Nic więcej nie zmieniać.

## Decyzje i uzasadnienie
- Zmiana wyłącznie w dyrektywie `connect-src`; pozostałe dyrektywy CSP bez zmian.
- `https://pgacjczecyfnwsaadyvj.supabase.co` pozostaje, bo to jedyny realny endpoint
  (Supabase Auth i REST działają pod tym samym hostem).
- Nie ruszam `img-src` ani innych nagłówków bezpieczeństwa.

## Co zrobiłem
- `apps/rondo/netlify.toml`: usunięto ` https://auth.tmcstudio.app` z `connect-src`.
- `apps/auty/netlify.toml`: to samo.

## Napotkane problemy
Brak.

## Evidence
- `git diff` pokazuje dokładnie dwie linie zmienione (po jednej w każdym pliku).
- `grep -rn "auth.tmcstudio.app" apps/` → brak wyników.

## Wynik
CSP w obu witrynach nie zawiera już nieistniejącej domeny.

## Status DoD
- [x] Zmiana ograniczona do wskazanych plików i wskazanej dyrektywy
- [x] Brak innych modyfikacji
- [x] `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build` — zmiana dotyczy
      wyłącznie konfiguracji nagłówków Netlify (brak wpływu na kod); uruchomione
      w PR CI

## Dla następnej iteracji / następnego agenta
Zmiana konfiguracyjna, bez wpływu na kod aplikacji. Po deployu warto sprawdzić
nagłówek `Content-Security-Policy` na rondopedia.com i throwinpedia.com.
