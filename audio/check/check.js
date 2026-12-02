// Headless render check for sfx.js + audition.html. Usage: node check.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path'), cp = require('child_process');
const URL = 'file://' + path.resolve(__dirname, '..', 'audition.html');
const FRAME = 'file://' + path.resolve(__dirname, 'frame.html');
const WAV = path.join(__dirname, 'wav');

function measureInPage() {
  function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < n; i += len) { let cr = 1, ci = 0;
        for (let k = 0; k < len / 2; k++) { const a = i + k, b = a + len / 2;
          const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
          const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; } } }
  }
  const out = [];
  for (let i = 0; i < SFX.list.length; i++) {
    const b = SFX.buffer(i), x = b.getChannelData(0), sr = b.sampleRate;
    let pk = 0, nan = 0, h = 2166136261;
    for (let j = 0; j < x.length; j++) { const v = x[j]; if (!Number.isFinite(v)) nan++; else if (Math.abs(v) > pk) pk = Math.abs(v); h = Math.imul(h ^ ((v * 1e6) | 0), 16777619); }
    let n = 1; while (n < x.length) n <<= 1;
    const re = new Float64Array(n), im = new Float64Array(n); re.set(x); fft(re, im);
    let tot = 0, band = 0;
    for (let k = 1; k < n / 2; k++) { const e = re[k] * re[k] + im[k] * im[k], f = k * sr / n; tot += e; if (f >= 1000 && f <= 4000) band += e; }
    const inf = SFX.info[i];
    out.push({ name: inf.name, group: inf.group, critical: inf.critical, lead: inf.lead, dur: x.length / sr, sr, peakDb: 20 * Math.log10(pk), nan, band: band / tot, last: Math.abs(x[x.length - 1]), hash: (h >>> 0).toString(16), mainMs: inf.mainMs, nanFixed: inf.nanFixed });
  }
  return { rows: out, renderMs: SFX.renderMs, maxSliceMs: SFX.maxSliceMs, bedLufs: window.__bed.lufs, noteLog: SFX.noteLog, playSrc: SFX.play.toString() };
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const logs = [], errs = [];
  async function run() {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('console', m => logs.push(m.text()));
    page.on('pageerror', e => errs.push(String(e)));
    await page.goto(URL);
    await page.click('button[data-sfx="slash"]');
    await page.waitForFunction(() => window.SFX && SFX.ready && window.__bed, null, { timeout: 60000 });
    const status = await page.textContent('#status');
    await page.click('button.pair');
    await page.click('#bed');
    await page.click('#all');
    await page.waitForTimeout(300);
    const m = await page.evaluate(measureInPage);
    m.status = status;
    m.statusAfter = await page.textContent('#status');
    m.bedBtn = await page.textContent('#bed');
    m.minBtnH = await page.evaluate(() => Math.min(...[...document.querySelectorAll('button')].map(b => b.getBoundingClientRect().height)));
    // WAV dump (bed + every buffer) for an ffmpeg cross-check
    m.wavs = await page.evaluate(() => {
      function wav(x, sr) { const n = x.length, b = new DataView(new ArrayBuffer(44 + n * 4)); const s = (o, t) => { for (let i = 0; i < t.length; i++) b.setUint8(o + i, t.charCodeAt(i)); };
        s(0, 'RIFF'); b.setUint32(4, 36 + n * 4, true); s(8, 'WAVE'); s(12, 'fmt '); b.setUint32(16, 16, true); b.setUint16(20, 3, true); b.setUint16(22, 1, true); b.setUint32(24, sr, true); b.setUint32(28, sr * 4, true); b.setUint16(32, 4, true); b.setUint16(34, 32, true); s(36, 'data'); b.setUint32(40, n * 4, true);
        for (let i = 0; i < n; i++) b.setFloat32(44 + i * 4, x[i], true);
        let str = ''; const u = new Uint8Array(b.buffer); for (let i = 0; i < u.length; i += 32768) str += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(str); }
      const o = { bed: wav(window.__bed.buffer.getChannelData(0), window.__bed.buffer.sampleRate) };
      SFX.list.forEach((nm, i) => { o[nm] = wav(SFX.buffer(i).getChannelData(0), SFX.buffer(i).sampleRate); });
      return o; });
    await page.close();
    return m;
  }
  const a = await run();
  const b = await run();
  // sandboxed iframe (allow-scripts only, opaque origin)
  const fp = await browser.newPage({ viewport: { width: 420, height: 900 } });
  fp.on('pageerror', e => errs.push('frame: ' + e));
  await fp.goto(FRAME);
  const fr = fp.frameLocator('#f');
  await fr.locator('button[data-sfx="hurt"]').click();
  let frameStatus = '';
  for (let k = 0; k < 120 && !/^(Ready|hurt:)/.test(frameStatus); k++) { await fp.waitForTimeout(250); frameStatus = await fr.locator('#status').textContent(); }
  await browser.close();

  fs.mkdirSync(WAV, { recursive: true });
  for (const [k, v] of Object.entries(a.wavs)) fs.writeFileSync(path.join(WAV, k + '.wav'), Buffer.from(v, 'base64'));
  const eb = cp.execSync(`ffmpeg -hide_banner -nostats -i ${WAV}/bed.wav -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +I:|Peak:" | tail -2`).toString().trim().replace(/\s+/g, ' ');
  const ffpk = {};
  for (const r of a.rows) { const o = cp.execSync(`ffmpeg -hide_banner -nostats -i ${WAV}/${r.name}.wav -af volumedetect -f null - 2>&1 | grep max_volume`).toString(); ffpk[r.name] = parseFloat(o.split('max_volume:')[1]); }
  fs.rmSync(WAV, { recursive: true, force: true });

  const fails = [];
  for (const r of a.rows) {
    const stinger = r.group === 'stinger' || r.name === 'lockArm';
    if (r.nan || r.nanFixed) fails.push(r.name + ' NaN');
    if (r.peakDb > -1) fails.push(r.name + ' clips ' + r.peakDb.toFixed(2));
    if (r.dur > (stinger ? 3 : 1.5)) fails.push(r.name + ' too long ' + r.dur);
    if (r.lead && r.dur < 0.4) fails.push(r.name + ' tell < 0.4 s');
    if (r.critical && r.band < 0.15) fails.push(r.name + ' 1-4 kHz share ' + (r.band * 100).toFixed(1) + '%');
    if (r.last > 1e-3) fails.push(r.name + ' end not faded');
    if (Math.abs(ffpk[r.name] - r.peakDb) > 0.2) fails.push(r.name + ' ffmpeg peak mismatch ' + ffpk[r.name]);
  }
  const maxDiff = {};
  a.rows.forEach((r) => { const x = Buffer.from(a.wavs[r.name], 'base64'), y = Buffer.from(b.wavs[r.name], 'base64'); let md = 0;
    for (let o = 44; o < x.length; o += 4) md = Math.max(md, Math.abs(x.readFloatLE(o) - y.readFloatLE(o))); maxDiff[r.name] = md;
    if (md > 1e-4) fails.push(r.name + ' not deterministic, max diff ' + md.toExponential(2)); });
  const playCreates = (a.playSrc.match(/\.create\w+\(/g) || []);
  if (playCreates.length !== 1 || playCreates[0] !== '.createBufferSource(') fails.push('play() creates: ' + playCreates.join(','));
  if (!/^(Ready|hurt:)/.test(frameStatus)) fails.push('sandboxed iframe: ' + frameStatus);
  if (a.minBtnH < 44) fails.push('button under 44 px: ' + a.minBtnH);
  if (Math.abs(a.bedLufs + 24) > 0.5) fails.push('bed LUFS ' + a.bedLufs);
  if (errs.length) fails.push('page errors: ' + errs.join(' | '));
  const res = { rows: a.rows.map(r => ({ name: r.name, group: r.group, critical: r.critical, dur: +r.dur.toFixed(3), peakDb: +r.peakDb.toFixed(2), ffmpegPeak: ffpk[r.name], band1to4k: +(r.band * 100).toFixed(1), mainMs: +r.mainMs.toFixed(2), runDiff: maxDiff[r.name] })),
    sr: a.rows[0].sr, renderMs: [a.renderMs, b.renderMs].map(v => +v.toFixed(1)), maxSliceMs: [a.maxSliceMs, b.maxSliceMs].map(v => +v.toFixed(2)),
    bedLufsPage: +a.bedLufs.toFixed(2), bedFfmpeg: eb, status: a.status, statusAfter: a.statusAfter, bedBtn: a.bedBtn, frameStatus, minBtnH: a.minBtnH,
    noteLog: a.noteLog, noteConsole: logs.filter(l => l.startsWith('SFX note')).length, fails };
  fs.writeFileSync(path.join(__dirname, 'check_result.json'), JSON.stringify(res, null, 1));
  console.log(fails.length ? 'FAIL ' + fails.length + '\n' + fails.join('\n') : 'PASS all checks');
  console.log('sr', res.sr, 'renderMs', res.renderMs, 'maxSliceMs', res.maxSliceMs, 'bed', res.bedLufsPage, '| ffmpeg', eb);
})().catch(e => { console.error('CHECK CRASH', e); process.exit(2); });
