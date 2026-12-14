"""Which Chrome the tests drive: $CHROME when set, else the first one found on this machine (Linux, then macOS)."""
import os
PATHS = ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
         '/Applications/Chromium.app/Contents/MacOS/Chromium']
def chrome():
    return os.environ.get('CHROME') or next((p for p in PATHS if os.path.exists(p)), PATHS[0])

# launch arguments for every test. The page asks Google Fonts for one stylesheet; without the resolver rule a slow or
# absent network holds up the page's load event (a 30 s goto timeout). The tests need nothing but the local file.
ARGS = ['--disable-background-networking', '--no-first-run', '--host-resolver-rules=MAP * ~NOTFOUND']
