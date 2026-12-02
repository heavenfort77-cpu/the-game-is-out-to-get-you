// E4a figure scene for tests/browser.js and tools/shots.js: runs inside the page (page.evaluate).
// one guard of every model in a grid, plus the variants; the clock is stopped so nothing moves 
function spawnAllFigures() {
  const g = window.__game, c = g.core;
  g.setTimeScale(0);
  const list = ['skeleton', 'wraith', 'summoner', 'drone', 'imp', 'charm', 'wall', 'grabber', 'herder', 'crusader', 'crusader', 'wraith', 'skeleton', 'imp'];
  for (let i = 0; i < list.length; i++) {
    const e = c.spawnEnemy(list[i], 48 + (i % 7) * 48, 56 + ((i / 7) | 0) * 112, 'hero', 3);
    if (!e) continue;
    if (i === 10) e.broken = true;
    if (i === 11) e.st = 1;
    if (i === 12) e.st = 1;
    if (i === 13) e.flash = 1;
  }
  // Kaymuse below the room banner, held by a Grabber (the cage)
  c.player.x = 376; c.player.y = 168;
  const gr = c.spawnEnemy('grabber', c.player.x, c.player.y, 'hero', 3);
  if (gr) gr.st = 3;
  for (const o of c.enemies.concat([c.player])) { o.px = o.x; o.py = o.y; }
}
module.exports = { spawnAllFigures };
