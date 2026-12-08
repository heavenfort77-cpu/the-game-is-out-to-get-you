#!/bin/bash
# Field-data copy of a build: index.html + perf_overlay.js (loaded first in <head>) + assets, music, lib. The game file is not changed.
# usage: tools/field/make.sh OUT_DIR [GAME]
set -e
R="$(cd "$(dirname "$0")/../.." && pwd)"; OUT=$1; GAME=${2:-$R/builds/e4b/index.html}; SRC=$(dirname "$GAME")
SHA=$(sha256sum "$GAME" | cut -c1-12)
rm -rf "$OUT"; mkdir -p "$OUT"
cp -r "$SRC/assets" "$SRC/music" "$SRC/lib" "$OUT/"
sed "s/__BUILD__/$SHA/" "$R/tools/field/perf_overlay.js" > "$OUT/perf_overlay.js"
python3 - "$GAME" "$OUT/index.html" <<'PY'
import sys, re
s = open(sys.argv[1], encoding='utf-8').read()
meta = '<meta name="claude:search" content="Field test copy of a pixel-art dungeon game with a small perf button. It records frame times while you play on your own device and saves a summary.">'
s, n1 = re.subn(r'(<title>[^<]*</title>)', r'\1' + meta, s, count=1)
s, n2 = re.subn(r'(<head[^>]*>)', r'\1<script src="perf_overlay.js"></script>', s, count=1)
assert n1 == 1 and n2 == 1, (n1, n2)
open(sys.argv[2], 'w', encoding='utf-8').write(s)
PY
echo "field copy of $SHA in $OUT ($(find "$OUT" -type f | wc -l) files)"
