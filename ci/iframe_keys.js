// keys1: do keys reach the game when it runs inside a cross-origin iframe, as on itch.io? Chromium, Firefox, WebKit.
// usage: node ci/iframe_keys.js <build dir> <out dir> <file> [file...]   (files relative to the build dir)
// The parent page (localhost:8101) inserts the iframe after a "Run game" click, like itch; the game is served from 127.0.0.1:8102.
// Per engine and file:
//   A (info only): keydowns that reach the game right after Run game, before any click (browsers may refuse autofocus)
//   B (gate): keydowns that reach the game after one real mouse click on the canvas corner (no button there): must be 5 of 5
//   C (gate): with only the keyboard (Enter), the game leaves the title screen within 60 presses at 4x game speed
// Run 1 (fbcd152) proved the cause on cdbcff9b: B 0/5 on all three engines, 5/5 with only onDown's e.preventDefault() removed.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium, firefox, webkit } = require('playwright');
const ROOT = path.resolve(process.argv[2] || 'builds/e4b'), OUT = path.resolve(process.argv[3] || 'out');
const FILES = process.argv.slice(4).length ? process.argv.slice(4) : ['index.html'];
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.json': 'application/json', '.webp': 'image/webp' };
function serve(port, host, handler) { return new Promise(r => { const s = http.createServer(handler); s.listen(port, host, () => r(s)); }); }
const PARENT = f => '<!DOCTYPE html><html><body style="margin:0;background:#333"><button id="run" style="font-size:20px">Run game</button><div id="slot"></div><script>' +
  'document.getElementById("run").onclick=function(){var f=document.createElement("iframe");f.id="g";f.width=832;f.height=416;f.style.border="0";' +
  'f.setAttribute("allow","autoplay; fullscreen *; gamepad");f.src="http://127.0.0.1:8102/' + f + '";document.getElementById("slot").appendChild(f);};</script></body></html>';
const KEYS = ['Enter', 'ArrowRight', 'KeyD', 'KeyE', 'Space'];
async function one(engine, name, file) {
  const browser = await engine.launch();
  const page = await browser.newPage({ viewport: { width: 1000, height: 600 } });
  const res = { engine: name, file, A: -1, B: -1, C: '', presses: 0, err: '' };
  try {
    await page.goto('http://localhost:8101/parent?f=' + encodeURIComponent(file));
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
    await frame.evaluate(() => window.__game.setTimeScale(4));
    for (let i = 0; i < 60; i++) {
      res.C = await frame.evaluate(() => window.__game.core.G.state);
      if (res.C !== 'title') break;
      await page.keyboard.press('Enter'); res.presses++;
      await page.waitForTimeout(250);
    }
    const e = await frame.evaluate(() => window.__game.getError());
    if (e) res.err = 'game error: ' + e.split('\n')[0];
  } catch (e) { res.err = String(e.message || e).split('\n')[0]; }
  await browser.close();
  return res;
}
(async () => {
  const s1 = await serve(8101, 'localhost', (q, r) => { const f = new URL(q.url, 'http://x').searchParams.get('f'); r.writeHead(f ? 200 : 404, { 'Content-Type': 'text/html' }); r.end(f ? PARENT(f) : ''); });
  const s2 = await serve(8102, '127.0.0.1', (q, r) => {
    const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  const rows = [];
  for (const file of FILES) {
    let pass = 0, n = 0;
    for (const [name, engine] of [['chromium', chromium], ['firefox', firefox], ['webkit', webkit]]) {
      const r = await one(engine, name, file); rows.push(r);
      const okB = r.B === KEYS.length, okC = r.C !== 'title' && r.C !== '' && !r.err;
      n += 2; pass += (okB ? 1 : 0) + (okC ? 1 : 0);
      console.log(`${okB ? 'ok  ' : 'FAIL'} ${file} ${name} B keys after click ${r.B}/${KEYS.length} (A before click ${r.A}/${KEYS.length}, info)`);
      console.log(`${okC ? 'ok  ' : 'FAIL'} ${file} ${name} C keyboard leaves title: state ${r.C} after ${r.presses} Enter ${r.err}`);
    }
    console.log(`${file}: ${pass} of ${n}`);
  }
  fs.writeFileSync(path.join(OUT, 'iframe_keys.json'), JSON.stringify(rows, null, 1));
  s1.close(); s2.close();
})();
