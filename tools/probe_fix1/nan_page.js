// in the real page: a shot with NaN velocity, art loaded -> which error and where
const { chromium } = require(process.env.PW);
const GAME = process.argv[2];
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.addInitScript('window.__noFrontEnd = true;');
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
  await pg.goto('file://' + GAME);
  await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5 && window.__game.art().state === 'loaded', null, { timeout: 60000 });
  const r = await pg.evaluate(async () => {
    const g = window.__game, core = g.core, S = 1 / 60;
    core.startBuild(); core.lockBuild();
    for (let i = 0; i < 8 && core.G.state !== 'room'; i++) { core.G.cardT = 1; core.input.confirm = true; core.update(S); }
    const st = core.G.state;
    for (const e of core.enemies) e.on = false;
    const p = core.player; p.inv = 99;
    const s = core.shots.find((q) => !q.on); s.on = true; s.x = s.px = p.x + 30; s.y = s.py = p.y; s.vx = NaN; s.vy = NaN; s.owner = 'yours'; s.name = 'fireball';
    await new Promise((res) => setTimeout(res, 500));
    return { st, art: g.art().state, err: g.getError().split('\n').slice(0, 4).join(' | ') };
  });
  console.log(JSON.stringify(r)); console.log('pageerrors', errs.length, errs[0] ? errs[0].slice(0, 200) : '');
  await browser.close();
})();
