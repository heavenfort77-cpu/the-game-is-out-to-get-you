# SFX sample set: notes

Code-generated (Web Audio, no files), rendered once at init into mono AudioBuffers at the context's sample rate, peak-normalised to the target below.
Measured by check/check.js in headless Chrome (sample rate 44100 Hz); "ffmpeg" column is the same buffer dumped to WAV and read by ffmpeg volumedetect.
1-4 kHz share = energy between 1 and 4 kHz / total energy (FFT of the whole buffer), shown for the gameplay-critical sounds.
Peaks are at SFX master 0 dB (bus gain 1.0). Music bed in audition.html: -24 LUFS in-page, ffmpeg ebur128: I: -24.1 LUFS Peak: -14.1 dBFS.

| Sound | What it is, layers | Length s | Peak dBFS (buffer / ffmpeg) | 1-4 kHz share |
|---|---|---|---|---|
| **Combat** | | | | |
| slash | slash swing: rising band-passed air whoosh + thin saw glide | 0.22 | -15.0 / -15.0 | - |
| hit | slash hits a minion: saturated thump + 2.4 kHz click + noise snap | 0.20 | -12.0 / -12.0 | 39% |
| minionDie | minion death: deflating square squeak with wobble + poof + thud (comic) | 0.45 | -14.0 / -14.0 | 31% |
| deflect | projectile cleared by the slash: metal ping D6 (inharmonic) + 2.3 kHz tick | 0.50 | -13.0 / -13.0 | 94% |
| hurt | heart lost: D6+Eb6 sour saw stab over D5+Eb5 body, drooping + low thump + 2 kHz crack | 0.50 | -10.0 / -10.0 | 27% |
| cursedHit | cursed double-hit: two hits 0.12 s apart + warbling D5/Ab5 tritone ring | 0.55 | -11.0 / -11.0 | 35% |
| dash | Shadow Step dash: fast rising whoosh + sine glide + A5 shadow shimmer | 0.32 | -16.0 / -16.0 | - |
| **Tells** | | | | |
| spikeWarn | spike tell (= SPIKE_WARN 0.5 s): accelerating A6 ticks + rising triangle swell | 0.50 | -14.0 / -14.0 | 61% |
| spikeStrike | spikes strike: beating metal shing (E7/F7 saws) + scrape + thunk | 0.26 | -12.0 / -12.0 | 26% |
| laserWarn | laser tell (= TURRET_WARN 0.5 s): charging whine 600 Hz to 2.4 kHz, vibrato, swell | 0.50 | -14.0 / -14.0 | 99% |
| laserBurn | laser burn: zap + beating A6 saw sizzle + band-passed hiss, 0.45 s sustain | 0.60 | -12.0 / -12.0 | 73% |
| teslaCharge | tesla tell (= TESLA_CHARGE 0.6 s): rising saw hum 110 to 440 Hz + quickening 2-3 kHz sparks | 0.60 | -14.0 / -14.0 | 31% |
| teslaArc | tesla arc: rich 98 Hz buzz + stuttering 3 kHz arc noise + 2.9 kHz spits | 0.45 | -12.0 / -12.0 | 25% |
| holyWarn | Holy Dash tell (= HOLY_WARN 0.6 s): smug D-major brass swell + rising 1.2-3.6 kHz glint | 0.60 | -13.0 / -13.0 | 57% |
| holyDash | Holy Dash launch: big whoosh + D4 to D6 saw rip + A6 bell | 0.45 | -12.0 / -12.0 | 76% |
| **World** | | | | |
| doorOpen | exit door opens (on the beat: hard onset at t=0): thunk + D5/F5/A5 bell chord + stone grind | 0.90 | -13.0 / -13.0 | - |
| doorShut | door shuts: low slam + noise thump + Eb5 metal clank | 0.60 | -14.0 / -14.0 | - |
| orb | Soul Orb pickup: D6 F6 A6 rising arpeggio with octave shimmer | 0.45 | -15.0 / -15.0 | - |
| fireTick | fire front advances one column: quiet wooden tick 1.4 kHz + low pop (tonal, not crackle) | 0.09 | -26.0 / -26.0 | - |
| **Build and UI** | | | | |
| uiMove | menu move: short D6 tick | 0.06 | -22.0 / -22.0 | - |
| uiConfirm | confirm: D5 then A5, triangle + soft square | 0.22 | -18.0 / -18.0 | - |
| uiBack | back: A5 then D5, falling | 0.20 | -19.0 / -19.0 | - |
| place | piece placed: stone thunk 260 Hz + 1.8 kHz click | 0.20 | -16.0 / -16.0 | - |
| turn | piece turned: three-click ratchet 2.2 kHz over a 600 Hz knock | 0.18 | -18.0 / -18.0 | - |
| invalid | red / invalid placement: two sour Bb2+B2 saw buzzes ("nuh-uh") | 0.32 | -15.0 / -15.0 | - |
| lockArm | Lock & Arm stinger: lock clank + clack, then D3/A3/D4/Ab4 organ swell (tritone) + D5 bell toll | 1.60 | -11.0 / -11.0 | - |
| **Stingers** | | | | |
| death | death card: thud + D4 bell toll + D-minor organ that sags 30% (tape stop) + thin A5 ringing flatline | 2.80 | -10.0 / -10.0 | - |
| victory | throne retaken: D4 F#4 A4 D5 brass fanfare into a held D-major chord + D3 gong + D6 bell | 2.80 | -10.0 / -10.0 | - |
| ambush | ambush trapdoor: creak, clunk, falling whistle, then splash with bubbles | 2.00 | -11.0 / -11.0 | - |

## Render (init)
- Total init render: 211.9 ms and 252.8 ms (two page loads), 29 sounds.
- Time-sliced: one sound per slice. Each slice builds that sound's small graph on the main thread, renders it on the audio thread (OfflineAudioContext.startRendering), scans and normalises it in place, then yields with setTimeout(0). Longest main-thread slice: 8.8 / 10.5 ms (the first slices, JIT warm-up).
- Render order = priority order (combat first), so SFX.play() works for early sounds before later ones finish; play() returns false for a sound not yet rendered.

## Play-time cost
- SFX.play(id, when): one createBufferSource, connect to its group GainNode (5 group gains + 1 bus, built once in init), start(when). No other nodes, no arrays, no closures.
- Resolve names once: const HIT = SFX.id('hit'); then SFX.play(HIT) in the frame loop. Strings work but cost a property lookup.
- when is on the audio clock (ctx.currentTime based). A replay of the same sound within 30 ms is skipped (stacked copies would sum past the peak target).
- Tells: play the warn at tell start, the strike at the real hazard time. Warn lengths match the game CONFIG: SPIKE_WARN 0.5, TURRET_WARN 0.5, TESLA_CHARGE 0.6, HOLY_WARN 0.6 (SFX.lead(name) returns it).
- Volume: SFX.setVolume(linear), SFX.setGroup('ui', linear). Hidden-tab suspend stays with the game's own AudioContext handling.

## Note frequencies (printed once at init, A4 = 440 Hz)
```
deflect: D6=1174.66 D7=2349.32
hurt: D6=1174.66 Eb6=1244.51 D5=587.33 Eb5=622.25
cursedHit: D5=587.33 Ab5=830.61
dash: A5=880.00
spikeWarn: A6=1760.00
spikeStrike: E7=2637.02 F7=2793.83
laserBurn: A6=1760.00 A3=220.00
teslaArc: G2=98.00
holyWarn: D4=293.66 F#4=369.99 A4=440.00 D5=587.33
holyDash: D4=293.66 D6=1174.66 A6=1760.00
doorOpen: D5=587.33 F5=698.46 A5=880.00
doorShut: Eb5=622.25
orb: D6=1174.66 F6=1396.91 A6=1760.00
uiMove: D6=1174.66 D5=587.33
uiConfirm: D5=587.33 A5=880.00
uiBack: A5=880.00 D5=587.33
invalid: Bb2=116.54 B2=123.47 A2=110.00
lockArm: D3=146.83 A3=220.00 D4=293.66 Ab4=415.30 D5=587.33
death: D4=293.66 D3=146.83 F3=174.61 A3=220.00 A5=880.00
victory: D4=293.66 F#4=369.99 A4=440.00 D5=587.33 D3=146.83 D6=1174.66
```

## Checks (check/check.js, all pass)
- No NaN; no peak above -1 dBFS; every buffer under 1.5 s except stingers and lockArm (under 3 s); tell warns 0.4 s or longer; buffer end faded to 0.
- Critical sounds have at least 15% of their energy in 1-4 kHz (lowest: 25.1%).
- Deterministic: seeded mulberry32 noise per sound (seed = hash of its name), no Math.random. Two page loads give the same buffers to within 2.3e-5 per sample (about -93 dB, float rounding inside Chrome's renderer).
- play() creates exactly one node (createBufferSource), checked from its source.
- audition.html works inside an iframe with sandbox="allow-scripts" only (no alert, no storage, no popups); all buttons at least 48 px tall at 390 px width.

## Not verified
- Nobody has listened yet: Claude cannot hear. Audition on a phone speaker and a laptop, with the music bed on.
- Noise layers are band-passed and enveloped, but filtered noise has read as crackle on phone speakers in an earlier game; if any sound crackles on the phone, say which.
- Not run on a real phone or Safari (webkitOfflineAudioContext fallback is in the code, untested).
