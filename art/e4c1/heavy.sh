#!/bin/bash
# E4c1 heavy chain, one Blender job at a time under the lock. usage: heavy.sh <tag>  (tag picks output roots: run1 / run2)
set -e
R=$1; T=/home/claude/art9/t3d; S=/home/claude/art9/scene
cd $T
export TILT=20 WALK_OFF=0 PX4=px4s PX32=px32s
L="flock /home/claude/heavy.lock"
echo "== build $(date +%T)"; $L python3 tools/build.py kaymuse still "" 2>&1 | grep -E "TRIS|DONE|Error|Traceback" || true
echo "== rig $(date +%T)"; NO_GLB=1 $L python3 tools/rig.py kaymuse still/kaymuse.blend game 2>&1 | grep -E "GAME_TRIS|Error|Traceback" || true
echo "== pose $(date +%T)"; $L python3 tools/pose_sit.py game/kaymuse_game.blend game/kaymusesit_game.blend 2>&1 | grep -E "SAVED|Error|Traceback" || true
mkdir -p px4s; cp kaymuse_fit20.json px4s/kaymusesit_fit.json
echo "== dirs $(date +%T)"; $L python3 tools/dirs.py game/kaymusesit_game.blend px4s kaymusesit sit 0 2>&1 | grep -E "DONE|Error|Traceback" || true
echo "== convert $(date +%T)"; python3 tools/convert.py kaymusesit S_sit00 2>&1 | tail -2
cd $S
echo "== tower $(date +%T)"; $L python3 tower.py out 2>&1 | grep -E "TRIS|Error|Traceback" | cut -c1-300 || true
echo "== throne $(date +%T)"; $L python3 throne.py out 2>&1 | grep -E "Error|Traceback|SAVED|DONE" || true
echo "== END $(date +%T)"
