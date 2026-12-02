#!/bin/bash
# one figure through the pipeline: build -> rig -> 8 standing + 6x8 walk renders -> convert -> klad clean.
# usage: run_fig.sh <who> <fig_rows> <sole_row> [walk_off]   (SKIP_CLEAN=1 skips the klad clean-up)
# settings per figure (recovered 2026-12-02 by matching the saved ground rows; round 2 sizes): skeleton 28 31, wraith 28 29, summoner 29 31,
#   drone 22 27, imp 25 31 (round 1: 22), charm 20 27, shieldwall 25 31, grabber 26 31, herder 30 31, crusader 30 31 0 (approved, old walk
#   sampling), crusaderb 30 31. Then: python3 assemble.py (gates + atlas in final/), python3 readback.py <models> (klad read-back).
# needs: pip install bpy==5.3.0 (python 3.13), klad built with cargo build --release -p klad-cli (KLAD=<path to klad>), sprites20.json and
#   floor.py (claude/art/tiles) and dlib.py in /home/claude/art9, tools/*.py in ./tools
set -e
cd /home/claude/art9/t3d
W=$1; export FIG_ROWS=$2 SOLE_ROW=$3 WALK_OFF=${4:-2} TILT=20 PX4=px4t20 PX32=px32t20
B=python3
rm -f px4t20/${W}_fit.json
$B tools/build.py $W still "" 2>&1 | grep -E "TRIS|DONE|Error" || true
NO_GLB=1 $B tools/rig.py $W still/$W.blend game 2>&1 | grep -E "GAME_TRIS|Error" || true
$B tools/dirs.py game/${W}_game.blend px4t20 $W 2>&1 | grep -E "^FIT |GROUND|Error" || true
for f in 0 4 8 12 16 20; do $B tools/dirs.py game/${W}_game.blend px4t20 $W walk $f 2>&1 | grep -E "Error" || true; done
tags=""
for d in S SE E NE N NW W SW; do python3 tools/convert.py $W $d; tags="$tags,$d"; for f in 00 04 08 12 16 20; do python3 tools/convert.py $W ${d}_walk$f; tags="$tags,${d}_walk$f"; done; done
if [ -z "$SKIP_CLEAN" ]; then python3 tools/px_clean.py $W ${tags#,} 2>&1 | tail -1; fi
echo "END $W"
