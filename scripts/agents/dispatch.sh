#!/usr/bin/env bash
# Zdalne odpalanie agentów (Codex, DeepSeek przez Cline CLI) na Macu.
# Opis: docs/agents/REMOTE_DISPATCH.md
#
#   scripts/agents/dispatch.sh run <codex|deepseek> <task-id> <prompt-file>
#   scripts/agents/dispatch.sh status
#   scripts/agents/dispatch.sh log <codex|deepseek> <task-id>
#   scripts/agents/dispatch.sh push <codex|deepseek> <task-id> ["typ(zakres): opis commita"]
#   scripts/agents/dispatch.sh clean <codex|deepseek> <task-id>
#
# Każde zadanie dostaje własny git worktree obok repo (../tmc-<agent>-<task-id>)
# i gałąź agent/<agent>/<task-id> od świeżego origin/main. Agent działa w tle
# (nohup), log i kod wyjścia lądują w ../tmc-agent-logs/.

set -euo pipefail

REPO_ROOT="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
PARENT_DIR="$(dirname "$REPO_ROOT")"
# Prawdziwy katalog .git (gdy skrypt leży w worktree, "$REPO_ROOT/.git" jest plikiem).
GIT_COMMON_DIR="$(cd "$REPO_ROOT" && cd "$(git rev-parse --git-common-dir)" && pwd)"
LOG_DIR="${AGENT_LOG_DIR:-$PARENT_DIR/tmc-agent-logs}"
DEEPSEEK_MODEL="${DEEPSEEK_MODEL:-deepseek/deepseek-v4.1-flash-1214}"
AGENT_TIMEOUT="${AGENT_TIMEOUT:-3600}"
# Gałąź bazowa nowego zadania (np. origin/<gałąź PR>, gdy zadanie zależy od nie scalonego PR).
AGENT_BASE_REF="${AGENT_BASE_REF:-origin/main}"
# Cline odmawia pracy w folderze, którego nie oznaczono jako zaufany; worktree są nasze.
export CLINE_TRUST_WORKSPACE=1

usage() {
  sed -n '2,13p' "$0" | sed 's/^# \{0,1\}//'
  exit 1
}

check_agent() {
  case "$1" in
    codex | deepseek) ;;
    *) echo "Nieznany agent: $1 (codex albo deepseek)" >&2; exit 1 ;;
  esac
}

check_task_id() {
  if [[ ! "$1" =~ ^[A-Za-z0-9._-]+$ ]]; then
    echo "task-id może mieć tylko litery, cyfry, kropkę, myślnik i podkreślnik" >&2
    exit 1
  fi
}

worktree_path() { echo "$PARENT_DIR/tmc-$1-$2"; }
branch_name() { echo "agent/$1/$2"; }

# Zasady doklejane do każdego promptu, żeby agent nie musiał ich pamiętać.
rules_preamble() {
  cat <<'EOF'
Pracujesz w repo TMC Studio w osobnym git worktree, na już utworzonej gałęzi.
Zanim zaczniesz, przeczytaj AGENTS.md i CLAUDE.md. Ich niezmienniki i Definition of Done obowiązują Ciebie.
Zasady tej sesji:
- Nie zmieniaj gałęzi, nie rób rebase ani force-push, nie commituj i nie pushuj: zostaw zmiany w plikach,
  commit i push robi koordynator (sandbox i tak blokuje zapis do .git).
- Nie ruszaj supabase/migrations, netlify/functions, płatności i auth, chyba że zadanie wprost o to prosi.
- Każdy nowy tekst w packages/ui/src/locales/{en,pl,es}.ts albo w plikach site.ts danej strony.
- Przed końcem uruchom testy, typecheck i lint dla pakietów, które zmieniasz, i popraw błędy.
- W raporcie podaj proponowany opis commita w konwencji Conventional Commits (feat:, fix:, docs: ...).
- Na koniec wypisz krótki raport: co zrobione, jakie polecenia testów i ich wynik, co zostało.

Zadanie:
EOF
}

cmd_run() {
  local agent="$1" task="$2" prompt_file="$3"
  check_agent "$agent"
  check_task_id "$task"
  [[ -f "$prompt_file" ]] || { echo "Brak pliku promptu: $prompt_file" >&2; exit 1; }

  local wt branch log prompt
  wt="$(worktree_path "$agent" "$task")"
  branch="$(branch_name "$agent" "$task")"
  log="$LOG_DIR/$agent-$task.log"
  mkdir -p "$LOG_DIR"

  if [[ -e "$wt" ]]; then
    echo "Worktree już istnieje: $wt (dokończ albo: dispatch.sh clean $agent $task)" >&2
    exit 1
  fi

  git -C "$REPO_ROOT" fetch --quiet origin
  git -C "$REPO_ROOT" worktree add --quiet -b "$branch" "$wt" "$AGENT_BASE_REF"
  if [[ "${AGENT_SKIP_INSTALL:-0}" != 1 ]]; then
    (cd "$wt" && pnpm install --frozen-lockfile --silent) >>"$log" 2>&1 || {
      echo "pnpm install nie przeszedł, szczegóły: $log" >&2
      exit 1
    }
  fi

  prompt="$(rules_preamble; cat "$prompt_file")"
  printf '%s\n' "$prompt" >"$LOG_DIR/$agent-$task.prompt.md"
  rm -f "$LOG_DIR/$agent-$task.exit"

  local runner
  case "$agent" in
    codex)
      # Logowanie ChatGPT z `codex login`, więc liczy się do abonamentu.
      # --add-dir: worktree trzyma metadane gita we wspólnym .git, bez tego commit pada.
      runner=(codex exec --sandbox workspace-write --add-dir "$GIT_COMMON_DIR"
        -o "$LOG_DIR/$agent-$task.report.md" -)
      ;;
    deepseek)
      # Klucz OpenRouter zapisany przez `cline auth`.
      runner=(cline --yolo -P openrouter -m "$DEEPSEEK_MODEL" -t "$AGENT_TIMEOUT")
      ;;
  esac

  (
    cd "$wt"
    export PROMPT_FILE="$LOG_DIR/$agent-$task.prompt.md"
    export EXIT_FILE="$LOG_DIR/$agent-$task.exit"
    if [[ "$agent" == "codex" ]]; then
      # codex exec czyta prompt ze stdin, gdy dostaje "-".
      nohup bash -c '"$@" <"$PROMPT_FILE"; echo $? >"$EXIT_FILE"' _ "${runner[@]}" \
        >>"$log" 2>&1 </dev/null &
    else
      nohup bash -c '"$@" "$(cat "$PROMPT_FILE")" </dev/null; echo $? >"$EXIT_FILE"' _ "${runner[@]}" \
        >>"$log" 2>&1 </dev/null &
    fi
  )

  echo "Start: $agent / $task"
  echo "  worktree: $wt"
  echo "  gałąź:    $branch"
  echo "  log:      $log"
}

cmd_status() {
  mkdir -p "$LOG_DIR"
  local found=0 prompt base agent task state
  for prompt in "$LOG_DIR"/*.prompt.md; do
    [[ -e "$prompt" ]] || continue
    found=1
    base="$(basename "$prompt" .prompt.md)"
    agent="${base%%-*}"
    task="${base#*-}"
    if [[ -f "$LOG_DIR/$base.exit" ]]; then
      state="koniec (kod $(cat "$LOG_DIR/$base.exit"))"
    else
      state="pracuje"
    fi
    local wt commits="-"
    wt="$(worktree_path "$agent" "$task")"
    if [[ -d "$wt" ]]; then
      commits="$(git -C "$wt" rev-list --count origin/main..HEAD 2>/dev/null || echo '?'), zmienione pliki: $(git -C "$wt" status --porcelain | wc -l | tr -d ' ')"
    fi
    printf '%-9s %-28s %-18s commity: %s\n' "$agent" "$task" "$state" "$commits"
  done
  [[ "$found" == 1 ]] || echo "Brak zadań."
}

cmd_log() {
  check_agent "$1"
  check_task_id "$2"
  tail -n "${LINES_TAIL:-80}" "$LOG_DIR/$1-$2.log"
}

cmd_push() {
  check_agent "$1"
  check_task_id "$2"
  local wt branch msg
  wt="$(worktree_path "$1" "$2")"
  branch="$(branch_name "$1" "$2")"
  msg="${3:-chore(agent): $1 $2}"
  # Agenci pracują w sandboksie bez zapisu do .git, więc commit robi ten krok (poza sandboksem).
  if [[ -n "$(git -C "$wt" status --porcelain)" ]]; then
    git -C "$wt" add -A
    git -C "$wt" commit --quiet -m "$msg"
  fi
  if [[ "$(git -C "$wt" rev-list --count origin/main..HEAD)" == 0 ]]; then
    echo "Brak zmian na $branch, nic do wypchnięcia." >&2
    exit 1
  fi
  git -C "$wt" diff --stat origin/main...HEAD
  git -C "$wt" push -u origin "$branch"
  echo "PR: https://github.com/kryrub3120/tmc_studio/compare/main...$branch?expand=1"
}

cmd_clean() {
  check_agent "$1"
  check_task_id "$2"
  local wt
  wt="$(worktree_path "$1" "$2")"
  git -C "$REPO_ROOT" worktree remove "$wt"
  rm -f "$LOG_DIR/$1-$2".{prompt.md,exit}
  echo "Usunięto worktree $wt (gałąź zostaje)."
}

[[ $# -ge 1 ]] || usage
case "$1" in
  run) [[ $# -eq 4 ]] || usage; cmd_run "$2" "$3" "$4" ;;
  status) cmd_status ;;
  log) [[ $# -eq 3 ]] || usage; cmd_log "$2" "$3" ;;
  push) [[ $# -eq 3 || $# -eq 4 ]] || usage; cmd_push "$2" "$3" "${4:-}" ;;
  clean) [[ $# -eq 3 ]] || usage; cmd_clean "$2" "$3" ;;
  *) usage ;;
esac
