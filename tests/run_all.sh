#!/bin/bash
# Full regression: build, then the engine tests and every game's play-through test, one browser test at a time.
# Needs: python3 with playwright (and Pillow, for the audit's contact sheets). A .venv in the repo root is used when there is
# one. Chrome is found by tests/engine/chrome.py (Linux and macOS paths), or set CHROME. The log goes to /tmp/ww-regression.log.
# Usage: bash tests/run_all.sh            (from anywhere; WW_ROOT defaults to this repo)
#        bash tests/run_all.sh quick      engine tests only: no per-game play-throughs, no audit
# Exit code 1 when anything failed: a FAIL line, a page error or a crashed script.
HERE="$(cd "$(dirname "$0")" && pwd)"; export WW_ROOT="${WW_ROOT:-$(cd "$HERE/.." && pwd)}"
[ -x "$WW_ROOT/.venv/bin/python3" ] && export PATH="$WW_ROOT/.venv/bin:$PATH"
LOG=/tmp/ww-regression.log
F='agent-proxy\|connect_rejected\|If you need\|Allowed domains\|Use the Read'
TO="$(command -v timeout || command -v gtimeout)"            # macOS has no timeout without coreutils
t() { local s=$1; shift; if [ -n "$TO" ]; then "$TO" "$s" "$@"; else "$@"; fi; }
py() { local s=$1; shift; t "$s" python3 "$@" 2>&1 | grep -v "$F"; }
{
echo "=== build"; (cd "$WW_ROOT" && node -e "new Function(require('fs').readFileSync('src/app.js','utf8'))" && echo "syntax ok" && python3 tools/build.py)
echo "=== lint"; python3 "$HERE/lint_games.py"
cd "$HERE/engine"
echo "=== smoke 1180x820"; py 400 smoke.py 1180x820
echo "=== smoke 390x844"; py 400 smoke.py 390x844
echo "=== smoke 844x390"; py 400 smoke.py 844x390
echo "=== play 1180x820"; py 900 play.py 1180x820
echo "=== play 390x844"; py 900 play.py 390x844
echo "=== engine"; py 400 engine_tests.py
echo "=== registry"; py 400 registry_tests.py
echo "=== hooks"; py 200 hooks_test.py
echo "=== choose"; py 200 choose_test.py
echo "=== offline"; py 300 offline_test.py
echo "=== music"; py 200 music_test.py
echo "=== drag layer"; py 900 drag_layer_test.py
echo "=== no emoji or text"; py 600 noemoji_test.py
if ls -d "$HOME"/Library/Caches/ms-playwright/webkit-* "$HOME"/.cache/ms-playwright/webkit-* 2>/dev/null | grep -q .; then   # Safari's engine, when Playwright's WebKit is installed
  echo "=== webkit"; py 900 webkit_smoke.py
else echo "=== webkit (skipped: python3 -m playwright install webkit)"; fi
if [ "$1" != quick ]; then
  cd "$HERE/games"
  for f in *_test.py; do [ "$f" = ww_test.py ] && continue; echo "=== $f"; py 1800 "$f"; done   # ww_test.py is the harness
  cd "$HERE/engine"
  # the audit prints its findings as JSON, or ALL CLEAN: anything else is a failure
  for a in "" "--max"; do echo "=== audit $a"; out=$(py 900 audit.py $a); echo "$out"; echo "$out" | grep -q "ALL CLEAN" || echo "FAIL audit $a: layout findings above"; done
fi
echo "=== DONE"
} > "$LOG" 2>&1
grep -E "^===|RESULT|FAIL|passed|page errors|PAGEERR|Traceback|Error:" "$LOG"
BAD=$(grep -cE "FAIL|PAGEERR|Traceback|[1-9][0-9]* failed" "$LOG")
echo "--- $BAD line(s) with a failure; full log: $LOG"
[ "$BAD" = 0 ]
