// E4e3 (owner 2026-12-03: 7 single-route shapes; owner-agreed retune 02:30): the "switch off draws exactly what game_before_X draws"
// checks compare against the old build with the changes made on purpose since then swapped into its source: the new SHAPES and their
// names, and the retuned CONFIG values (hearts, fire timing, budget, the HUD Dash slot for 5 hearts). Everything else in the old build is
// left as it was, so the checks still prove the switch-off path draws the old picture. The new side runs with SPAWN_SAFE off (old
// spawn tiles, E4e1 fix 9 is its own switch).
// E4e6 (panel 2026-12-03, game changed on purpose): the balance values set since, so the old drawing runs the same simulation
const KEYS = ['HEARTS', 'FIRE_DELAY', 'FIRE_COL_TIME', 'FIRE2_DELAY', 'BUDGET_PER_ROOM', 'ORB_CHANCE', 'SIDE_PLAIN', 'SIDE_REMIX', 'LANTERN_R',
  'SAW_SPEED', 'SKEL_SPEED', 'FIREBALL_SPEED', 'DRONE_GAP', 'CRUELTY'];
const UI_KEYS = ['DASH_LABEL_X', 'DASH_X', 'DASH_W'];
function oldWithNew(oldSrc, newSrc) {
  let s = oldSrc;
  const sh = /  const SHAPES = \[[\s\S]*?\]\];\n/;
  s = s.replace(sh, newSrc.match(sh)[0]);
  const nm = /  shapes: \[[^\]]*\],/;
  s = s.replace(nm, newSrc.match(nm)[0]);
  for (const k of KEYS) { const re = new RegExp('^  ' + k + ': [^\\n]+,$', 'm'); const v = newSrc.match(re); if (v) s = s.replace(re, v[0]); }
  for (const k of UI_KEYS) { const re = new RegExp('\\b' + k + ': [0-9]+,'); const v = newSrc.match(re); if (v && re.test(s)) s = s.replace(re, v[0]); }
  return s;
}
// the new build with its on-purpose look changes switched off, for pixel comparisons with older builds: SPAWN_SAFE, and from 2026-12-03 (owner 14:42-16:05)
// the route always shown, no gate marks, (owner 23:27, audit1) the ghost only where a tap acts, (23:32, audit2) trap-aware minions and the slash shove, the open-route legality (no red pieces), the arrow over Kaymuse, the room tab counts and pulse
function spawnOff(src) {
  return src.replace('SPAWN_SAFE: true,', 'SPAWN_SAFE: false,').replace('BUILD_ROUTE_ONLY_RED: false,', 'BUILD_ROUTE_ONLY_RED: true,').replace('BUILD_GATES: false,', 'BUILD_GATES: true,').replace('BUILD_GATES_ONLY_RED: true,', 'BUILD_GATES_ONLY_RED: false,')
    .replace('monAvoid: true, slashKb: true,', 'monAvoid: false, slashKb: false,').replace('ghostRule: true,', 'ghostRule: false,').replace('LEGAL_ANY: true,', 'LEGAL_ANY: false,').replace('youMark: true,', 'youMark: false,').replace('roomNudge: true,', 'roomNudge: false,')
    .replace('safeStart: true, sideTag: true, seenBanner: true, splitCards: true, plainDeath: true, keepBuild: true,', 'safeStart: false, sideTag: false, seenBanner: false, splitCards: false, plainDeath: false, keepBuild: false,');
}
module.exports = { oldWithNew, spawnOff };
