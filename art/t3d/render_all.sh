#!/bin/bash
# renders all 11 batch D figures (round 2 sizes from run_fig.sh), each under the shared heavy lock; klad clean runs afterwards
cd /home/claude/art9/t3d
for spec in "skeleton 28 31" "wraith 28 29" "summoner 29 31" "drone 22 27" "imp 25 31" "charm 20 27" "shieldwall 25 31" "grabber 26 31" "herder 30 31" "crusader 30 31 0" "crusaderb 30 31"; do
  set -- $spec
  S=$SECONDS; flock /home/claude/heavy.lock env SKIP_CLEAN=1 ./run_fig.sh $spec > logs/$1.log 2>&1; echo "TIME $1 $((SECONDS-S)) s" >> logs/$1.log
  tail -1 logs/$1.log; grep -E "TIME|GROUND|Error|Traceback" logs/$1.log | head -4
done
echo ALLDONE
