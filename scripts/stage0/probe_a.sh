#!/usr/bin/env bash
# Stage 0 (a): which wins — process env, or ~/.claude/settings.json "env"?
# Runs claude with an empty environment so the container's own variables do not interfere.
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
CLAUDE=${CLAUDE_BIN:-/home/claude/tools/node_modules/.bin/claude}
NODEDIR=$(dirname "$(command -v node)")
LOG=$HERE/log_a.jsonl
rm -f "$LOG"
python3 "$HERE/mock_messages.py" 18101 "$LOG" SETTINGS & P1=$!
python3 "$HERE/mock_messages.py" 18102 "$LOG" ENV & P2=$!
trap 'kill $P1 $P2 2>/dev/null' EXIT
sleep 1

mkhome() { local h; h=$(mktemp -d); mkdir -p "$h/.claude"; echo "$1" > "$h/.claude/settings.json"; echo "$h"; }
run() {
  local label=$1; shift
  local before; before=$(wc -l < "$LOG" 2>/dev/null || echo 0)
  local out; out=$(env -i PATH="$NODEDIR:/usr/bin:/bin" "$@" "$CLAUDE" -p hi ${EXTRA:-} --output-format json </dev/null 2>/dev/null | tail -1)
  local res; res=$(printf '%s' "$out" | python3 -c 'import json,sys
try: d=json.loads(sys.stdin.read()); print(("ERR " if d.get("is_error") else "OK ")+str(d.get("result"))[:60])
except Exception as e: print("NOJSON")')
  local hits; hits=$(tail -n +$((before + 1)) "$LOG" 2>/dev/null | python3 -c 'import json,sys
s=set()
for l in sys.stdin:
  d=json.loads(l)
  if d["method"]=="POST" and "/v1/messages" in d["path"] and "count_tokens" not in d["path"]:
    s.add("%s %s %s"%(d["port"],d["auth"] or d["x_api_key"],d["model"]))
print("; ".join(sorted(s)) or "-")')
  printf '%-58s | %-40s | %s\n' "$label" "$res" "$hits"
}

true; S_FULL='{"env":{"ANTHROPIC_BASE_URL":"http://127.0.0.1:18101","ANTHROPIC_AUTH_TOKEN":"tok-settings","ANTHROPIC_MODEL":"model-settings"}}'
H=$(mkhome "$S_FULL")
run "1 settings only" HOME="$H"
run "2 settings + env(URL,token,model)" HOME="$H" ANTHROPIC_BASE_URL=http://127.0.0.1:18102 ANTHROPIC_AUTH_TOKEN=tok-env ANTHROPIC_MODEL=model-env
run "3 settings + env(URL only)" HOME="$H" ANTHROPIC_BASE_URL=http://127.0.0.1:18102
EXTRA="--setting-sources project,local" run "4 = 2 + --setting-sources project,local" HOME="$H" ANTHROPIC_BASE_URL=http://127.0.0.1:18102 ANTHROPIC_AUTH_TOKEN=tok-env ANTHROPIC_MODEL=model-env
H0=$(mkhome '{}')
run "5 no settings env + env(URL,token,model)" HOME="$H0" ANTHROPIC_BASE_URL=http://127.0.0.1:18102 ANTHROPIC_AUTH_TOKEN=tok-env ANTHROPIC_MODEL=model-env
run "6 = 5 + ANTHROPIC_API_KEY empty" HOME="$H0" ANTHROPIC_BASE_URL=http://127.0.0.1:18102 ANTHROPIC_AUTH_TOKEN=tok-env ANTHROPIC_API_KEY= ANTHROPIC_MODEL=model-env
J='{"env":{"ANTHROPIC_BASE_URL":"http://127.0.0.1:18102","ANTHROPIC_AUTH_TOKEN":"tok-flag","ANTHROPIC_MODEL":"model-flag"}}'
EXTRA="--settings $J" run "7 settings + --settings(env)" HOME="$H"
printf '%s' "$J" > "$HERE/flag.json"
EXTRA="--settings $HERE/flag.json" run "8 settings + --settings <file>" HOME="$H"
H2=$(mkhome '{"env":{"ANTHROPIC_BASE_URL":"http://127.0.0.1:18101"}}')
mkdir -p "$H2/proj/.claude"; echo '{"env":{"ANTHROPIC_BASE_URL":"http://127.0.0.1:18101","ANTHROPIC_AUTH_TOKEN":"tok-local"}}' > "$H2/proj/.claude/settings.local.json"
(cd "$H2/proj" && EXTRA="--settings $HERE/flag.json" run "9 user+local settings + --settings <file>" HOME="$H2")
