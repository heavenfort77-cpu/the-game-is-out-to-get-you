#!/bin/sh
# panel15 (game-code-clean 18.7 ratchet, owner 2026-12-15 "do all"): list static FAILs the new build adds over the old one.
# Usage: sh tools/static/ratchet.sh <before.html> <after.html>. Prints "RATCHET PASS" or each added FAIL and "RATCHET FAIL"; exit 1 on FAIL.
# Needs acorn + acorn-walk (npm i acorn acorn-walk). Line numbers and lengths are left out so moved code is not counted as new.
D=$(dirname "$0")
norm() { node "$D/check-static.cjs" "$1" | grep '^FAIL' | sed -E 's/ at lines? [0-9]+( and [0-9]+)?//; s/is [0-9]+ lines/is long/; s/nests [0-9]+ levels/nests deep/' | sort; }
norm "$1" > /tmp/ratchet_a.txt; norm "$2" > /tmp/ratchet_b.txt
NEW=$(comm -13 /tmp/ratchet_a.txt /tmp/ratchet_b.txt)
if [ -z "$NEW" ]; then echo "RATCHET PASS ($(wc -l < /tmp/ratchet_b.txt) FAIL kept as baseline)"; exit 0; fi
echo "$NEW"; echo "RATCHET FAIL"; exit 1
