#!/bin/bash
# Flake rate of the E4c2 checks on one fixed build: N standalone runs, nothing else open (rule: one heavy job at a time).
# usage: tools/flake/run_e4c2.sh N GAME LOG   (assertions unchanged; this only repeats the check)
N=${1:-20}; GAME=$2; LOG=$3
cd "$(dirname "$0")/../../builds/e4b" || exit 1
echo "game $(sha256sum "$GAME" | cut -c1-12) runs $N start $(date +%H:%M:%S)" > "$LOG"
for i in $(seq 1 "$N"); do
  echo "== run $i $(date +%H:%M:%S)" >> "$LOG"
  NODE_PATH=/opt/npm-tools/node_modules timeout 900 node tests/e4c2_checks.js "$GAME" 2>&1 | grep -E '^(PASS|FAIL)|of [0-9]+|Error' | cut -c1-400 >> "$LOG"
done
echo "exit $(date +%H:%M:%S)" >> "$LOG"
