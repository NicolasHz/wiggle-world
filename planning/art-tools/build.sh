#!/bin/sh
# concatenate art parts into the deliverable and syntax-check it
set -e
cat planning/art-tools/parts/*.js > src/art.js.tmp
node -e "new Function(require('fs').readFileSync('src/art.js.tmp','utf8'))"
mv src/art.js.tmp src/art.js
node -e "new Function(require('fs').readFileSync('src/art.js','utf8'))" && echo "SYNTAX_OK $(wc -c < src/art.js) bytes"
