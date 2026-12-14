"""lint_games.py: the definition-of-done checks that need no browser, for every file in src/games/ (release1-plan.md DoD 2, 9, 10).
No emoji; no CSS filter or blur; no network calls; only the engine's sampled sounds; each file parses.
Run from anywhere: python3 tests/lint_games.py   (exit code 1 when something fails)"""
import glob, os, re, subprocess, sys
ROOT = os.environ.get('WW_ROOT', os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')))
EMOJI = re.compile('[\U0001F300-\U0001FAFF☀-➿]')
bad = 0
for f in sorted(glob.glob(f'{ROOT}/src/games/*.js') + glob.glob(f'{ROOT}/src/games/*.css')):
    s, why = open(f, encoding='utf8').read(), []
    if EMOJI.search(s): why.append('emoji')
    if f.endswith('.css') and re.search(r'(?<![-\w])filter\s*:|backdrop-filter|blur\(', s): why.append('CSS filter or blur')
    if re.search(r'fetch\(|XMLHttpRequest|https?://|import\(|WebSocket', s.replace('http://www.w3.org/2000/svg', '')): why.append('network call')
    if f.endswith('.js'):
        if re.search(r'\b(tone|noise)\(', s): why.append('synthesized sound')
        if subprocess.run(['node', '-e', "new Function(require('fs').readFileSync(process.argv[1],'utf8'))", f], capture_output=True).returncode: why.append('does not parse')
    if why: bad += 1; print(f'FAIL {os.path.relpath(f, ROOT)}: {", ".join(why)}')
print(f'lint: {"no problems" if not bad else str(bad) + " file(s) with problems"}')
sys.exit(1 if bad else 0)
