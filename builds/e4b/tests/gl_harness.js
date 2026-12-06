// 3js1 (owner 2026-12-06 "three.js"): every browser check runs a three.js build on its GL path, with its assertions unchanged.
// Required first by every test file that launches Chrome. It patches Playwright's chromium.launch once: Chrome gets
// --allow-file-access-from-files (a file: page may then upload its PNGs to WebGL, as an http page does), and every new context or page
// gets window.__GLX_FILE_OK (GL stays on for file: pages) and window.__GLX_PRESERVE (drawing buffer kept; the main canvas's
// getContext('2d') returns a reader of the GL frame). A Canvas2D build ignores both flags, so the harness is harmless there.
const INIT = 'window.__GLX_FILE_OK = true; window.__GLX_PRESERVE = true;';
const mods = [];
for (const p of [process.env.PW, '/opt/npm-tools/node_modules/playwright', 'playwright']) {
  if (!p) continue;
  try { const m = require(p); if (mods.indexOf(m) < 0) mods.push(m); } catch (e) { /* not installed at this path */ }
}
for (const m of mods) {
  const ch = m.chromium;
  if (!ch || ch.__glxHarness) continue;
  ch.__glxHarness = true;
  const launch = ch.launch.bind(ch);
  ch.launch = async function (o) {
    const opts = Object.assign({}, o || {});
    opts.args = (opts.args || []).concat(['--allow-file-access-from-files']);
    const b = await launch(opts);
    const nc = b.newContext.bind(b);
    b.newContext = async function (co) { const c = await nc(co); await c.addInitScript({ content: INIT }); return c; };
    return b;
  };
}
module.exports = { INIT };
