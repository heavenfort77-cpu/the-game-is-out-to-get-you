// control: a page with no game; each frame busy-waits W ms (no allocation, no new code) then one fill; 20 s; frames over 3 and 4 ms
const { chromium } = require(process.env.PW);
(async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  for (const W of [0.2, 1.5]) for (let r = 0; r < 3; r++) { const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }); const pg = await ctx.newPage();
    await pg.goto('file:///tmp/ctl/ctl.html#' + W); await pg.waitForTimeout(20000);
    const x = await pg.evaluate(() => { const a = Array.from(window.B.slice(30, window.n)); return [a.length, a.filter((v) => v > 3).length, a.filter((v) => v > 4).length, Math.max(...a), a.filter((v) => v > 4).map((v) => v.toFixed(1)).join(' ')]; });
    console.log('busy ' + W + ' ms run ' + (r + 1) + ': ' + x[0] + ' frames, over 3 ms ' + x[1] + ', over 4 ms ' + x[2] + ' (' + (100 * x[2] / x[0]).toFixed(2) + '%), worst ' + x[3].toFixed(2) + ' [' + x[4] + ']');
    await ctx.close(); }
  await b.close(); })();
