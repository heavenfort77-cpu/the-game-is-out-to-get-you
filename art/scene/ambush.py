# Batch E2 ambush cutscenes as data (one script per ranger and cycle) and a preview player that renders them at play size.
# The game plays the same scripts (same step names and times) in real time.
# usage: python3 ambush.py <script|all> <outdir>
#   scripts: blue yellow green pink red (cycles 1-5, owner approved 10:35), mv_blue mv_yellow mv_green mv_pink (multiverse cycles 1-4 =
#   game cycles 6-9, owner 10:41), self1 self2 self3 (cycle 10 on: Kaymuse jumps in herself, exasperated; the variant rotates by cycle)
import json, math, os, sys, random
import numpy as np
from PIL import Image
sys.path.insert(0, '/home/claude/art9'); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
# floor and room are only needed by the preview player (not saved here)

WHO, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
# ===================== CONFIG =====================
CONFIG = {
    # preview frame rate (the game runs the same script in real time)
    "FPS": 12,
    # walking speed (game px per second): walk, Green's late run; walk-cycle frames per second (approved walk: 6 frames per 1 s clip)
    "WALK_SPEED": 38, "RUN_SPEED": 80, "WALK_FPS": 6,
    # typing speed of dialog, characters per second
    "TYPE_CPS": 45,
    # positions in the throne room (game px): her seat, the trapdoor, where the ranger stops, the door below the screen, the lever,
    # the foot of the dais (where a ranger stands to reach the throne)
    "SEAT": (208, 116), "TRAP": (208, 150), "STOP": (208, 176), "DOOR": (208, 236), "LEVER": (236, 152), "DAIS": (208, 132),
    # Kaymuse's hit colours (approved hit reaction 07:54: lightness bands to these, 12 Hz on/off)
    "HIT": ["#6e1422", "#ff3355", "#ffc0b8"],
    # ranger suit ramps (shade, base, lit), from the approved sprite palettes
    "SUITS": {"blue": ["#1f3a8a", "#3a7bff", "#8ab4ff"], "yellow": ["#a8761a", "#f2d23c", "#fff09a"], "green": ["#1c6b34", "#3ccf5a", "#9cf2a8"],
              "pink": ["#a3306e", "#ff6fb5", "#ffb3d9"], "red": ["#8e1d2c", "#e2432a", "#ff8456"]},
    # multiverse rangers: same suits, visor and glint turned crimson (from another universe, and they read the notes)
    "MV_VISOR": {"#1f1c2c": "#3a0a14", "#4a5a9a": "#a01e32", "#9fd8ff": "#ff3355"},
    "KAY_PLATE": "#6e1422",
    # closing captions: the Hero throws her (existing TEXT.betrayal3) / she jumps herself
    "CAPTION": "He throws Kaymuse down her own pit and doubles everything. Climb back.",
    "CAPTION_SELF": "She jumps before he can push. The dungeon doubles anyway. Climb back.",
    # ending fade: number of darkening steps from full colour to black (a stepped fade keeps the pixel look)
    "FADE_STEPS": 8,
}
L = lambda *s: list(s)
# per-script steps; "who": ranger | kay. Times in seconds from the start of the scene.
SCRIPTS = {
    "blue": {"suit": "blue", "name": "Blue Ranger", "steps": [
        {"t": 0.3, "do": "walk", "who": "ranger", "to": "STOP", "face": "N"},
        {"t": 1.9, "do": "say", "who": "ranger", "text": L("Relax, Your Darkness. Go with the flow."), "for": 2.4},
        {"t": 4.4, "do": "effect", "name": "riptide", "for": 1.9},
        {"t": 4.5, "do": "hit", "who": "kay"},
        {"t": 4.8, "do": "slide", "who": "kay", "to": "TRAP", "dur": 0.8},
        {"t": 5.4, "do": "trap", "open": True},
        {"t": 5.6, "do": "drop", "who": "kay", "dur": 0.45},
        {"t": 6.2, "do": "trap", "open": False},
        {"t": 6.5, "do": "walk", "who": "ranger", "to": "SEAT", "face": "N"},
        {"t": 8.0, "do": "sit", "who": "ranger"},
        {"t": 8.3, "do": "say", "who": "ranger", "text": L("Mm. Still warm."), "for": 1.8},
        {"t": 10.3, "do": "caption", "for": 2.4}]},
    "yellow": {"suit": "yellow", "name": "Yellow Ranger", "steps": [
        {"t": 0.3, "do": "walk", "who": "ranger", "to": "STOP", "face": "N"},
        {"t": 1.9, "do": "say", "who": "ranger", "text": L("Nice place! Mind if I... already did."), "for": 2.4},
        {"t": 4.3, "do": "effect", "name": "charge", "for": 0.6},
        {"t": 4.9, "do": "effect", "name": "lightning", "for": 0.35},
        {"t": 4.9, "do": "trap", "open": True},
        {"t": 4.95, "do": "hit", "who": "kay"},
        {"t": 5.0, "do": "arc", "who": "kay", "to": "TRAP", "dur": 0.7, "height": 34},
        {"t": 5.7, "do": "drop", "who": "kay", "dur": 0.45},
        {"t": 6.3, "do": "trap", "open": False},
        {"t": 6.5, "do": "walk", "who": "ranger", "to": "DAIS", "face": "N"},
        {"t": 8.0, "do": "gem"},
        {"t": 8.2, "do": "face", "who": "ranger", "face": "S"},
        {"t": 8.3, "do": "say", "who": "ranger", "text": L("Shocking. Truly."), "for": 1.8},
        {"t": 10.3, "do": "caption", "for": 2.4}]},
    "green": {"suit": "green", "name": "Green Ranger", "steps": [
        {"t": 0.4, "do": "kaylook"},
        {"t": 2.2, "do": "run", "who": "ranger", "to": "STOP", "face": "N"},
        {"t": 3.2, "do": "say", "who": "ranger", "text": L("Sorry, sorry, am I late? I'm late."), "for": 2.2},
        {"t": 5.4, "do": "trap", "open": True},
        {"t": 5.5, "do": "effect", "name": "vines", "for": 1.5},
        {"t": 6.1, "do": "hit", "who": "kay"},
        {"t": 6.2, "do": "slide", "who": "kay", "to": "TRAP", "dur": 0.5},
        {"t": 6.7, "do": "drop", "who": "kay", "dur": 0.45},
        {"t": 7.3, "do": "trap", "open": False},
        {"t": 7.6, "do": "face", "who": "ranger", "face": "E"},
        {"t": 8.0, "do": "face", "who": "ranger", "face": "W"},
        {"t": 8.4, "do": "face", "who": "ranger", "face": "S"},
        {"t": 8.5, "do": "say", "who": "ranger", "text": L("Wait, they already took the good stuff?"), "for": 2.2},
        {"t": 10.9, "do": "caption", "for": 2.4}]},
    "pink": {"suit": "pink", "name": "Pink Ranger", "steps": [
        {"t": 0.3, "do": "walk", "who": "ranger", "to": "STOP", "face": "N"},
        {"t": 1.9, "do": "say", "who": "ranger", "text": L("Smile, Demon Lord! You're on camera!"), "for": 2.2},
        {"t": 4.1, "do": "effect", "name": "flash", "for": 0.25},
        {"t": 4.4, "do": "bubble", "who": "kay", "on": True},
        {"t": 4.6, "do": "float", "who": "kay", "to": "TRAP", "dur": 1.4},
        {"t": 5.6, "do": "trap", "open": True},
        {"t": 6.2, "do": "say", "who": "ranger", "text": L("Pop."), "for": 0.9},
        {"t": 6.6, "do": "bubble", "who": "kay", "on": False},
        {"t": 6.65, "do": "drop", "who": "kay", "dur": 0.45},
        {"t": 7.3, "do": "trap", "open": False},
        {"t": 7.6, "do": "face", "who": "ranger", "face": "S"},
        {"t": 7.7, "do": "say", "who": "ranger", "text": L("Cute fall. Ten out of ten."), "for": 2.0},
        {"t": 9.9, "do": "caption", "for": 2.4}]},
    "red": {"suit": "red", "name": "Red Ranger", "steps": [
        {"t": 0.3, "do": "walk", "who": "ranger", "to": "STOP", "face": "N"},
        {"t": 1.9, "do": "say", "who": "ranger", "text": L("Kaymuse! By the power of being the main character!"), "for": 2.6},
        {"t": 4.5, "do": "effect", "name": "jettell", "for": 0.5},
        {"t": 5.0, "do": "effect", "name": "jets", "for": 1.6},
        {"t": 5.1, "do": "hit", "who": "kay"},
        {"t": 5.2, "do": "arc", "who": "kay", "to": "TRAP", "dur": 0.55, "height": 16},
        {"t": 5.8, "do": "walk", "who": "ranger", "to": "LEVER", "face": "E"},
        {"t": 6.8, "do": "lever"},
        {"t": 6.8, "do": "trap", "open": True},
        {"t": 6.9, "do": "drop", "who": "kay", "dur": 0.45},
        {"t": 7.5, "do": "trap", "open": False},
        {"t": 7.7, "do": "face", "who": "ranger", "face": "S"},
        {"t": 7.8, "do": "say", "who": "ranger", "text": L("Plot armour. Look that up."), "for": 2.0},
        {"t": 10.0, "do": "caption", "for": 2.4}]},
    # ---- multiverse cycles 1-4 (game cycles 6-9): same rangers from other universes, new ways to dump her ----
    "mv_blue": {"suit": "blue", "name": "Multiverse Blue Ranger", "mv": True, "steps": [
        {"t": 0.3, "do": "walk", "who": "ranger", "to": "STOP", "face": "N"},
        {"t": 1.9, "do": "say", "who": "ranger", "text": L("My notes say you sit right there. Every time."), "for": 2.4},
        {"t": 4.3, "do": "say", "who": "ranger", "text": L("Tablecloth trick. Watch."), "for": 1.3},
        {"t": 5.6, "do": "effect", "name": "yank", "for": 0.9},
        {"t": 5.6, "do": "hit", "who": "kay"},
        {"t": 5.6, "do": "slide", "who": "kay", "to": "TRAP", "dur": 0.6},
        {"t": 6.1, "do": "trap", "open": True},
        {"t": 6.25, "do": "drop", "who": "kay", "dur": 0.45},
        {"t": 6.9, "do": "trap", "open": False},
        {"t": 7.1, "do": "face", "who": "ranger", "face": "S"},
        {"t": 7.2, "do": "say", "who": "ranger", "text": L("The dishes never move."), "for": 1.8},
        {"t": 9.2, "do": "caption", "for": 2.4}]},
    "mv_yellow": {"suit": "yellow", "name": "Multiverse Yellow Ranger", "mv": True, "steps": [
        {"t": 0.3, "do": "walk", "who": "ranger", "to": "STOP", "face": "N"},
        {"t": 1.9, "do": "say", "who": "ranger", "text": L("The other me already sold your throne.", "I'm just the delivery boy."), "for": 2.8},
        {"t": 4.8, "do": "effect", "name": "charge", "for": 0.5},
        {"t": 5.3, "do": "effect", "name": "lightning", "for": 0.3},
        {"t": 5.6, "do": "effect", "name": "lightning", "for": 0.3},
        {"t": 5.3, "do": "hit", "who": "kay"},
        {"t": 5.35, "do": "arc", "who": "kay", "to": "TRAP", "dur": 1.0, "height": 70},
        {"t": 5.9, "do": "trap", "open": True},
        {"t": 6.35, "do": "drop", "who": "kay", "dur": 0.45},
        {"t": 7.0, "do": "trap", "open": False},
        {"t": 7.2, "do": "say", "who": "ranger", "text": L("Express delivery. No refunds."), "for": 2.0},
        {"t": 9.4, "do": "caption", "for": 2.4}]},
    "mv_green": {"suit": "green", "name": "Multiverse Green Ranger", "mv": True, "steps": [
        {"t": 0.3, "do": "run", "who": "ranger", "to": "STOP", "face": "N"},
        {"t": 1.4, "do": "say", "who": "ranger", "text": L("Early for once! The notes said: get here first."), "for": 2.4},
        {"t": 3.9, "do": "trap", "open": True},
        {"t": 4.0, "do": "effect", "name": "throneVines", "for": 2.2},
        {"t": 4.6, "do": "effect", "name": "shake", "for": 0.8},
        {"t": 5.4, "do": "hit", "who": "kay"},
        {"t": 5.4, "do": "arc", "who": "kay", "to": "TRAP", "dur": 0.6, "height": 22},
        {"t": 6.0, "do": "drop", "who": "kay", "dur": 0.45},
        {"t": 6.6, "do": "trap", "open": False},
        {"t": 6.8, "do": "face", "who": "ranger", "face": "S"},
        {"t": 6.9, "do": "say", "who": "ranger", "text": L("And first to the loot. Character growth!"), "for": 2.2},
        {"t": 9.3, "do": "caption", "for": 2.4}]},
    "mv_pink": {"suit": "pink", "name": "Multiverse Pink Ranger", "mv": True, "steps": [
        {"t": 0.3, "do": "walk", "who": "ranger", "to": "STOP", "face": "N"},
        {"t": 1.9, "do": "say", "who": "ranger", "text": L("My universe voted you \"most likely to fall\"."), "for": 2.4},
        {"t": 4.3, "do": "effect", "name": "charm", "for": 0.7},
        {"t": 4.6, "do": "dazed", "who": "kay", "on": True},
        {"t": 4.7, "do": "say", "who": "ranger", "text": L("Left is right, sweetie. Walk that off."), "for": 2.0},
        {"t": 5.0, "do": "wander", "who": "kay", "to": "TRAP", "dur": 2.2},
        {"t": 6.7, "do": "trap", "open": True},
        {"t": 7.25, "do": "drop", "who": "kay", "dur": 0.45},
        {"t": 7.9, "do": "trap", "open": False},
        {"t": 8.1, "do": "face", "who": "ranger", "face": "S"},
        {"t": 8.2, "do": "say", "who": "ranger", "text": L("Called that one."), "for": 1.4},
        {"t": 9.8, "do": "caption", "for": 2.4}]},
    # ---- cycle 10 on: Kaymuse jumps before he can talk (variant = (cycle - 10) % 3) ----
    "self1": {"suit": "red", "name": "Multiverse Red Ranger", "mv": True, "self": True, "steps": [
        {"t": 0.3, "do": "walk", "who": "ranger", "to": "STOP", "face": "N"},
        {"t": 0.9, "do": "say", "who": "ranger", "text": L("Kaymuse! In the name of every univ-"), "for": 1.0},
        {"t": 1.9, "do": "say", "who": "kay", "text": L("Oh, for the love of- Yes. Pit. Again.", "Spare me the speech."), "for": 2.6},
        {"t": 4.5, "do": "stand", "who": "kay"},
        {"t": 4.7, "do": "kaywalk", "who": "kay", "to": "TRAP"},
        {"t": 5.8, "do": "trap", "open": True},
        {"t": 6.0, "do": "jump", "who": "kay", "dur": 0.7},
        {"t": 7.0, "do": "trap", "open": False},
        {"t": 7.3, "do": "say", "who": "ranger", "text": L("...I rehearsed that."), "for": 1.8},
        {"t": 9.3, "do": "caption", "self": True, "for": 2.6}]},
    "self2": {"suit": "blue", "name": "Multiverse Blue Ranger", "mv": True, "self": True, "steps": [
        {"t": 0.3, "do": "walk", "who": "ranger", "to": "STOP", "face": "N"},
        {"t": 1.6, "do": "say", "who": "kay", "text": L("Let me guess. Another universe, another notebook.", "Move."), "for": 2.6},
        {"t": 4.2, "do": "stand", "who": "kay"},
        {"t": 4.4, "do": "kaywalk", "who": "kay", "to": "TRAP"},
        {"t": 5.5, "do": "trap", "open": True},
        {"t": 5.7, "do": "jump", "who": "kay", "dur": 0.7},
        {"t": 6.7, "do": "trap", "open": False},
        {"t": 7.0, "do": "say", "who": "ranger", "text": L("Rude."), "for": 1.4},
        {"t": 8.6, "do": "caption", "self": True, "for": 2.6}]},
    "self3": {"suit": "yellow", "name": "Multiverse Yellow Ranger", "mv": True, "self": True, "steps": [
        {"t": 0.3, "do": "walk", "who": "ranger", "to": "STOP", "face": "N"},
        {"t": 1.6, "do": "say", "who": "kay", "text": L("You know what? I'll save us both the trouble."), "for": 2.4},
        {"t": 4.0, "do": "stand", "who": "kay"},
        {"t": 4.2, "do": "kaywalk", "who": "kay", "to": "TRAP"},
        {"t": 5.3, "do": "trap", "open": True},
        {"t": 5.5, "do": "jump", "who": "kay", "dur": 0.7},
        {"t": 6.5, "do": "trap", "open": False},
        {"t": 6.8, "do": "say", "who": "ranger", "text": L("...Can I at least keep the throne?"), "for": 2.0},
        {"t": 9.0, "do": "caption", "self": True, "for": 2.6}]},
    # ---- end of the first run (after Red, the player declines GO ON): her villain monologue, the screen fades and cuts her off ----
    "ending": {"suit": "red", "name": "", "ending": True, "steps": [
        {"t": 0.0, "do": "push", "z0": 1.0, "z1": 2.0, "dur": 20.0},
        {"t": 0.8, "do": "say", "who": "kay", "text": L("Five rangers. Five betrayals. Five climbs out of my own pit."), "for": 3.4},
        {"t": 4.4, "do": "say", "who": "kay", "text": L("They called this a curse. I call this a schedule."), "for": 3.0},
        {"t": 7.6, "do": "say", "who": "kay", "text": L("The same throne. The same smug Hero. The same fall."), "for": 3.2},
        {"t": 11.0, "do": "say", "who": "kay", "text": L("And every time, I climbed. Not because I hoped.", "Because I could."), "for": 3.6},
        {"t": 14.8, "do": "say", "who": "kay", "text": L("Let the multiverse take notes and send a thousand more."), "for": 3.4},
        {"t": 18.4, "do": "say", "who": "kay", "text": L("I would live all of this again. Every spike. Every fall.", "I've learned to love the climb. Even the fa-"), "for": 9.0},
        {"t": 11.0, "do": "fade", "dur": 10.8},
        {"t": 21.8, "do": "cut"},
        {"t": 21.8, "do": "hold", "for": 2.0}]},
}
# which script plays in which cycle (1-based); from cycle 10 the self-jump variants rotate
CYCLE_SCRIPT = {1: "blue", 2: "yellow", 3: "green", 4: "pink", 5: "red", 6: "mv_blue", 7: "mv_yellow", 8: "mv_green", 9: "mv_pink"}
SELF_ROTATION = ["self1", "self2", "self3"]
# ==================================================
# The preview player (frame rendering, effects, GIFs) from the project copy claude/art/scene/ambush.py is not reproduced here:
# the lead saved the data half only (E4d plays the scripts live in the game). Fetch the full file from the project for previews.
out = {k: {kk: (vv if kk != "steps" else [{a: b for a, b in s.items() if not a.startswith("_")} for s in vv]) for kk, vv in v.items()} for k, v in SCRIPTS.items()}
json.dump({"scripts": out, "cycle_script": CYCLE_SCRIPT, "self_rotation": SELF_ROTATION, "captions": [CONFIG["CAPTION"], CONFIG["CAPTION_SELF"]], "config": CONFIG},
          open(f"{OUT}/ambush_scripts.json", "w"), indent=1)
print(json.dumps({"scripts": len(SCRIPTS)}))
