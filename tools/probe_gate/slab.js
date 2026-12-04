// probe: every uiSlab call in the first 3 s after load (title warm jobs), cross-origin isolated. usage: node slab.js <inst build> <runs>
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW);
const DIR = path.dirname(process.argv[2]), NAME = path.basename(process.argv[2]), N = +(process.argv[3] || 3);
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : 'application/octet-stream', 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp', 'Cross-Origin-Resource-Policy': 'same-origin' }); fs.createReadStream(f).pipe(r); });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  for (let n = 0; n < N; n++) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); const pg = await ctx.newPage();
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + NAME); await pg.waitForTimeout(3000);
    const sl = await pg.evaluate(() => window.__SL || []);
    console.log('run ' + (n + 1) + ': ' + sl.map((x) => x[0] + 'x' + x[1] + ' fills ' + x[2] + ' fill ' + x[3] + ' col ' + x[4] + ' tot ' + x[5]).join(' | '));
    await ctx.close();
  }
  await browser.close(); srv.close();
})();
