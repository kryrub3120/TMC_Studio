# Zdalne sterowanie agentami

Krystian pisze do Claude z aplikacji Claude (telefon). Claude koordynuje pracę,
odpala tańszych agentów, przegląda ich PR-y i merguje po zielonym CI.

| Agent | Jak się uruchamia | Kto płaci |
| --- | --- | --- |
| Codex | `codex exec` na Macu (logowanie ChatGPT) | abonament ChatGPT |
| DeepSeek | `cline` CLI na Macu albo workflow „DeepSeek agent” | klucz OpenRouter (limit na kluczu) |
| Claude | wątki projektu w chmurze + Remote Control na Macu | abonament Claude |

Czatu DeepSeeka w panelu VS Code nie da się sterować zdalnie. Ten sam model
i klucz obsługuje Cline CLI, więc zdalnie używamy CLI.

## Wariant główny: Mac (Remote Control)

Claude uruchamia Remote Control w folderze repo na Macu i tam woła:

```sh
scripts/agents/dispatch.sh run codex C9-1 /tmp/c9-1.md     # Codex na zadanie C9-1
scripts/agents/dispatch.sh run deepseek T-12 /tmp/t12.md   # DeepSeek na drobne UI
scripts/agents/dispatch.sh status                          # kto pracuje, ile commitów
scripts/agents/dispatch.sh log codex C9-1                  # koniec logu
scripts/agents/dispatch.sh push codex C9-1 "feat: ..."     # commit zmian, push gałęzi, link do PR
scripts/agents/dispatch.sh clean codex C9-1                # usunięcie worktree
```

- Każde zadanie ma własny worktree `../tmc-<agent>-<task-id>` i gałąź
  `agent/<agent>/<task-id>` od świeżego `origin/main` (agenci nie przełączają
  sobie gałęzi w jednym folderze).
- Agent działa w tle, log i raport są w `../tmc-agent-logs/`.
- Do promptu doklejane są zasady: AGENTS.md, CLAUDE.md, bez migracji/płatności/auth,
  bez commitów i pushowania, testy przed końcem, raport z propozycją opisu commita.
- Agenci nie commitują: sandbox Codexa trzyma `.git` tylko do odczytu, a Cline kończy bez commita.
  `push` commituje zmiany z worktree (poza sandboksem) z podanym opisem i wypycha gałąź.
- Sandbox Codexa nie uruchamia Vite ani Chromium: E2E, zrzuty i metryki robi CI albo Claude.
- Push i PR robi Claude po przeglądzie; merge po zielonym CI, migracje na produkcję
  tylko po „tak” Krystiana.

Zmienne: `DEEPSEEK_MODEL` (domyślnie `deepseek/deepseek-v4.1-flash-1214`),
`AGENT_TIMEOUT` (sekundy, domyślnie 3600), `AGENT_BASE_REF` (domyślnie `origin/main`; np. `origin/<gałąź PR>`,
gdy zadanie zależy od nie scalonego PR), `AGENT_LOG_DIR`, `AGENT_SKIP_INSTALL=1`. Skrypt ustawia
`CLINE_TRUST_WORKSPACE=1`, bo Cline nie pracuje w folderze, którego nie oznaczono jako zaufany.

### Jednorazowa konfiguracja Maca

```sh
npm i -g @openai/codex cline
codex login        # konto ChatGPT z abonamentem
cline auth         # OpenRouter + klucz + model DeepSeek
```

Mac na zasilaczu, bez usypiania (Ustawienia → Bateria → Opcje), aplikacja Claude otwarta.
Na openrouter.ai ustaw limit kredytu na kluczu.

## Wariant zapasowy: GitHub Actions (Mac wyłączony)

Workflow `.github/workflows/deepseek-agent.yml`:

1. Claude zakłada issue z opisem zadania (cel, zakres, pliki, kryteria akceptacji).
2. Etykieta `agent:deepseek` (albo Actions → DeepSeek agent → Run workflow z numerem issue)
   uruchamia Cline CLI z DeepSeekiem na gałęzi `agent/deepseek/issue-<n>`.
3. Workflow wypycha gałąź i wkleja koniec logu w komentarzu issue.
4. Claude przegląda gałąź i otwiera PR (PR otwarty tokenem workflow nie odpala CI).

Wymaga sekretu repo `OPENROUTER_API_KEY`; model można zmienić zmienną repo `DEEPSEEK_MODEL`.
Etykietę mogą nadać tylko osoby z dostępem do repo, więc obcy nie odpalą agenta,
ale agent ma klucz w środowisku, dlatego limit kredytu na kluczu jest obowiązkowy.

Codex w Actions wymagałby płatnego klucza API, a `@codex` w issue nie odpowiada
od 14.12.2026 (zgłoszenia na forum OpenAI). Gdy Mac śpi, Codexa można odpalić
ręcznie z chatgpt.com/codex; `@codex review` w PR działa.
