// Do keys reach the game when it runs inside a cross-origin iframe, as on itch.io?
// usage: node ci/iframe_keys.js builds/e4b out
// Parent page on localhost:8101 inserts the iframe after a "Run game" click (like itch); the game is served from 127.0.0.1:8102.
// Per engine and build variant it counts keydown events that reach the game window:
//   A: right after Run game, no click in the game
//   B: after one real mouse click on the game canvas (top-left corner, no button there)
// Variants differ in one thing each: base = shipped build; noprevent = onDown without e.preventDefault(); focusfix = base plus focus calls.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium, firefox, webkit } = require('playwright');
const ROOT = path.resolve(process.argv[2] || 'builds/e4b'), OUT = path.resolve(process.argv[3] || 'out');
fs.mkdirSync(OUT, { recursive: true });
const SRC = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const DOWN = 'function onDown(e) {\n    e.preventDefault();';
const LIST = "canvas.addEventListener('pointerdown', onDown);";
if (!SRC.includes(DOWN) || !SRC.includes(LIST)) { console.log('FAIL: patch anchors not found'); process.exit(1); }
const VARIANTS = {
  base: SRC,
  noprevent: SRC.replace(DOWN, 'function onDown(e) {'),
  focusfix: SRC.replace(DOWN, DOWN + '\n    if (document.activeElement !== canvas) canvas.focus({ preventScroll: true });\n    window.focus();')
    .replace(LIST, LIST + "\n  canvas.tabIndex = 0; canvas.style.outline = 'none'; window.focus();")
};
for (const v in VARIANTS) fs.writeFileSync(path.join(ROOT, '__v_' + v + '.html'), VARIANTS[v]);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.json': 'application/json', '.webp': 'image/webp' };
function serve(port, host, handler) { return new Promise(r => { const s = http.createServer(handler); s.listen(port, host, () => r(s)); }); }
const PARENT = v => '<!DOCTYPE html><html><body style="margin:0;background:#333"><button id="run" style="font-size:20px">Run game</button><div id="slot"></div><script>' +
  'document.getElementById("run").onclick=function(){var f=document.createElement("iframe");f.id="g";f.width=832;f.height=416;f.style.border="0";' +
  'f.setAttribute("allow","autoplay; fullscreen *; gamepad");f.src="http://127.0.0.1:8102/__v_' + v + '.html";document.getElementById("slot").appendChild(f);};</script></body></html>';
const KEYS = ['Enter', 'ArrowRight', 'KeyD', 'KeyE', 'Space'];
async function one(engine, name, v) {
  const browser = await engine.launch();
  const page = await browser.newPage({ viewport: { width: 1000, height: 600 } });
  const res = { engine: name, variant: v, A: -1, B: -1, stateAfterB: '', err: '' };
  try {
    await page.goto('http://localhost:8101/parent_' + v + '.html');
    await page.click('#run');
    const fh = await page.waitForSelector('#g');
    const frame = await fh.contentFrame();
    await frame.waitForFunction(() => window.__game && window.__game.core, null, { timeout: 30000 });
    await frame.evaluate(() => { window.__kc = 0; window.addEventListener('keydown', () => { window.__kc++; }, true); });
    for (const k of KEYS) await page.keyboard.press(k);
    await page.waitForTimeout(300);
    res.A = await frame.evaluate(() => window.__kc);
    const box = await fh.boundingBox();
    await page.mouse.click(box.x + 6, box.y + 6);
    await page.waitForTimeout(300);
    await frame.evaluate(() => { window.__kc = 0; });
    for (const k of KEYS) await page.keyboard.press(k);
    await page.waitForTimeout(300);
    res.B = await frame.evaluate(() => window.__kc);
    res.stateAfterB = await frame.evaluate(() => window.__game.core.G.state + ' err=' + (window.__game.getError() ? 'yes' : 'no'));
  } catch (e) { res.err = String(e.message || e).split('\n')[0]; }
  await browser.close();
  return res;
}
(async () => {
  const s1 = await serve(8101, 'localhost', (q, r) => { const v = (q.url.match(/parent_(\w+)\.html/) || [])[1]; r.writeHead(v ? 200 : 404, { 'Content-Type': 'text/html' }); r.end(v ? PARENT(v) : ''); });
  const s2 = await serve(8102, '127.0.0.1', (q, r) => {
    const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  const rows = [];
  for (const [name, engine] of [['chromium', chromium], ['firefox', firefox], ['webkit', webkit]])
    for (const v of Object.keys(VARIANTS)) {
      const r = await one(engine, name, v); rows.push(r);
      console.log(`${name.padEnd(8)} ${v.padEnd(9)} A(no click)=${r.A}/${KEYS.length} B(after click)=${r.B}/${KEYS.length} ${r.stateAfterB} ${r.err}`);
    }
  fs.writeFileSync(path.join(OUT, 'iframe_keys.json'), JSON.stringify(rows, null, 1));
  for (const v in VARIANTS) fs.unlinkSync(path.join(ROOT, '__v_' + v + '.html'));
  s1.close(); s2.close();
})();
