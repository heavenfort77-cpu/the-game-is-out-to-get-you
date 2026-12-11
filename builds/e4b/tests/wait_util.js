// probe1 (owner 2026-12-11 "fixing browser.js on CI"; CI run 64 part 1 stopped at e4c0_checks: 6 presses 0.5 s apart did not get through the
// betrayal on the slower runner). Press Enter until the game reaches a state; each next press only after the game has stepped FRAMES more
// frames (a game condition, rule 18: never wall-clock seconds). 30 frames = at least 0.5 s of game time at the locked 60 cap, longer when slow.
const FRAMES = 30;
async function enterUntil(pg, want, max) {
  for (let i = 0; i < max; i++) {
    if (await pg.evaluate(() => window.__game.core.G.state) === want) return true;
    await pg.keyboard.press('Enter');
    const f0 = await pg.evaluate(() => window.__game.stats.frames);
    await pg.waitForFunction(([f, w, n]) => window.__game.stats.frames - f >= n || window.__game.core.G.state === w, [f0, want, FRAMES], { timeout: 120000 });
  }
  return (await pg.evaluate(() => window.__game.core.G.state)) === want;
}
// probe1 (CI 67: 15 quick clicks overflowed the game's 8-tap queue on the slower runner, one tap is taken per game step): after an input,
// wait until the game has stepped n more frames
async function frames(pg, n) {
  const f0 = await pg.evaluate(() => window.__game.stats.frames);
  await pg.waitForFunction(([f, k]) => window.__game.stats.frames - f >= k, [f0, n], { timeout: 120000 });
}
// a choice window takes keys only after its own game-time minimum (CARD_MIN)
async function choiceReady(pg) { await pg.waitForFunction(() => window.__game.core.G.cardT >= window.__game.core.cfg.CARD_MIN + 0.05, null, { timeout: 120000 }); }
module.exports = { enterUntil, frames, choiceReady };
