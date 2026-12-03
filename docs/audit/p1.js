// P1 probe: new player (front end on, served over http as e4d_checks does), first build screen, her line up: tap her box. Phone and desktop.
const { chromium } = require(process.env.PW), http = require('http'), fs = require('fs'), path = require('path');
const DIR = path.dirname(process.argv[2]), NAME = path.basename(process.argv[2]);
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.png') ? 'image/png' : f.endsWith('.json') ? 'application/json' : 'application/octet-stream' }); r.end(d); }); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + srv.address().port + '/' + NAME;
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  for (const phone of [true, false]) {
    for (const line of [0]) {
      const ctx = await browser.newContext(phone ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 } : { viewport: { width: 1248, height: 624 } });
      const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
      await pg.goto(url);
      await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
      await pg.waitForFunction(() => window.__game.scene && window.__game.scene().state === 'ready' && window.__game.fe().on, null, { timeout: 15000 }).catch(() => {});
      await pg.evaluate(() => window.__game.core.goNext('build'));
      await pg.waitForTimeout(400);
      // move her on to the wanted line with Enter-equivalent core confirms (no tap side effects)
      for (let i = 0; i < 10; i++) { const t = await pg.evaluate(() => window.__game.core.G.tut); if (t >= line || t < 0) break; await pg.evaluate(() => { window.__game.core.input.confirm = true; }); await pg.waitForTimeout(150); }
      if (process.env.TOOL) await pg.evaluate((t) => { const c = window.__game.core; c.G.tool = c.TOOLS.indexOf(t); c.G.uiVersion++; }, process.env.TOOL);
      await pg.waitForTimeout(300);
      const hk = await pg.evaluate(() => { const t = window.__game.tut(), c = window.__game.core; return { line: t.line, boxY: t.boxY, nl: t.b[t.line] ? 2 : 1, np: c.layouts.slice(0, 4).map((L) => L.np).join(','), tool: c.TOOLS[c.G.tool], room: c.G.buildRoom }; });
      const by = hk.boxY + Math.round((14 + 15 * hk.nl) / 2), bx = +(process.env.BX || 300);
      const b = await pg.locator('canvas').boundingBox(), X = b.x + bx * b.width / 416, Y = b.y + by * b.height / 208;
      if (phone) await pg.touchscreen.tap(X, Y); else await pg.mouse.click(X, Y);
      await pg.waitForTimeout(300);
      const af = await pg.evaluate(() => { const c = window.__game.core, L = c.layouts[c.G.buildRoom]; return { line: c.G.tut, np: c.layouts.slice(0, 4).map((l) => l.np).join(','), tool: c.TOOLS[c.G.tool], cat: c.G.cat, room: c.G.buildRoom, msg: c.G.buildMsg, pcs: L.pieces.slice(0, L.np).map((p) => p.type + '@' + p.c + ',' + p.r).join(' '), err: window.__game.getError() }; });
      console.log('P1 ' + (phone ? 'phone' : 'desktop') + ' | her line ' + (hk.line + 1) + ' up, box top y ' + hk.boxY + ' (' + hk.nl + ' lines), tap at ' + bx + ',' + by + ' | before np ' + hk.np + ' tool ' + hk.tool + ' | after line ' + (af.line + 1) + ' np ' + af.np + ' tool ' + af.tool + ' room ' + (af.room + 1) + ' msg ' + af.msg + ' ' + af.pcs + (af.err || errs.length ? ' ERR ' + af.err + errs.join(';') : ''));
      await ctx.close();
    }
  }
  await browser.close(); srv.close();
})();
