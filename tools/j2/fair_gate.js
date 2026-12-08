// J2 (2026-12-08): fair A/B of the E4c2 entry gate. tools/probe_gate/gate2.js ran all of A, then all of B, and the build run second
// was worse either way (docs/p6/gate2_*). Here the builds alternate per run in ABBA order (A B, B A, A B, ...) in one browser (gate2's
// restart policy: one browser, a fresh context per run), same flow and the check's own recorder (tests/e4c2_checks.js REC).
// usage: PW=... node tools/j2/fair_gate.js <A.html> <B.html> <pairs N>   (files inside builds/e4b, served over http like itch)
// prints per run one line, then per build: runs with any entry >= 4 ms (the gate's fail), over-4 count per entry key, median worst ms
// per entry key, and Fisher's exact two-sided p for the any-entry rate A vs B.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const DIR = path.join(__dirname, '../../builds/e4b');
const A = process.argv[2], B = process.argv[3], N = +(process.argv[4] || 15);
// gate limit: an entry frame at or over this fails E4c2 (gate2.js counts the same way), ms
const LIMIT = 4;
const CAP60 = '(function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();';
const src = fs.readFileSync(DIR + '/tests/e4c2_checks.js', 'utf8'), REC = src.slice(src.indexOf('const REC = `') + 13, src.indexOf('})();`;') + 5);
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.js': 'text/javascript' };

function lnC(n, k) { let s = 0; for (let i = 1; i <= k; i++) s += Math.log(n - k + i) - Math.log(i); return s; }
// Fisher's exact test, two-sided, for a / n1 vs b / n2
function fisher(a, n1, b, n2) {
  const k = a + b, N2 = n1 + n2, p = (x) => Math.exp(lnC(n1, x) + lnC(n2, k - x) - lnC(N2, k));
  const p0 = p(a); let s = 0;
  for (let x = Math.max(0, k - n2); x <= Math.min(k, n1); x++) { const q = p(x); if (q <= p0 * (1 + 1e-9)) s += q; }
  return Math.min(1, s);
}
// Mann-Whitney U, two-sided p by the normal approximation with tie correction: are worst entry times of A and B from one distribution
function mwu(x, y) {
  const all = x.map((v) => [v, 0]).concat(y.map((v) => [v, 1])).sort((p, q) => p[0] - q[0]), n1 = x.length, n2 = y.length, N = n1 + n2;
  if (!n1 || !n2) return 1;
  let r1 = 0, tie = 0;
  for (let i = 0; i < N;) { let j = i; while (j < N && all[j][0] === all[i][0]) j++; const rk = (i + j + 1) / 2, t = j - i; tie += t * t * t - t; for (let k = i; k < j; k++) if (all[k][1] === 0) r1 += rk; i = j; }
  const u = r1 - n1 * (n1 + 1) / 2, mu = n1 * n2 / 2, sd = Math.sqrt(n1 * n2 / 12 * ((N + 1) - tie / (N * (N - 1))));
  if (sd === 0) return 1;
  const z = Math.abs(u - mu) / sd, t = 1 / (1 + 0.2316419 * z), d = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
  return Math.min(1, 2 * d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))));
}
const med = (v) => { const s = v.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };

async function oneRun(browser, port, b) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.addInitScript({ content: CAP60 }); await ctx.addInitScript({ content: REC });
  const pg = await ctx.newPage();
  // same flow as tools/probe_gate/gate2.js (the check's flow), kept identical so numbers compare with docs/p6
  await pg.goto('http://127.0.0.1:' + port + '/' + b);
  await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 30000 });
  const mode = (m) => pg.waitForFunction((mm) => window.__game.fe().mode === mm, m, { timeout: 15000 }).catch(() => {});
  await mode(2); await pg.waitForTimeout(400); await pg.keyboard.press('Enter'); await mode(3); await pg.keyboard.press('Enter'); await mode(6);
  await pg.waitForFunction(() => window.__game.fe().idx >= 39, null, { timeout: 15000 }).catch(() => {});
  await pg.keyboard.press('Enter'); await pg.waitForFunction(() => window.__game.core.G.state === 'build', null, { timeout: 8000 }); await pg.waitForTimeout(800);
  await pg.evaluate(() => { const c = window.__game.core; for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); c.goNext('climb'); });
  await pg.waitForFunction(() => window.__game.core.G.state === 'room', null, { timeout: 8000 }); await pg.waitForTimeout(1200);
  const rec = await pg.evaluate(() => window.__feR.tr.filter((r) => r[0] !== '1/0').map((r) => [r[0], r[1], r[2]]));
  await ctx.close();
  return rec;
}

(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: process.env.JSFLAGS ? ['--js-flags=' + process.env.JSFLAGS] : [] });
  const S = { [A]: { runs: 0, fail: 0, key: {}, worst: {} }, [B]: { runs: 0, fail: 0, key: {}, worst: {} } };
  const tag = { [A]: 'A', [B]: 'B' };
  for (let i = 0; i < N; i++) {
    const order = i % 2 === 0 ? [A, B] : [B, A];
    for (const b of order) {
      const rec = await oneRun(browser, srv.address().port, b), s = S[b];
      s.runs++;
      const seen = {};
      for (const [k, ms] of rec) seen[k] = Math.max(seen[k] || 0, ms);
      let over = [];
      for (const k in seen) {
        (s.worst[k] = s.worst[k] || []).push(seen[k]);
        if (seen[k] >= LIMIT) { s.key[k] = (s.key[k] || 0) + 1; over.push(k + ':' + seen[k].toFixed(2)); }
      }
      if (over.length) s.fail++;
      console.log('pair ' + (i + 1) + ' ' + tag[b] + (order[0] === b ? '1' : '2') + ' ' + b + ': ' + Object.keys(seen).sort().map((k) => k + ' ' + seen[k].toFixed(2)).join(', ') + (over.length ? ' | OVER ' + over.join(' ') : ''));
    }
  }
  for (const b of [A, B]) {
    const s = S[b], keys = Object.keys(s.worst).sort();
    console.log(tag[b] + ' ' + b + ': runs with an entry >= ' + LIMIT + ' ms ' + s.fail + ' of ' + s.runs + ' | over per entry ' + keys.map((k) => k + ' ' + (s.key[k] || 0)).join(', ') + ' | median worst ms ' + keys.map((k) => k + ' ' + med(s.worst[k]).toFixed(2)).join(', '));
  }
  for (const k of Object.keys(S[A].worst).sort()) if (S[B].worst[k]) console.log('entry ' + k + ': median worst A ' + med(S[A].worst[k]).toFixed(2) + ' B ' + med(S[B].worst[k]).toFixed(2) + ' ms, Mann-Whitney p ' + mwu(S[A].worst[k], S[B].worst[k]).toFixed(3));
  console.log('Fisher two-sided p (any-entry rate A vs B) = ' + fisher(S[A].fail, S[A].runs, S[B].fail, S[B].runs).toFixed(3));
  await browser.close(); srv.close();
})();
