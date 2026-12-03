const { chromium } = require(process.env.PW);
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
  await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
  const pg = await ctx.newPage();
  await pg.goto('file://' + process.argv[2]);
  await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5);
  for (const kind of ['pointercancel', 'pointerup']) {
    const r = await pg.evaluate(async (k) => { const c = window.__game.core; c.G.tut = -1; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0); c.G.tool = c.TOOLS.indexOf('tesla'); c.G.uiVersion++;
      const L = c.layouts[0]; let e = null; for (let r = 3; r < 10 && !e; r++) for (let x = 4; x < 22 && !e; x++) if (c.fits(L, 'tesla', x, r) && c.fits(L, 'tesla', x, r - 1)) e = [x, r];
      const g = c.ui.grid, cv = document.querySelector('canvas'), b = cv.getBoundingClientRect(), kk = b.width / 416, o = { pointerId: 91, pointerType: 'touch', clientX: b.left + (g.ox + (e[0] + 0.5) * 14) * kk, clientY: b.top + (g.oy + (e[1] + 0.5) * 14) * kk, bubbles: true, isPrimary: true };
      cv.dispatchEvent(new PointerEvent('pointerdown', o)); window.dispatchEvent(new PointerEvent(k, o));
      await new Promise((res) => setTimeout(res, 300));
      return 'finger on ' + e + ' -> ' + (L.pieces.slice(0, L.np).map((p) => p.type + '@' + p.c + ',' + p.r).join(' ') || 'no piece') + ' msg ' + c.G.buildMsg + ' err ' + window.__game.getError(); }, kind);
    console.log('P4 phone, pointerdown then ' + kind + ': ' + r);
  }
  await browser.close();
})();
