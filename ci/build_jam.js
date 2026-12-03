// Build-scene jam bots (owner 2026-12-03 15:34): players who never read. First launch (front end, tutorial on), phone touch
// 844x390 (desktop mouse + keys for the masher). Where do they get stuck before the climb?
//   tapper  : taps what flashes or pulses (her highlight, LOCK & ARM, unopened Room tabs); otherwise a random tile, now and then a tool or category
//   skipper : never waits for text; random tool, then quick taps on random tiles, LOCK & ARM after ~8 actions
//   masher  : desktop; spams Enter and Space with random clicks on the grid and buttons
//   rusher  : LOCK & ARM at once, again and again
// On a two-button window (both lit since ask2) a bot taps either button at random; the masher often presses Enter (the default).
// A jam = 6+ actions in a row with no progress (no piece / cruelty change, no tutorial step, no screen change); each is logged with a shot.
// usage: node ci/build_jam.js <game.html> <out dir> [seeds]
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const GAME = path.resolve(process.argv[2]), OUT = path.resolve(process.argv[3] || 'out/jam'), SEEDS = +(process.argv[4] || 3);
fs.mkdirSync(OUT, { recursive: true });
const lines = [], say = (s) => { lines.push(s); console.log(s); };
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
async function play(browser, prof, seed) {
  const R = rng(seed * 7919 + prof.length), desk = prof === 'masher';
  const ctx = await browser.newContext(desk ? { viewport: { width: 1280, height: 640 } } : { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const pg = await ctx.newPage();
  await pg.goto('file://' + GAME);
  await pg.waitForFunction(() => window.__game && window.__game.fe && window.__game.fe().mode >= 2, null, { timeout: 30000 });
  const b = await pg.locator('canvas').boundingBox();
  const css = (x, y) => ({ x: b.x + x * b.width / 416, y: b.y + y * b.height / 208 });
  const tap = async (x, y) => { const p = css(x, y); if (desk) await pg.mouse.click(p.x, p.y); else await pg.touchscreen.tap(p.x, p.y); await pg.waitForTimeout(120 + R() * 200); };
  const key = async (k) => { await pg.keyboard.press(k); await pg.waitForTimeout(100); };
  const read = () => pg.evaluate(() => {
    const g = window.__game, c = g.core, G = c.G, tu = g.tut ? g.tut() : null;
    return { fe: g.fe().mode, st: G.state, scene: G.scene, tut: G.tut, rect: tu && tu.rect, kind: G.choiceKind, choice: G.choice, next: G.cardNext,
      np: c.layouts.slice(0, G.nRooms).map(L => L.np).join(','), npl: c.layouts.slice(0, G.nRooms).map(L => L.npl).join(','), cruel: G.cruelty, msg: G.buildMsg, tool: c.TOOLS[G.tool], room: G.buildRoom, ui: c.ui, err: g.getError(), nudge: !!G.lockNudge, seen: G.roomSeen === undefined ? -1 : G.roomSeen, nRooms: G.nRooms };
  });
  const res = { prof, seed, t: 0, climb: false, actions: 0, jams: [], msgs: {}, windows: {}, lockedWith: '' };
  let still = 0, lastP = '', jamOn = false, acts = 0, t0 = Date.now(), lastMsgT = '';
  while (Date.now() - t0 < 90000) {
    const s = await read();
    if (s.err) { res.err = s.err.split('\n')[0]; break; }
    if (s.st === 'room') { res.climb = true; break; }
    const prog = [s.fe, s.st, s.scene, s.tut, s.kind, s.np, s.npl, s.cruel].join('|');
    if (prog !== lastP) { lastP = prog; still = 0; jamOn = false; } else still++;
    if (s.msg && s.msg !== lastMsgT) { res.msgs[s.msg] = (res.msgs[s.msg] || 0) + 1; }
    lastMsgT = s.msg;
    if (still >= 6 && !jamOn) {
      jamOn = true;
      const name = prof + '_' + seed + '_jam' + res.jams.length + '.png';
      await pg.screenshot({ path: path.join(OUT, name) });
      res.jams.push({ at: ((Date.now() - t0) / 1000).toFixed(0) + 's', st: s.st, tut: s.tut, kind: s.kind, tool: s.tool, room: s.room, msg: s.msg, pieces: s.np, shot: name });
    }
    acts++;
    // the menu (front end mode 3): its first button, START, as anyone would; splash and intro: a tap anywhere
    if (s.st === 'title' && s.fe === 3 && !desk) { await tap(62 + 60, 88 + 12); continue; }
    if (s.st === 'title' || s.scene >= 0) { if (desk) await key('Enter'); else await tap(208, 104); continue; }
    if (s.st === 'card' && s.next === 'choice') {
      res.windows[s.kind] = (res.windows[s.kind] || 0) + 1;
      await pg.waitForTimeout(desk ? 150 : 450);
      if (desk && R() < 0.6) { await key('Enter'); continue; }
      // ask2: both buttons are drawn lit, so a skip-reader taps either one (50/50)
      const c = s.ui.choice[R() < 0.5 ? 0 : 1]; await tap(c.x + c.w / 2, c.y + c.h / 2); continue;
    }
    if (s.st === 'card' || s.st === 'over') { if (desk) await key(R() < 0.5 ? 'Enter' : 'Space'); else await tap(208, 104); continue; }
    if (s.st === 'test') { if (prof !== 'tapper' || R() < 0.3) { if (desk) await key('Enter'); else await tap(208, 104); } else await pg.waitForTimeout(400); continue; }
    if (s.st !== 'build') { await pg.waitForTimeout(200); continue; }
    const g = s.ui.grid, tile = () => tap(g.x + R() * g.w, g.y + R() * g.h), tool = () => { const i = (R() * 6) | 0, q = s.ui.tools[i]; return tap(q.x + q.w / 2, q.y + q.h / 2); },
      cat = () => { const q = s.ui.cats[(R() * 3) | 0]; return tap(q.x + q.w / 2, q.y + q.h / 2); }, lock = () => tap(s.ui.lock.x + s.ui.lock.w / 2, s.ui.lock.y + s.ui.lock.h / 2);
    if (prof === 'rusher') { if (R() < 0.8) await lock(); else await tile(); continue; }
    if (prof === 'masher') { const r = R(); if (r < 0.35) await key(R() < 0.6 ? 'Enter' : 'Space'); else if (r < 0.8) await tile(); else if (r < 0.9) await tool(); else await lock(); continue; }
    // jam2: the tapper also taps what pulses: LOCK & ARM when it pulses, a Room tab not opened yet (85%, like her flashing highlight)
    if (prof === 'tapper' && !s.rect && s.nudge && R() < 0.85) { await lock(); continue; }
    if (prof === 'tapper' && !s.rect && s.seen >= 0 && R() < 0.3) { let j = -1; for (let i = 0; i < s.nRooms; i++) if (!(s.seen & (1 << i))) { j = i; break; } if (j >= 0) { const q = s.ui.tabs[j]; await tap(q.x + q.w / 2, q.y + q.h / 2); continue; } }
    if (prof === 'tapper') { if (s.rect && R() < 0.85) await tap(s.rect[0] + s.rect[2] / 2, s.rect[1] + s.rect[3] / 2); else { const r = R(); if (r < 0.7) await tile(); else if (r < 0.85) await tool(); else await cat(); } continue; }
    // skipper: never waits on her lines (a tap anywhere moves her on), picks a tool, pokes tiles, locks after ~8 actions
    if (acts % 9 === 8) await lock(); else if (R() < 0.2) await (R() < 0.5 ? tool() : cat()); else await tile();
  }
  const s = await read();
  res.t = ((Date.now() - t0) / 1000).toFixed(0); res.actions = acts; res.lockedWith = 'pieces ' + s.np + ' cruelty ' + s.cruel;
  await ctx.close();
  return res;
}
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const all = [];
  for (const prof of (process.argv[5] ? process.argv[5].split(',') : ['tapper', 'skipper', 'masher', 'rusher'])) for (let sd = 1; sd <= SEEDS; sd++) {
    const r = await play(browser, prof, sd); all.push(r);
    say(`${prof} #${sd}: ${r.climb ? 'reached the climb' : 'NO CLIMB'} after ${r.t}s, ${r.actions} actions; at lock ${r.lockedWith}; windows ${JSON.stringify(r.windows)}; refusals ${JSON.stringify(r.msgs)}${r.err ? ' ERROR ' + r.err : ''}`);
    for (const j of r.jams) say(`   JAM at ${j.at}: ${j.st}${j.tut >= 0 ? ' tutorial line ' + j.tut : ''}${j.kind ? ' window ' + j.kind : ''} tool ${j.tool} room ${j.room + 1} pieces ${j.pieces}${j.msg ? ' msg ' + j.msg : ''} -> ${j.shot}`);
  }
  fs.writeFileSync(path.join(OUT, 'jam.json'), JSON.stringify(all, null, 1));
  fs.writeFileSync(path.join(OUT, 'jam_log.txt'), lines.join('\n') + '\n');
  await browser.close();
})();
