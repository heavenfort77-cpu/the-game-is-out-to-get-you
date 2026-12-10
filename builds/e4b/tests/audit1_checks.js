require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// audit1 (owner 2026-12-03 23:27, audit questions 1-16 "fix them"): the build screen through REAL pointer events on the shipped build
// (the core checks in run.js cannot see the ghost drawing, the touch lift or the pointer handlers, where these bugs lived).
//   1 desktop: hovering an aimed tool over your own aimed piece of another type never turns it; one click turns it once
//   2 phone: one tap with Laser / Saw / Turret on your own turret / laser / saw turns it exactly one step
//   3 phone: a cancelled touch places nothing (a lifted finger still places)
//   4 phone: a tap on your own Skeleton under a wall acts on the Skeleton (no "That's a wall"); with floor above it the piece goes above
//   5 phone: the lift is one tile: a finger in the top 2 px of a tile places one row up, not two
//   6 phone: in a full room no ghost over empty floor (the tap moves on); a blocking pillar's ghost is red
//   7 desktop: press LOCK & ARM, release on the grid: nothing; press the grid, release on LOCK & ARM: nothing; right click: nothing, no menu
//   8 desktop: Esc and P end Test on Hero; its banner says so while it runs
//   9 phone and desktop (front end on, http): a tap on her text box puts her bark away (T1) and does nothing under it
// Fails on game_before_audit1.html. Called from tests/browser.js; standalone: node tests/audit1_checks.js [game.html]
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(process.env.PW || 'playwright');
const PHONE = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }, DESK = { viewport: { width: 1248, height: 624 } };
module.exports = async function audit1Checks({ errors, check, GAME }) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(dir)) { r.writeHead(403); r.end(); return; }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.png') ? 'image/png' : f.endsWith('.json') ? 'application/json' : f.endsWith('.mp3') ? 'audio/mpeg' : 'application/octet-stream' }); r.end(d); }); });
  await new Promise((res) => srv.listen(0, '127.0.0.1', res));
  const url = 'http://127.0.0.1:' + srv.address().port + '/' + name;
  async function open(opts, front) {
    const ctx = await browser.newContext(opts);
    if (!front) await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
    await ctx.addInitScript({ content: SHIM });
    const pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push('audit1: ' + String(e)));
    await pg.goto(front ? url : 'file://' + GAME);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
    if (front) await pg.waitForFunction(() => window.__game.scene && window.__game.scene().state === 'ready' && window.__game.fe().on, null, { timeout: 15000 }).catch(() => {});
    const b = await pg.locator('canvas').boundingBox();
    const css = (x, y) => [b.x + x * b.width / 416, b.y + y * b.height / 208];
    return { pg, ctx, errs, css };
  }
  // builds before audit1 lack core.buildable / occupiedBy: page-side stand-ins, so the old build FAILS on what it does instead of throwing
  const SHIM = 'window.addEventListener("load", function () { var t = setInterval(function () { var c = window.__game && window.__game.core; if (!c) return; clearInterval(t);' +
    ' if (!c.buildable) c.buildable = function (L, x, r) { return c.inBuild(x, r) && !c.shapeMask[L.shape][r * 26 + x]; };' +
    ' if (!c.occupiedBy) c.occupiedBy = function (L, x, r) { for (var i = 0; i < L.np; i++) { var p = L.pieces[i], k = p.type === "spike" || p.type === "tar" || p.type === "glyph" ? 1 : 0; if (Math.abs(x - p.c) <= k && Math.abs(r - p.r) <= k) return i; } for (var j = 0; j < L.npl; j++) if (L.pillars[j].c === x && L.pillars[j].r === r) return -2; return -1; }; }, 0); });';
  const ev = (pg, f, a) => pg.evaluate(f, a);
  // a fresh shipped build screen, shape 0 in every room, her lines off; optional piece placed first; tool picked
  const fresh = (pg, place, tool) => ev(pg, ([pl, tl]) => { const c = window.__game.core; c.G.tutOn = false; c.G.tut = -1; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0);
    let at = null; if (pl) for (let r = 3; r < 9 && !at; r++) for (let x = 6; x < 20 && !at; x++) if (c.placeAt(0, pl, x, r) === '') at = [x, r];
    c.G.tool = c.TOOLS.indexOf(tl); if (c.G.tool < 12) c.G.cat = c.G.tool >> 2; c.G.buildMsg = ''; c.G.uiVersion++; return at; }, [place, tool]);
  const tile = (pg, c, r, dy) => ev(pg, ([c, r, dy]) => { const g = window.__game.core.ui.grid, BT = window.__game.core.cfg.BUILD_TILE; return [g.ox + (c + 0.5) * BT, g.oy + (r + 0.5) * BT + (dy || 0)]; }, [c, r, dy]);
  const dir0 = (pg) => ev(pg, () => window.__game.core.layouts[0].pieces[0].dir);
  const pcs = (pg) => ev(pg, () => { const L = window.__game.core.layouts[0]; return L.pieces.slice(0, L.np).map((p) => p.type + '@' + p.c + ',' + p.r).join(' '); });
  const res = {};
  try {
    // ---- desktop ----
    {
      const D = await open(DESK), pg = D.pg, out = [];
      for (const [piece, tool] of [['turret', 'laser'], ['laser', 'saw'], ['saw', 'turret']]) {
        const at = await fresh(pg, piece, tool), d0 = await dir0(pg), on = D.css(...await tile(pg, at[0], at[1])), off = D.css(...await tile(pg, at[0], at[1] + 3));
        for (let k = 0; k < 3; k++) { await pg.mouse.move(on[0], on[1], { steps: 2 }); await pg.waitForTimeout(120); await pg.mouse.move(off[0], off[1], { steps: 2 }); await pg.waitForTimeout(120); }
        const dh = await dir0(pg);
        await pg.mouse.move(on[0], on[1]); await pg.mouse.click(on[0], on[1]); await pg.waitForTimeout(200);
        const dc = await dir0(pg);
        out.push(tool + ' over ' + piece + ': hover ' + ((dh - d0 + 4) % 4) + ', click ' + ((dc - dh + 4) % 4));
      }
      res.hover = out.join('; ');
      // 7: press here, release there; right click
      const ui = await ev(pg, () => window.__game.core.ui);
      await fresh(pg, null, 'skeleton');
      const e = await ev(pg, () => { const c = window.__game.core, L = c.layouts[0]; for (let r = 3; r < 9; r++) for (let x = 6; x < 20; x++) if (c.fits(L, 'skeleton', x, r)) return [x, r]; });
      const fl = D.css(...await tile(pg, e[0], e[1])), lk = D.css(ui.lock.x + 40, ui.lock.y + 12);
      await pg.mouse.move(lk[0], lk[1]); await pg.mouse.down(); await pg.mouse.move(fl[0], fl[1], { steps: 4 }); await pg.mouse.up(); await pg.waitForTimeout(150);
      const r1 = await ev(pg, () => window.__game.core.G.state + ' ' + window.__game.core.layouts[0].np);
      await pg.mouse.move(fl[0], fl[1]); await pg.mouse.down(); await pg.mouse.move(lk[0], lk[1], { steps: 4 }); await pg.mouse.up(); await pg.waitForTimeout(150);
      const r2 = await ev(pg, () => window.__game.core.G.state + ' ' + window.__game.core.layouts[0].np);
      await pg.mouse.click(fl[0], fl[1], { button: 'right' }); await pg.waitForTimeout(150);
      const r3 = await ev(pg, () => window.__game.core.layouts[0].np);
      const menu = await ev(pg, () => document.querySelector('canvas').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })) ? 'shown' : 'suppressed');
      await pg.mouse.click(fl[0], fl[1]); await pg.waitForTimeout(150);
      const r4 = await ev(pg, () => window.__game.core.layouts[0].np);
      res.press = 'LOCK->grid ' + r1 + ', grid->LOCK ' + r2 + ', right click np ' + r3 + ' menu ' + menu + ', left click np ' + r4;
      res.pressOk = r1 === 'build 0' && r2 === 'build 0' && r3 === 0 && menu === 'suppressed' && r4 === 1;
      // 8: Test on Hero: Esc and P end it; the banner names how while it runs
      const tk = [];
      for (const k of ['Escape', 'KeyP']) {
        await fresh(pg, 'spike', 'spike'); await ev(pg, () => window.__game.core.startTest()); await pg.waitForTimeout(400);
        const ban = await ev(pg, () => { const c = window.__game.core; return c.G.state + ':' + c.G.banner + ':' + (c.text[c.G.banner] || ''); });
        await pg.keyboard.press(k); await pg.waitForTimeout(150);
        tk.push(k + ' ' + ban + ' -> ' + await ev(pg, () => window.__game.core.G.state));
      }
      res.test = tk.join('; ');
      // T1 clickWords (owner 2026-12-09, game changed on purpose): after a mouse is used the banner reads Click
      res.testOk = tk.every((s) => /test:testStop:Click or Esc/.test(s) && / -> card$/.test(s));
      errors.push(...D.errs); await D.ctx.close();
    }
    // ---- phone ----
    {
      const P = await open(PHONE), pg = P.pg;
      const tap = async (x, y) => { const q = P.css(x, y); await pg.touchscreen.tap(q[0], q[1]); await pg.waitForTimeout(250); };
      const out = [];
      for (const [piece, tool] of [['turret', 'laser'], ['laser', 'saw'], ['saw', 'turret'], ['turret', 'skeleton']]) {
        const at = await fresh(pg, piece, tool); await pg.waitForTimeout(150);
        const d0 = await dir0(pg); await tap(...await tile(pg, at[0], at[1]));
        out.push(tool + ' on ' + piece + ' ' + ((await dir0(pg) - d0 + 4) % 4));
      }
      res.phoneTurn = out.join('; ');
      // 3: a cancelled touch places nothing; the same quick touch let go places on the tile it touched (f1 tapFit, owner 2026-12-10: the
      // one-tile lift starts only once the press is held or moved)
      const cancel = [];
      for (const kind of ['pointercancel', 'pointerup']) {
        await fresh(pg, null, 'tesla');
        const e = await ev(pg, () => { const c = window.__game.core, L = c.layouts[0]; for (let r = 3; r < 10; r++) for (let x = 4; x < 22; x++) if (c.fits(L, 'tesla', x, r) && c.fits(L, 'tesla', x, r - 1)) return [x, r]; });
        const xy = await tile(pg, e[0], e[1]);
        await ev(pg, ([x, y, k]) => { const cv = document.querySelector('canvas'), b = cv.getBoundingClientRect(), s = b.width / 416, o = { pointerId: 91, pointerType: 'touch', clientX: b.left + x * s, clientY: b.top + y * s, bubbles: true, isPrimary: true };
          cv.dispatchEvent(new PointerEvent('pointerdown', o)); window.dispatchEvent(new PointerEvent(k, o)); }, [xy[0], xy[1], kind]);
        await pg.waitForTimeout(200);
        cancel.push(kind + ' ' + (await pcs(pg) || 'none') + ' (finger ' + e + ')');
      }
      res.cancel = cancel.join('; ');
      res.cancelOk = /^pointercancel none/.test(cancel[0]) && /^pointerup tesla@\d+,\d+/.test(cancel[1]) && cancel[1].indexOf('tesla@' + cancel[1].match(/finger (\d+),(\d+)/)[1] + ',' + cancel[1].match(/finger (\d+),(\d+)/)[2]) >= 0;
      // 4: own Skeleton: a quick tap acts on the Skeleton it touched, wall or floor above (f1 tapFit)
      const own = [];
      for (const above of ['wall', 'floor']) {
        await fresh(pg, null, 'skeleton');
        const sk = await ev(pg, (ab) => { const c = window.__game.core, L = c.layouts[0];
          for (let r = 2; r < 10; r++) for (let x = 4; x < 22; x++) if (c.fits(L, 'skeleton', x, r) && (ab === 'wall' ? !c.buildable(L, x, r - 1) : c.fits(L, 'skeleton', x, r - 1)) && c.placeAt(0, 'skeleton', x, r) === '') { c.G.uiVersion++; return [x, r]; } return null; }, above);
        if (!sk) { own.push(above + ': no spot'); continue; }
        await pg.waitForTimeout(150); await tap(...await tile(pg, sk[0], sk[1]));
        own.push(above + ' above ' + sk + ': ' + await ev(pg, () => window.__game.core.G.buildMsg || 'no msg') + ' | ' + await pcs(pg));
      }
      res.own = own.join('; ');
      res.ownOk = /^wall above .*: msgOccupied \| skeleton@\S+$/.test(own[0]) && /^floor above .*: msgOccupied \| skeleton@\S+$/.test(own[1]);
      // 5: a press held on the top 2 px of a tile lifts exactly one row (f1: the lift needs a hold)
      await fresh(pg, null, 'tesla');
      const lt = await ev(pg, () => { const c = window.__game.core, L = c.layouts[0]; for (let r = 4; r < 10; r++) for (let x = 4; x < 22; x++) if (c.fits(L, 'tesla', x, r) && c.fits(L, 'tesla', x, r - 1) && c.fits(L, 'tesla', x, r - 2)) return [x, r]; });
      { const q = await tile(pg, lt[0], lt[1], -6), send = (k) => ev(pg, ([x, y, kk]) => { const cv = document.querySelector('canvas'), b = cv.getBoundingClientRect(), s = b.width / 416, o = { pointerId: 93, pointerType: 'touch', clientX: b.left + x * s, clientY: b.top + y * s, bubbles: true, isPrimary: true }; (kk === 'pointerdown' ? cv : window).dispatchEvent(new PointerEvent(kk, o)); }, [q[0], q[1], k]);
        await send('pointerdown'); await pg.waitForTimeout(500); await send('pointerup'); await pg.waitForTimeout(200); }
      res.lift = 'finger at the top of ' + lt + ' -> ' + await pcs(pg);
      res.liftOk = res.lift.endsWith('tesla@' + lt[0] + ',' + (lt[1] - 1));
      // 6: full room: no ghost over empty floor; a blocking pillar: red ghost
      await fresh(pg, null, 'tar');
      const gh = await ev(pg, () => { const c = window.__game.core, G = c.G, L = c.layouts[0], b0 = G.budget; G.budget = 999;
        for (let r = 2; r < 10; r++) for (let x = 4; x < 22; x++) if (L.np < 8 && c.fits(L, 'skeleton', x, r)) c.placeAt(0, 'skeleton', x, r); G.budget = b0; G.uiVersion++;
        for (let r = 3; r < 10; r++) for (let x = 4; x < 22; x++) if (c.fits(L, 'tar', x, r - 1) && c.buildable(L, x, r) && c.occupiedBy(L, x, r) === -1) return [x, r]; });
      const down = async (xy) => { await ev(pg, ([x, y]) => { const cv = document.querySelector('canvas'), b = cv.getBoundingClientRect(), s = b.width / 416; cv.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 92, pointerType: 'touch', clientX: b.left + x * s, clientY: b.top + y * s, bubbles: true, isPrimary: true })); }, xy); await pg.waitForTimeout(500);
        return ev(pg, () => { const G = window.__game.core.G; return (G.ghostOn ? (G.ghostOk ? 'green' : 'red') : 'none') + '@' + G.hc + ',' + G.hr; }); };
      const g1 = gh ? await down(await tile(pg, gh[0], gh[1])) : 'no spot';
      await ev(pg, () => window.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 92, pointerType: 'touch', bubbles: true })));
      await fresh(pg, null, 'pillar');
      const bl = await ev(pg, () => { const c = window.__game.core, L = c.layouts[0]; for (let r = 2; r < 11; r++) for (let x = 3; x < 23; x++) if (c.buildable(L, x, r - 1) && c.occupiedBy(L, x, r - 1) === -1) { const n = L.npl, m = c.placeAt(0, 'pillar', x, r - 1); if (m === 'msgBlocks') return [x, r]; if (L.npl > n) c.placeAt(0, 'erase', x, r - 1); } return null; });
      const g2 = bl ? await down(await tile(pg, bl[0], bl[1])) : 'no spot';
      await ev(pg, () => window.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 92, pointerType: 'touch', bubbles: true })));
      res.ghost = 'full room floor ' + g1 + ', blocking pillar ' + g2;
      res.ghostOk = /^none@/.test(g1) && /^red@/.test(g2);
      errors.push(...P.errs); await P.ctx.close();
    }
    // ---- 9: her text box, front end on (her lines are prepared by it), phone and desktop ----
    const box = [];
    for (const [label, opts] of [['phone', PHONE], ['desktop', DESK]]) {
      const F = await open(opts, true), pg = F.pg;
      await ev(pg, () => window.__game.core.goNext('build')); await pg.waitForTimeout(500);
      await ev(pg, () => { const c = window.__game.core; c.G.tool = c.TOOLS.indexOf('skeleton'); c.G.uiVersion++; });
      await pg.waitForTimeout(300);
      const t0 = await ev(pg, () => { const t = window.__game.tut(); return { line: t.line, y: t.boxY, nl: t.b[t.line] ? 2 : 1 }; });
      // the box's middle row, at the column of an open floor tile under it (a tap there used to place a Skeleton)
      // f1 barkLow (owner 2026-12-10): her box is the pattern strip's rectangle now, over no floor and no button
      const x = 200;
      const q = F.css(x, t0.y + 7);
      if (label === 'phone') await pg.touchscreen.tap(q[0], q[1]); else await pg.mouse.click(q[0], q[1]);
      await pg.waitForTimeout(300);
      const t1 = await ev(pg, () => { const c = window.__game.core; return { line: c.G.tut, np: c.layouts.slice(0, 4).map((L) => L.np).join(','), msg: c.G.buildMsg, room: c.G.buildRoom }; });
      box.push(label + ': line ' + (t0.line + 1) + ' -> ' + (t1.line + 1) + ', pieces ' + t1.np + ', msg "' + t1.msg + '"');
      errors.push(...F.errs); await F.ctx.close();
    }
    res.box = box.join('; ');
    // T1 barks (owner 2026-12-09, game changed on purpose): a tap on her box puts the bark away (no next line), still nothing under it
    res.boxOk = box.every((s) => / line 1 -> 0, pieces 0,0,0,0, msg ""$/.test(s));
  } catch (e) { res.err = String(e.message || e).split('\n')[0]; }
  await browser.close(); srv.close();
  const hoverOk = !!res.hover && res.hover.split('; ').every((s) => / hover 0, click 1$/.test(s));
  const turnOk = !!res.phoneTurn && res.phoneTurn.split('; ').every((s) => / 1$/.test(s));
  check('audit1 desktop: hovering Laser / Saw / Turret over your own aimed piece of another type never turns it; one click turns it once (' + (res.hover || res.err) + ')', hoverOk && !res.err, JSON.stringify(res));
  check('audit1 phone: one tap with another aimed tool or Skeleton turns your turret / laser / saw exactly one step (' + (res.phoneTurn || res.err) + ')', turnOk && !res.err, JSON.stringify(res));
  check('audit1 phone: a cancelled touch places nothing, a quick touch places on the touched tile (' + (res.cancel || res.err) + ')', !!res.cancelOk, JSON.stringify(res));
  check('audit1 phone: a tap on your own Skeleton under a wall says what is there (not "That\'s a wall"); with floor above too (' + (res.own || res.err) + ')', !!res.ownOk, JSON.stringify(res));
  check('audit1 phone: a held press lifts one tile, even from the top 2 px of a tile (' + (res.lift || res.err) + ')', !!res.liftOk, JSON.stringify(res));
  check('audit1 phone: no ghost over empty floor in a full room (the tap moves on); red only for a pillar that blocks the route (' + (res.ghost || res.err) + ')', !!res.ghostOk, JSON.stringify(res));
  check('audit1 desktop: press and release must be on the same thing; right click builds nothing and opens no menu (' + (res.press || res.err) + ')', !!res.pressOk, JSON.stringify(res));
  check('audit1 desktop: Esc and P end Test on Hero; its banner says how while it runs (' + (res.test || res.err) + ')', !!res.testOk, JSON.stringify(res));
  check('audit1 phone + desktop: a tap on her text box puts her bark away and does nothing under it (' + (res.box || res.err) + ')', !!res.boxOk, JSON.stringify(res));
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), errors = [];
  module.exports({ errors, GAME, check: (n, ok, d) => console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok ? '' : ' :: ' + d)) }).then(() => { if (errors.length) console.log('errors: ' + errors.join(' | ')); });
}
