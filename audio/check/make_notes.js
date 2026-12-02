// Writes ../notes.md from check_result.json (run check.js first)
const fs = require('fs'), path = require('path');
const r = require('./check_result.json');
const src = fs.readFileSync(path.join(__dirname, '..', 'sfx.js'), 'utf8');
const desc = {}; const re = /name: '(\w+)'[\s\S]*?desc: '([^']+)'/g; let m;
while ((m = re.exec(src))) desc[m[1]] = m[2];
const G = { combat: 'Combat', tells: 'Tells', world: 'World', ui: 'Build and UI', stinger: 'Stingers' };
let out = `# SFX sample set: notes

Code-generated (Web Audio, no files), rendered once at init into mono AudioBuffers at the context's sample rate, peak-normalised to the target below.
Measured by check/check.js in headless Chrome (sample rate ${r.sr} Hz); "ffmpeg" column is the same buffer dumped to WAV and read by ffmpeg volumedetect.
1-4 kHz share = energy between 1 and 4 kHz / total energy (FFT of the whole buffer), shown for the gameplay-critical sounds.
Peaks are at SFX master 0 dB (bus gain 1.0). Music bed in audition.html: ${r.bedLufsPage} LUFS in-page, ffmpeg ebur128: ${r.bedFfmpeg}.

| Sound | What it is, layers | Length s | Peak dBFS (buffer / ffmpeg) | 1-4 kHz share |
|---|---|---|---|---|
`;
let g = '';
for (const x of r.rows) {
  if (x.group !== g) { g = x.group; out += `| **${G[g]}** | | | | |\n`; }
  out += `| ${x.name} | ${desc[x.name]} | ${x.dur.toFixed(2)} | ${x.peakDb.toFixed(1)} / ${x.ffmpegPeak.toFixed(1)} | ${x.critical ? x.band1to4k.toFixed(0) + '%' : '-'} |\n`;
}
out += `
## Render (init)
- Total init render: ${r.renderMs.join(' ms and ')} ms (two page loads), ${r.rows.length} sounds.
- Time-sliced: one sound per slice. Each slice builds that sound's small graph on the main thread, renders it on the audio thread (OfflineAudioContext.startRendering), scans and normalises it in place, then yields with setTimeout(0). Longest main-thread slice: ${r.maxSliceMs.join(' / ')} ms (the first slices, JIT warm-up).
- Render order = priority order (combat first), so SFX.play() works for early sounds before later ones finish; play() returns false for a sound not yet rendered.

## Play-time cost
- SFX.play(id, when): one createBufferSource, connect to its group GainNode (5 group gains + 1 bus, built once in init), start(when). No other nodes, no arrays, no closures.
- Resolve names once: const HIT = SFX.id('hit'); then SFX.play(HIT) in the frame loop. Strings work but cost a property lookup.
- when is on the audio clock (ctx.currentTime based). A replay of the same sound within 30 ms is skipped (stacked copies would sum past the peak target).
- Tells: play the warn at tell start, the strike at the real hazard time. Warn lengths match the game CONFIG: SPIKE_WARN 0.5, TURRET_WARN 0.5, TESLA_CHARGE 0.6, HOLY_WARN 0.6 (SFX.lead(name) returns it).
- Volume: SFX.setVolume(linear), SFX.setGroup('ui', linear). Hidden-tab suspend stays with the game's own AudioContext handling.

## Note frequencies (printed once at init, A4 = 440 Hz)
\`\`\`
${r.noteLog}
\`\`\`

## Checks (check/check.js, ${r.fails.length ? 'FAIL: ' + r.fails.join('; ') : 'all pass'})
- No NaN; no peak above -1 dBFS; every buffer under 1.5 s except stingers and lockArm (under 3 s); tell warns 0.4 s or longer; buffer end faded to 0.
- Critical sounds have at least 15% of their energy in 1-4 kHz (lowest: ${Math.min(...r.rows.filter(x => x.critical).map(x => x.band1to4k))}%).
- Deterministic: seeded mulberry32 noise per sound (seed = hash of its name), no Math.random. Two page loads give the same buffers to within ${Math.max(...r.rows.map(x => x.runDiff)).toExponential(1)} per sample (about -93 dB, float rounding inside Chrome's renderer).
- play() creates exactly one node (createBufferSource), checked from its source.
- audition.html works inside an iframe with sandbox="allow-scripts" only (no alert, no storage, no popups); all buttons at least ${r.minBtnH} px tall at 390 px width.

## Not verified
- Nobody has listened yet: Claude cannot hear. Audition on a phone speaker and a laptop, with the music bed on.
- Noise layers are band-passed and enveloped, but filtered noise has read as crackle on phone speakers in an earlier game; if any sound crackles on the phone, say which.
- Not run on a real phone or Safari (webkitOfflineAudioContext fallback is in the code, untested).
`;
fs.writeFileSync(path.join(__dirname, '..', 'notes.md'), out);
console.log('notes.md written');
