// E4e3 (owner 2026-12-03: 7 single-route shapes; owner-agreed retune 02:30): the "switch off draws exactly what game_before_X draws"
// checks compare against the old build with the changes made on purpose since then swapped into its source: the new SHAPES and their
// names, and the retuned CONFIG values (hearts, fire timing, budget, the HUD Dash slot for 5 hearts). Everything else in the old build is
// left as it was, so the checks still prove the switch-off path draws the old picture. The new side runs with SPAWN_SAFE off (old
// spawn tiles, E4e1 fix 9 is its own switch).
// E4e6 (panel 2026-12-03, game changed on purpose): the balance values set since, so the old drawing runs the same simulation
const KEYS = ['moved', 'noFill', 'greedLine', 'HEARTS', 'FIRE_DELAY', 'FIRE_COL_TIME', 'FIRE2_DELAY', 'BUDGET_PER_ROOM', 'ORB_CHANCE', 'SIDE_PLAIN', 'SIDE_REMIX', 'LANTERN_R',
  'SAW_SPEED', 'SKEL_SPEED', 'FIREBALL_SPEED', 'DRONE_GAP', 'CRUELTY'];
const UI_KEYS = ['DASH_LABEL_X', 'DASH_X', 'DASH_W'];
// it1 (owner 2026-12-04 08:51 "replace all it", game changed on purpose): the reworded TEXT literals, [old source text, new]
const IT1_TEXT = [
  ["'He walks this line. Put pain on it. Anywhere else is interior decorating.'", "'He walks this line. Put the pain there. Anywhere else is interior decorating.'"],
  ["'Red frame: it threatens nothing. Like my last three Heroes.'", "'Red frame: that piece threatens nothing. Like my last three Heroes.'"],
  ["'The tiles flash where it hurts. Memorise them. Someone will need to.'", "'The tiles flash where the pain lands. Memorise them. Someone will need to.'"],
  ["\"Test it on a dummy Hero. He won't complain. The real one never shuts up.\"", "\"Test the room on a dummy Hero. He won't complain. The real one never shuts up.\""],
  ["'Dash through the worst of it. Gracefully. Mostly.'", "'Dash through the worst of the traps. Gracefully. Mostly.'"],
  ["'The door opens on the beat. Miss it, wait for the next one. Story of my life.'", "'The door opens on the beat. Miss the beat, wait for the next one. Story of my life.'"],
  ["'Make it hurt. He has it coming.'", "'Make the Hero hurt. He earned every spike.'"],
  ["'Shoots its line every beat.'", "'Fires along the line each beat.'"],
  ["'3x3 bog. Half speed in it.'", "'3x3 bog. Half speed inside.'"],
  ["'Warns, then burns its line.'", "'Warns, then burns the line.'"],
  ["'Tap it to turn it. Any tool but Erase.'", "'Tap the piece again to turn the aim. Any tool but Erase.'"],
  ["'Shield Wall: his Sidekicks. Slash one to break it.'", "'Shield Wall: his Sidekicks. Slash one to break the wall.'"],
  ["'Grabber: his Sidekick. Grabs you, slows you. Slash it.'", "'Grabber: his Sidekick. Grabs you, slows you. Slash the Grabber.'"],
  ["'Unspent: {r}. Spend it. Mercy scores nothing.'", "'Unspent: {r}. Spend every point. Mercy scores nothing.'"],
  ["'He limps on. Build it crueller.'", "'He limps on. Build crueller.'"],
  ["'\"Cute dungeon. I made it better.\"'", "'\"Cute dungeon. I improved the place.\"'"],
  ["'Let him heal (it lasts longer)'", "'Let him heal (the fight lasts longer)'"],
  ["'The throne is cold. It always is.'", "'The throne is cold. Always has been.'"],
  ["'\"Never again\"? The multiverse heard you. Live it all again?'", "'\"Never again\"? The multiverse heard you. Live every cycle again?'"],
  ["\"Crawl back to Cycle {c}'s throne? It costs {n} score: a quarter of your cruelty.\"", "\"Crawl back to Cycle {c}'s throne? The price: {n} score, a quarter of your cruelty.\""],
  ["'your grid glows before it bites. Cross while it is dark.'", "'your grid glows before the stab. Cross while the grid is dark.'"],
  ["'the 3x3 zone glows before the strike. Leave while it glows.'", "'the 3x3 zone glows before the strike. Leave while the zone glows.'"],
  ["'it glows while charging, then arcs 3 tiles. Leave the glow.'", "'the coil glows while charging, then arcs 3 tiles. Leave the glow.'"],
  ["'the blade runs back and forth. Cross behind it.'", "'the blade runs back and forth. Cross behind the blade.'"],
  ["'it winds up before the cleave. Step back, then slash.'", "'a skeleton winds up before the cleave. Step back, then slash.'"],
  ["'it flashes before the throw. Sidestep, or slash the bone.'", "'a skeleton flashes before the throw. Sidestep, or slash the bone.'"],
  ["'dodge the grab wind-up; slash only while it is solid.'", "'dodge the grab wind-up; slash only while the wraith is solid.'"],
  ["'the Prism fires your own shots back. Leave its line or slash the shard.'", "'the Prism fires your own shots back. Leave the shard\\'s line or slash the shard.'"]];
// teach1 (owner 2026-12-06 18:15, 20:0x, game changed on purpose): Erase is Remove, the turn line drops its Erase clause, tutorial line 4
const TEACH1_TEXT = [
  ["'Tap the piece again to turn the aim. Any tool but Erase.'", "'Tap the piece again to turn the aim.'"],
  ["pillar: 'Pillar', erase: 'Erase' }", "pillar: 'Pillar', erase: 'Remove' }"],
  ["'Red frame: that piece threatens nothing. Like my last three Heroes.'", "'Red ghost: that piece walls off his path. No path, no pain.'"]];
function oldWithNew(oldSrc, newSrc) {
  let s = oldSrc;
  const sh = /  const SHAPES = \[[\s\S]*?\]\];\n/;
  s = s.replace(sh, newSrc.match(sh)[0]);
  const nm = /  shapes: \[[^\]]*\],/;
  s = s.replace(nm, newSrc.match(nm)[0]);
  for (const k of KEYS) { const re = new RegExp('^  ' + k + ': [^\\n]+,$', 'm'); const v = newSrc.match(re); if (v) s = s.replace(re, v[0]); }
  for (const [o, n] of IT1_TEXT) s = s.split(o).join(n);
  for (const [o, n] of TEACH1_TEXT) s = s.split(o).join(n);
  for (const k of UI_KEYS) { const re = new RegExp('\\b' + k + ': [0-9]+,'); const v = newSrc.match(re); if (v && re.test(s)) s = s.replace(re, v[0]); }
  return s;
}
// it1 (owner 08:51): rayPreview off (the aimed piece's preview in the category's tiles again).
// the new build with its on-purpose look changes switched off, for pixel comparisons with older builds: SPAWN_SAFE, and from 2026-12-03 (owner 14:42-16:05)
// the route always shown, no gate marks, (owner 23:27, audit1) the ghost only where a tap acts, (23:32, audit2) trap-aware minions and the slash shove, the open-route legality (no red pieces), the arrow over Kaymuse, the room tab counts and pulse
function spawnOff(src) {
  // teach1: lock guard, fitting tiles, Remove hint and the 3x3 over walls off
  // fire1 / fire2: the shader fire and the rising sprite flames off (the old ember strip)
  // gfx1 (owner 2026-12-07 22:01): the light pool and the foot shadows off
  // b8 (owner 2026-12-08 10:08): fire look, embers, placement pop, wall faces, kill flash, chamber grade off; c4: monWait off
  // T1 batch 1 (owner 2026-12-09): room stepper off (tabs back at x 2 + i * 43); T1 batch 2: next-step arrow and Tap -> Click off; T1 batch 3: hit tint off;
  // T1 batch 4: taunts and ring off
  // T1 batch 4: Hero taunts and the chamber 1 ring off. The FEATURES line must match (a changed line once switched nothing off, silently)
  // VFX passes 1-3 (2026-12-09): tells above the decoration, throw / pit fall and throne retake effects off; art pass: baked light, the art pass tiles (art2) and the joined text panel (oneStrip) off
  // fp2 (owner 2026-12-10): no build after a death, revenge scene, slash line, stains, pits, lifted floor and the rim off
  // hook1 (owner 2026-12-10 20:53): the five visual fixes off
  // cards1 (2026-12-13): why1 put new switches (keepDungeon ... bladeFed) and cards1 its own (inPlace, cardScenes, fleeBanner) before
  // arrowSpend, so the run is matched from arrowSpend on, wherever it sits in the FEATURES line
  const F0 = 'arrowSpend: true, cruelLeft: true, twistHold: true, slashFirst: true, lessLessons: true, arrowWhy: true, dragAim: true, redOrb: true, monCC: true, bossTouch: false, clickAim: true, youLight: true, petSide: true, spikeWarn: true, hersLook: true, turnScene: true, moveArt: true, cardArt: true, roomArt: true, reclaim: true, rangerFights: true, noRebuild: true, revenge: true, cruelBark: true, ages: true, pits: true, brightRooms: true, youRim: true, tapFit: true, barkLow: true, arrowAll: true, remixFlip: true, riseAgain: true, deathScore: true, crowd: true, art2: true, oneStrip: true, bakeLight: false, throwFx: true, retakeFx: true, tellTop: true, taunts: true, ring1: true, hitTint: true, nextArrow: true, clickWords: true, roomStep: true,';
  const F1 = 'FEATURES: { taunts: true, ring1: true, hitTint: true, nextArrow: true, clickWords: true, roomStep: true,';
  if (src.indexOf(F0) < 0 && src.indexOf(F1) < 0 && src.indexOf('FEATURES: { hitTint: true, nextArrow: true, clickWords: true, roomStep: true,') < 0) throw new Error('spawnOff: the FEATURES line changed; update tests/cmp_copy.js');
  return src.replace(F0, 'arrowSpend: false, cruelLeft: false, twistHold: false, slashFirst: false, lessLessons: false, arrowWhy: false, dragAim: false, redOrb: false, monCC: false, bossTouch: false, clickAim: false, youLight: false, petSide: false, spikeWarn: false, hersLook: false, turnScene: false, moveArt: false, cardArt: false, roomArt: false, reclaim: false, rangerFights: false, noRebuild: false, revenge: false, cruelBark: false, ages: false, pits: false, brightRooms: false, youRim: false, tapFit: false, barkLow: false, arrowAll: false, remixFlip: false, riseAgain: false, deathScore: false, crowd: false, art2: false, oneStrip: false, bakeLight: false, throwFx: false, retakeFx: false, tellTop: false, taunts: false, ring1: false, hitTint: false, nextArrow: false, clickWords: false, roomStep: false,')
    .replace(F1, 'FEATURES: { taunts: false, ring1: false, hitTint: false, nextArrow: false, clickWords: false, roomStep: false,').replace('FEATURES: { hitTint: true, nextArrow: true, clickWords: true, roomStep: true,', 'FEATURES: { hitTint: false, nextArrow: false, clickWords: false, roomStep: false,').replace('fireLook: true, embers: true, placePop: true, wallFace: true, killFlash: true, chamberGrade: true,', 'fireLook: false, embers: false, placePop: false, wallFace: false, killFlash: false, chamberGrade: false,').replace('lightPool: true, footShadow: true,', 'lightPool: false, footShadow: false,').replace('fireShader: true, fireRise: true,', 'fireShader: false, fireRise: false,').replace('lockGuard: true, fitShow: true, removeHint: true,', 'lockGuard: false, fitShow: false, removeHint: false,').replace('patchWalls: true,', 'patchWalls: false,').replace('rayPreview: true,', 'rayPreview: false,').replace('SPAWN_SAFE: true,', 'SPAWN_SAFE: false,').replace('BUILD_ROUTE_ONLY_RED: false,', 'BUILD_ROUTE_ONLY_RED: true,').replace('BUILD_GATES: false,', 'BUILD_GATES: true,').replace('BUILD_GATES_ONLY_RED: true,', 'BUILD_GATES_ONLY_RED: false,')
    .replace('monAvoid: true, monWait: true, slashKb: true,', 'monAvoid: false, monWait: false, slashKb: false,').replace('ghostRule: true,', 'ghostRule: false,').replace('LEGAL_ANY: true,', 'LEGAL_ANY: false,').replace('youMark: true,', 'youMark: false,').replace('roomNudge: true,', 'roomNudge: false,')
    .replace('safeStart: true, sideTag: true, seenBanner: true, splitCards: true, plainDeath: true, keepBuild: true,', 'safeStart: false, sideTag: false, seenBanner: false, splitCards: false, plainDeath: false, keepBuild: false,');
}
module.exports = { oldWithNew, spawnOff };
