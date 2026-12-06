require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// keys1 (tester 2026-12-03: "keys don't work on laptop"): every earlier key check loaded the game as its own page, which always has focus.
// On itch.io the game runs in a cross-origin iframe; the canvas pointerdown called preventDefault(), so a click never gave the iframe focus.
// These checks run the game the itch way: parent page on localhost inserts the iframe after a "Run game" click, game served from 127.0.0.1.
// Fails on game_before_keys1.html (0 of 5 keys after a click; title never left). Called from tests/browser.js; standalone: node tests/iframe_checks.js [game.html]
// The 3-engine version (Chromium, Firefox, WebKit) is ci/iframe_keys.js.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW || 'playwright');
const KEYS = ['Enter', 'ArrowRight', 'KeyD', 'KeyE', 'Space'];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.json': 'application/json', '.webp': 'image/webp' };
function serve(port, host, handler) { return new Promise(r => { const s = http.createServer(handler); s.listen(port, host, () => r(s)); }); }
module.exports = async function iframeChecks({ errors, check, GAME }) {
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const parent = '<!DOCTYPE html><html><body style="margin:0"><button id="run">Run game</button><div id="slot"></div><script>' +
    'document.getElementById("run").onclick=function(){var f=document.createElement("iframe");f.id="g";f.width=832;f.height=416;f.style.border="0";' +
    'f.setAttribute("allow","autoplay; fullscreen *; gamepad");f.src="http://127.0.0.1:8112/' + encodeURIComponent(name) + '";document.getElementById("slot").appendChild(f);};</script></body></html>';
  const s1 = await serve(8111, 'localhost', (q, r) => { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(parent); });
  const s2 = await serve(8112, '127.0.0.1', (q, r) => {
    const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  let keysB = -1, state = '', presses = 0, err = '';
  try {
    const page = await browser.newPage({ viewport: { width: 1000, height: 600 } });
    await page.goto('http://localhost:8111/');
    await page.click('#run');
    const fh = await page.waitForSelector('#g');
    const frame = await fh.contentFrame();
    await frame.waitForFunction(() => window.__game && window.__game.core, null, { timeout: 30000 });
    // focus goes back to the parent page first, as after itch's own button
    await page.focus('#run');
    await frame.evaluate(() => { window.__kc = 0; window.addEventListener('keydown', () => { window.__kc++; }, true); });
    const box = await fh.boundingBox();
    await page.mouse.click(box.x + 6, box.y + 6);
    await page.waitForTimeout(300);
    await frame.evaluate(() => { window.__kc = 0; });
    for (const k of KEYS) await page.keyboard.press(k);
    await page.waitForTimeout(300);
    keysB = await frame.evaluate(() => window.__kc);
    await frame.evaluate(() => window.__game.setTimeScale(4));
    for (let i = 0; i < 60; i++) {
      state = await frame.evaluate(() => window.__game.core.G.state);
      if (state !== 'title') break;
      await page.keyboard.press('Enter'); presses++;
      await page.waitForTimeout(250);
    }
    err = await frame.evaluate(() => window.__game.getError());
  } catch (e) { err = String(e.message || e).split('\n')[0]; }
  if (err) errors.push('iframe: ' + err);
  check('itch iframe: after one click on the game, keys reach it (' + KEYS.length + ' of ' + KEYS.length + ')', keysB === KEYS.length, 'keys reached ' + keysB + ' of ' + KEYS.length + ' ' + err);
  check('itch iframe: Enter alone takes the game from the title into play', state !== '' && state !== 'title' && !err, 'state ' + state + ' after ' + presses + ' Enter ' + err);
  await browser.close(); s1.close(); s2.close();
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), errors = [];
  module.exports({ errors, GAME, check: (n, ok, d) => console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok ? '' : ' :: ' + d)) }).then(() => { if (errors.length) console.log('errors: ' + errors.join(' | ')); });
}
