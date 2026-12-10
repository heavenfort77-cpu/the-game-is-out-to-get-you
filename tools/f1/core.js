// the game's core (no page): make(html, seed) -> a game instance, as tests/t1c_checks.js builds it
const cache = new Map();
exports.make = function (html, seed) {
  let B = cache.get(html);
  if (!B) { B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')(); cache.set(html, B); }
  const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = 1 / 60;
  const c = B.createGame(cfg, B.TEXT, seed); c.G.tutOn = false; return c;
};
