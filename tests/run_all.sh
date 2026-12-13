#!/bin/bash
# Full regression: build, then the engine tests and every game's play-through test.
# Needs: python3 with playwright, and Chrome at /usr/bin/google-chrome (or set CHROME). The log goes to /tmp/ww-regression.log.
# Usage: bash tests/run_all.sh            (from anywhere; WW_ROOT defaults to this repo)
HERE="$(cd "$(dirname "$0")" && pwd)"; export WW_ROOT="${WW_ROOT:-$(cd "$HERE/.." && pwd)}"
LOG=/tmp/ww-regression.log
F='agent-proxy\|connect_rejected\|If you need\|Allowed domains\|Use the Read'
{
echo "=== build"; (cd "$WW_ROOT" && node -e "new Function(require('fs').readFileSync('src/app.js','utf8'))" && echo "syntax ok" && python3 tools/build.py)
cd "$HERE/engine"
echo "=== smoke 1180x820"; timeout 400 python3 smoke.py 1180x820 2>&1 | grep -v "$F"
echo "=== smoke 390x844"; timeout 400 python3 smoke.py 390x844 2>&1 | grep -v "$F"
echo "=== smoke 844x390"; timeout 400 python3 smoke.py 844x390 2>&1 | grep -v "$F"
echo "=== play 1180x820"; timeout 900 python3 play.py 1180x820 2>&1 | grep -v "$F"
echo "=== play 390x844"; timeout 900 python3 play.py 390x844 2>&1 | grep -v "$F"
echo "=== engine"; timeout 400 python3 engine_tests.py 2>&1 | grep -v "$F"
echo "=== registry"; timeout 400 python3 registry_tests.py 2>&1 | grep -v "$F"
echo "=== hooks"; timeout 200 python3 hooks_test.py 2>&1 | grep -v "$F"
echo "=== choose"; timeout 200 python3 choose_test.py 2>&1 | grep -v "$F"
cd "$HERE/games"
for t in *_test.py; do echo "=== $t"; timeout 1800 python3 "$t" 2>&1 | grep -v "$F"; done
cd "$HERE/engine"
echo "=== audit"; timeout 900 python3 audit.py 2>&1 | grep -v "$F"
echo "=== DONE"
} > "$LOG" 2>&1
grep -E "^===|RESULT|FAIL|passed|page errors" "$LOG"
