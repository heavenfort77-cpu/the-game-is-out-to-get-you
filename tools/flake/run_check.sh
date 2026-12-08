#!/bin/bash
# Flake rate of one standalone check file on one fixed build: N runs, nothing else open (rule: one heavy job at a time).
# Keeps PASS / FAIL lines, the detail line under each FAIL (run_e4c2.sh dropped them), the summary and runner errors.
# usage: tools/flake/run_check.sh CHECK N GAME LOG   (CHECK = e4c2 | e4d | ...; GAME inside builds/e4b; assertions unchanged)
CHECK=$1; N=${2:-20}; GAME=$3; LOG=$4
cd "$(dirname "$0")/../../builds/e4b" || exit 1
echo "check $CHECK game $(sha256sum "$GAME" | cut -c1-12) runs $N start $(date +%H:%M:%S)" > "$LOG"
for i in $(seq 1 "$N"); do
  echo "== run $i $(date +%H:%M:%S)" >> "$LOG"
  NODE_PATH=/opt/npm-tools/node_modules node "tests/${CHECK}_checks.js" "$GAME" > "$LOG.tmp" 2>&1
  grep -E -A1 '^FAIL' "$LOG.tmp" | grep -v '^--$' | cut -c1-600 >> "$LOG"
  grep -E 'of [0-9]+ .*pass|page errors|RUNNER ERROR' "$LOG.tmp" | cut -c1-300 >> "$LOG"
done
rm -f "$LOG.tmp"; echo "exit $(date +%H:%M:%S)" >> "$LOG"
