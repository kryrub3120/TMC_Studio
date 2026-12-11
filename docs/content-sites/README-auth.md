# Logowanie w serwisach treści

`hydrateSite(site, container, env)` uruchamia wspólne logowanie, jeśli konfiguracja
serwisu zawiera `login` w PL, EN i ES. Strona używa znaków z `public/auth-marks/`.
Konfiguracje Rondopedii i Throwinpedii pokazują komplet wymaganych pól.

Sesja jest zapamiętywana w przeglądarce osobno na każdej domenie. E-mail otwieramy
w tej samej przeglądarce, w której wysłano link. Google i e-mail wracają na jeden
adres `/auth/callback` bez prefiksu języka. Cel powrotu jest zachowany lokalnie
wraz z rozpoczętym logowaniem PKCE.

## Lokalny test

1. Uruchom `pnpm db:start`. Jeżeli CLI uruchomi tylko Postgres, zatrzymaj tę lokalną
   instancję poleceniem `pnpm exec supabase stop` i użyj `pnpm exec supabase start`,
   aby uruchomić też Auth, REST i skrzynkę testową.
2. Ustaw `VITE_SUPABASE_URL` i `VITE_SUPABASE_ANON_KEY` z lokalnego
   `pnpm exec supabase status`. Opcjonalnie ustaw `E2E_MAILBOX_URL`, jeśli
   skrzynka Mailpit/Inbucket działa na porcie innym niż 54324.
3. Uruchom `pnpm e2e:site-auth`. Test uruchamia dwa serwisy na portach 4173 i 4174.

W Supabase warto sprawdzić zarówno szablon potwierdzenia rejestracji, jak i
szablon magic linku dla istniejącego użytkownika. Oba muszą zachować
`ConfirmationURL`, aby Supabase zwrócił kod PKCE pod dozwolony adres.
