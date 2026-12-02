# E4c1 brief: rebuild the approved start screen and intro art as game assets (art only, no game code)
Goal: the start screen (E1, approved 10:29) and the throne room plus intro (E2, approved 10:35) are needed as game assets. Their PNG outputs were lost when the machine was wiped; only the scripts survive, in the claude.ai Project. Regenerate them from those scripts unchanged, and package them for the game. Do not edit the game file.

Inputs (UPDATE: the lead saved the scripts to disk - tower, scene_px, menu, room, throne in /home/claude/art9/scene/, pose_sit.py in /home/claude/art9/t3d/tools/; ambush.py is not needed for E4c; skip the Projects fetch):
- Fetch with the Projects tool (method project_read): claude/art/scene/tower.py, scene_px.py, menu.py, room.py, throne.py, ambush.py, claude/art/t3d/pose_sit.py.
- Read claude/HANDOFF.md, the lines about E1/E2. Search for "E1 DONE" and "E2 sample DONE"; don't read the whole doc.
- If the Projects tool is unavailable, stop and report it.
- Put them in /home/claude/art9/scene/ (and pose_sit.py in /home/claude/art9/t3d/tools/).
- The figure pipeline is on disk: /home/claude/art9/t3d (run_fig.sh, tools/, kaymuse_fit20.json, final/figures_atlas.*). Python bpy 5.3.0 is installed as a module (python3 -c "import bpy"). The klad build is at /home/claude/klad.
- HANDOFF notes: convert.py needs the WHO_P mapping 'kaymusesit' -> 'kaymuse'. Add that one line to the art9 copy and log it.

Outputs, in /home/claude/art9/scene/out/ and also copied into /home/claude/work/e4b/assets/scene/ (new folder):
- tower_bg.png: start screen background, 416x208, game px.
- menu_ui.png + menu_ui.json: title plate, the three buttons (START / OPTIONS / CREDITS) idle and hover, and torch flame frames, as an atlas with rects.
- throne_room.png: 416x208, without her.
- kaymuse_sit.png + json: the seated sprite with its ground point.
- intro.json: the storyboard timings from room.py:
  - zoom 1 -> 7x into the throne window at game px (293, 54), 14 frames;
  - crimson flash;
  - iris (6);
  - push-in 1 -> 2x (8);
  - line typing (10).
  Give these as times and parameters, so the game draws them live from tower_bg and throne_room. No baked zoom frames unless room.py makes them; if it does, report the size.
- Her line goes in as text data only: "Another Hero. Another \"chosen one\". How original." / "Fine. I'll build him a dungeon so cruel he begs to be un-chosen." The game draws it with its Ark font.

Gates (report each):
- 0 semi-transparent pixels in every PNG.
- Colour counts. E1 was recorded at 37 colours on screen and the E2 still at 42; report yours against those.
- Button height: 45 CSS px on a 390 px phone, minimum 44.
- Text contrast: at least 4.5:1.
- Deterministic: identical md5 on a second run.
- Shots:
  - start_menu_3x.png;
  - start_menu_hover_3x.png;
  - throne_room_3x.png with her seated and the line box;
  - intro_storyboard_2x.gif.
  The owner approved the earlier renders from these same scripts; your shots are how he confirms they match.

Rules:
- Run Blender and Cycles jobs under `flock /home/claude/heavy.lock`, one at a time. The machine has 2 cores and 7 GB.
- Never dump big files or long logs.
- Do not change any approved look or wording. If a script fails or needs a change to run, change the least possible and log it.
- Write only in /home/claude/art9/ and /home/claude/work/e4b/assets/scene/.
- Report under 15 lines and log under "## E4c1 writer" in /home/claude/work/E4_LOG.md.
