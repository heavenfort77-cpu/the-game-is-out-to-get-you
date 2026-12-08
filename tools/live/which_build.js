// Black-box probe: which build is this? (side session 2026-12-08)
// usage: node tools/live/which_build.js <index.html path | http(s) URL of a served index.html>
// Prints the sha256 prefix (the build name used in the handoff), the commit that made it (if in git history), and markers that
// date a build when its sha is unknown. Run it on the page the public itch / OpenGame iframe serves before calling a build "live".
const fs = require('fs'), crypto = require('crypto'), path = require('path'), { execSync } = require('child_process');
const REPO = path.join(__dirname, '..', '..');
// marker string -> first build that has it (from the git history of builds/e4b/index.html)
const MARKERS = [
  ['lockGuard', 'b5fcaf2a teach1, commit 16ec5c2: Erase renamed Remove'],
  ['fireShader', '71dc3544 fire2, commit e0612ad'],
  ['OVER_MIN', 'b7d9ebe9 b1 death card guard, commit a73ef1a'],
  ['lightPool', 'a6bab81e b2 light pool, commit bfac917'],
  ['killFlash', '5eb05505 b8 approved looks, commit c2fe340'],
  ['monWait', '8f5757bc c4 minions wait, commit adc444a'],
];

async function read(src) {
  if (!/^https?:/.test(src)) return fs.readFileSync(src);
  const r = await fetch(src);
  if (!r.ok) throw new Error('HTTP ' + r.status + ' for ' + src);
  return Buffer.from(await r.arrayBuffer());
}

function commitFor(sha) {
  let out = '';
  try { out = execSync('git -C "' + REPO + '" log --format=%h -- builds/e4b/index.html', { encoding: 'utf8' }); } catch (e) { return 'git not available'; }
  for (const c of out.split('\n').filter(Boolean)) {
    const b = execSync('git -C "' + REPO + '" show ' + c + ':builds/e4b/index.html', { maxBuffer: 64 << 20 });
    if (crypto.createHash('sha256').update(b).digest('hex').slice(0, 12) === sha) return c;
  }
  return 'not in fetched history';
}

(async () => {
  const src = process.argv[2];
  if (!src) { console.log('usage: node tools/live/which_build.js <file or URL>'); process.exit(2); }
  const buf = await read(src), text = buf.toString('utf8');
  const sha = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12);
  console.log('build ' + sha + '  commit ' + commitFor(sha));
  for (const [m, from] of MARKERS) console.log((text.includes(m) ? 'has     ' : 'missing ') + m.padEnd(12) + ' (from ' + from + ')');
})().catch((e) => { console.log('FAIL ' + e.message); process.exit(1); });
