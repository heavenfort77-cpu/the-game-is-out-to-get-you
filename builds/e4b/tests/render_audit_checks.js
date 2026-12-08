// Render audit check (lead 2026-12-03 after the bug hunt): a full journey (tests/render_audit_journey.js, http, front end on, fresh
// storage) with tests/render_audit_inst.js wrapping the canvas APIs. Fails on any canvas version painted and then overwritten before it
// was shown, or not shown within 120 frames, except the by-design entries in ALLOW: paints during the title (the JIT warm-up and caches
// prepared ahead), the 1x1 raster scratch canvas (rasterC), the UI atlas (uiAt), the floor base, and the caption / key-cap caches
// (capCan, capsCan). Called from tests/browser.js; standalone: node tests/render_audit_checks.js [game.html]
const path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
// 3js1: the three.js backend's own canvases: glxWhite (1 x 1 white texel under every filled rect, painted once), glxPage (a page copy
// of an atlas over 1024 px, painted when the atlas is first used, then uploaded as a texture), glxText (system-font text, unused while glxFlat draws the fallback modes):
// they are drawn as textures, never blitted with drawImage
// glxFlat: the whole screen drawn on Canvas2D in the fallback modes (art or UI not on, e.g. the title while the art loads), shown as a texture
// glxRun2 (J3 batch 1, game changed on purpose: FEATURES.runWarm): a second 1 x 1 texel like glxWhite, painted once at load and only
// used as a texture so the loading-screen warm-up can switch texture per quad; never blitted
const ALLOW = ['rasterC', 'uiAt', 'floorBase', 'capCan', 'capsCan', 'glxWhite', 'glxPage', 'glxText', 'glxFlat', 'glxRun2'];

module.exports = async function renderAuditChecks({ errors, check, GAME }) {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'raud-')), 'aud.json');
  let J = null, err = '';
  try {
    // AUD_JSON (standalone only): judge an audit file already made instead of running the journey again
    if (process.env.AUD_JSON) fs.copyFileSync(process.env.AUD_JSON, out); else execFileSync(process.execPath, [path.join(__dirname, 'render_audit_journey.js'), GAME, out], { encoding: 'utf8', timeout: 600000, maxBuffer: 1 << 24 });
    J = JSON.parse(fs.readFileSync(out, 'utf8'));
  } catch (e) { err = String(e && e.message || e).slice(0, 200); }
  if (!J) { check('render audit: the journey ran', false, err); return; }
  const src = fs.readFileSync(GAME, 'utf8').split('\n');
  // the variable a canvas was created into (first stack line in the game that is not the uiCanvas helper)
  function nameOf(st) {
    for (const s of st) {
      const m = /^(\d+):(\d+)$/.exec(s); if (!m) continue;
      const line = src[+m[1] - 1] || '';
      if (/function uiCanvas/.test(line)) continue;
      // the name assigned left of the creation call on that line
      const mm = line.slice(0, +m[2] - 1).match(/([A-Za-z_$][\w$.\[\]]*)\s*=\s*[\w.]*\(?\s*$/);
      return mm ? mm[1] : line.trim().slice(0, 40);
    }
    return '?';
  }
  const bad = [];
  for (const c of J.aud.canvases) {
    const nm = nameOf(c.st);
    if (ALLOW.some((a) => nm === a || nm.endsWith(' ' + a))) continue;
    for (const w of c.waste || []) bad.push(nm + ' ' + w[0] + ' at frame ' + w[1] + ' (' + w[2] + ', ' + w[3] + ' ms)');
  }
  errors.push(...(J.errs || []));
  check('render audit: over a full journey (' + J.aud.frames + ' frames, ' + J.aud.canvases.length + ' canvases) no canvas outside the by-design list (' + ALLOW.join(', ') + ', title warm-up) is repainted before it is shown or left unshown for 120 frames (' + bad.length + ' found)',
    bad.length === 0 && J.aud.frames > 3000, bad.slice(0, 8).join(' | '));
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
  const res = [], errors = [];
  module.exports({ errors, GAME, check: (n, ok, d) => res.push({ n, ok, d }) }).then(() => {
    for (const r of res) { console.log((r.ok ? 'PASS ' : 'FAIL ') + r.n); if (!r.ok) console.log('     ' + r.d); }
    if (errors.length) console.log('PAGE ERRORS ' + errors.slice(0, 5).join(' | '));
    process.exit(res.every((r) => r.ok) ? 0 : 1);
  }, (e) => { console.log('RUNNER ERROR ' + (e && e.stack || e)); process.exit(2); });
}
