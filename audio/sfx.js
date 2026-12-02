/* SFX sample set for "The Game Is Out To Get You" (code-generated, no files, no third-party audio).
   Usage:
     await SFX.init(ctx, masterGain);      // renders every sound once, one per time slice
     var HIT = SFX.id('hit');              // resolve names once, outside the frame loop
     SFX.play(HIT);                        // now
     SFX.play(SFX.id('spikeWarn'), t0);    // at tell start (audio clock)
     SFX.play(SFX.id('spikeStrike'), t0 + CONFIG.SPIKE_WARN);  // at the real hazard
   Per play: one BufferSource into a group GainNode that was built once. Nothing else is created. */
var SFX = (function () {
  'use strict';

  var CONFIG = {
    // SFX bus gain, linear (1.0 = buffers play at their peak targets below; music sits at about -24 LUFS)
    BUS_GAIN: 1.0,
    // Group trims, linear (one GainNode each, built once at init)
    GROUP_GAIN: { combat: 1.0, tells: 1.0, world: 1.0, ui: 1.0, stinger: 1.0 },
    // Same sound replayed closer than this is skipped, seconds (stacked copies would sum past the peak target)
    RETRIGGER: 0.03,
    // Fade at the end of every buffer, seconds (no end click)
    END_FADE: 0.006,
    // Highpass on every sound, Hz (removes DC and sub rumble small speakers cannot play)
    HPF: 35,
    // Print computed note frequencies to the console once at init
    PRINT_NOTES: true
  };

  // ---------- deterministic noise ----------
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashName(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  // ---------- notes ----------
  var PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function noteHz(name) {
    var m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
    var pc = PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    var midi = (parseInt(m[3], 10) + 1) * 12 + pc;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // ---------- graph builder for one offline render ----------
  function Builder(o, sr, dur, seed, noteLog) {
    var rng = mulberry32(seed);
    var sum = o.createGain();
    var hp = o.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = CONFIG.HPF; hp.Q.value = 0.7071;
    sum.connect(hp); hp.connect(o.destination);
    var nlen = Math.ceil((dur + 0.5) * sr);
    var bufs = {};

    function noiseBuf(kind) {
      if (bufs[kind]) return bufs[kind];
      var b = o.createBuffer(1, nlen, sr), d = b.getChannelData(0), last = 0;
      for (var i = 0; i < nlen; i++) {
        var w = rng() * 2 - 1;
        if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
      }
      bufs[kind] = b;
      return b;
    }
    function env(param, t, a, d, peak, hold, shape) {
      var lo = peak * 0.001;
      if (shape === 'swell') {
        param.setValueAtTime(lo, t);
        param.exponentialRampToValueAtTime(peak, t + d - 0.012);
        param.linearRampToValueAtTime(0, t + d);
        return;
      }
      param.setValueAtTime(0, t);
      param.linearRampToValueAtTime(peak, t + a);
      if (hold) param.setValueAtTime(peak, t + a + hold);
      param.exponentialRampToValueAtTime(lo, t + d);
      param.linearRampToValueAtTime(0, t + d + 0.005);
    }
    function n(name) { var f = noteHz(name); noteLog[name] = f; return f; }
    function filt(type, f, q, dest, f1, t, d) {
      var b = o.createBiquadFilter();
      b.type = type; b.frequency.setValueAtTime(f, t || 0); b.Q.value = q || 0.7071;
      if (f1) b.frequency.exponentialRampToValueAtTime(f1, (t || 0) + d);
      b.connect(dest || sum);
      return b;
    }
    function shape(drive, dest) {
      var ws = o.createWaveShaper(), c = new Float32Array(1025), k = Math.tanh(drive);
      for (var i = 0; i < 1025; i++) { var x = i / 512 - 1; c[i] = Math.tanh(drive * x) / k; }
      ws.curve = c; ws.connect(dest || sum);
      return ws;
    }
    // p: t start, d length, type, f start Hz, f1 end Hz, fd sweep length, g peak, a attack, hold, shape, vib [rateHz, depthHz], cents, dest
    function tone(p) {
      var t = p.t || 0, d = p.d;
      var osc = o.createOscillator();
      osc.type = p.type || 'sine';
      osc.frequency.setValueAtTime(p.f, t);
      if (p.f1) osc.frequency.exponentialRampToValueAtTime(p.f1, t + (p.fd || d));
      if (p.cents) osc.detune.value = p.cents;
      if (p.vib) {
        var l = o.createOscillator(), lg = o.createGain();
        l.frequency.value = p.vib[0]; lg.gain.value = p.vib[1];
        l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + d + 0.02);
      }
      var g = o.createGain();
      env(g.gain, t, p.a || 0.003, d, p.g, p.hold || 0, p.shape);
      osc.connect(g); g.connect(p.dest || sum);
      osc.start(t); osc.stop(t + d + 0.02);
      return g;
    }
    // p: t, d, g, a, type (filter), f, f1, q, color ('white' | 'brown'), shape, dest
    function noise(p) {
      var t = p.t || 0, d = p.d;
      var src = o.createBufferSource();
      src.buffer = noiseBuf(p.color || 'white');
      var f = filt(p.type || 'bandpass', p.f, p.q || 1, p.dest, p.f1, t, d);
      var g = o.createGain();
      env(g.gain, t, p.a || 0.002, d, p.g, p.hold || 0, p.shape);
      src.connect(g); g.connect(f);
      src.start(t, rng() * 0.4); src.stop(t + d + 0.02);
      return g;
    }
    // inharmonic partials, higher ones decay faster
    function bell(p) {
      var r = p.ratios || [1, 2.0, 2.76, 5.4];
      for (var i = 0; i < r.length; i++) {
        tone({ t: p.t || 0, f: p.f * r[i], d: p.d / (1 + i * 0.6), g: p.g / (1 + i * 0.8), a: p.a || 0.002, type: p.type || 'sine', dest: p.dest });
      }
    }
    // a short percussive hit: saturated pitch-dropped sine + 1-4 kHz click + noise snap
    function hit(t, lo, click, g) {
      tone({ t: t, f: lo, f1: lo * 0.3, d: 0.1, g: 0.3 * g, dest: shape(2) });
      tone({ t: t, type: 'square', f: click, f1: click * 0.5, d: 0.06, g: 0.3 * g });
      noise({ t: t, f: click, q: 0.8, d: 0.09, g: 1.2 * g });
      tone({ t: t, type: 'triangle', f: click * 0.75, f1: click * 0.55, d: 0.12, g: 0.45 * g });
    }
    return { o: o, sr: sr, out: sum, rng: rng, n: n, tone: tone, noise: noise, filt: filt, shape: shape, bell: bell, hit: hit };
  }

  // ---------- the sounds (priority order = render order) ----------
  // fields: name, group, dur s, peak dBFS target, critical (needs 1-4 kHz), desc, build(B)
  var DEFS = [
    // ===== combat =====
    { name: 'slash', group: 'combat', dur: 0.22, peak: -15, critical: false,
      desc: 'slash swing: rising band-passed air whoosh + thin saw glide',
      build: function (B) {
        B.noise({ f: 900, f1: 3800, q: 1.3, d: 0.18, a: 0.05, g: 1.0 });
        B.tone({ type: 'sawtooth', f: 500, f1: 1600, d: 0.14, a: 0.03, g: 0.08 });
      } },
    { name: 'hit', group: 'combat', dur: 0.2, peak: -12, critical: true,
      desc: 'slash hits a minion: saturated thump + 2.4 kHz click + noise snap',
      build: function (B) { B.hit(0, 190, 2400, 1); } },
    { name: 'minionDie', group: 'combat', dur: 0.45, peak: -14, critical: true,
      desc: 'minion death: deflating square squeak with wobble + poof + thud (comic)',
      build: function (B) {
        var lp = B.filt('lowpass', 4000, 0.8);
        B.tone({ type: 'square', f: 1600, f1: 300, d: 0.34, a: 0.005, g: 0.3, vib: [26, 60], dest: lp });
        B.noise({ f: 2200, f1: 900, q: 1.2, d: 0.25, g: 0.7 });
        B.tone({ f: 300, f1: 80, d: 0.16, g: 0.4, dest: B.shape(2) });
      } },
    { name: 'deflect', group: 'combat', dur: 0.5, peak: -13, critical: true,
      desc: 'projectile cleared by the slash: metal ping D6 (inharmonic) + 2.3 kHz tick',
      build: function (B) {
        B.bell({ f: B.n('D6'), ratios: [1, 2.76, 5.4], d: 0.46, g: 0.5 });
        B.noise({ type: 'bandpass', f: 3500, q: 2, d: 0.03, g: 0.7 });
        B.tone({ type: 'square', f: B.n('D7'), f1: 1760, d: 0.05, g: 0.12 });
      } },
    { name: 'hurt', group: 'combat', dur: 0.5, peak: -10, critical: true,
      desc: 'heart lost: D6+Eb6 sour saw stab over D5+Eb5 body, drooping + low thump + 2 kHz crack',
      build: function (B) {
        var lp = B.filt('lowpass', 5000, 0.9);
        B.tone({ type: 'sawtooth', f: B.n('D6'), f1: 1040, d: 0.4, g: 0.3, dest: lp });
        B.tone({ type: 'sawtooth', f: B.n('Eb6'), f1: 1102, d: 0.4, g: 0.3, dest: lp });
        B.tone({ type: 'triangle', f: B.n('D5'), f1: 520, d: 0.4, g: 0.2 });
        B.tone({ type: 'triangle', f: B.n('Eb5'), f1: 551, d: 0.4, g: 0.2 });
        B.tone({ f: 140, f1: 45, d: 0.18, g: 0.35, dest: B.shape(2) });
        B.tone({ type: 'square', f: 2000, f1: 1500, d: 0.08, g: 0.3 });
        B.noise({ f: 2200, q: 1, d: 0.12, g: 0.7 });
      } },
    { name: 'cursedHit', group: 'combat', dur: 0.55, peak: -11, critical: true,
      desc: 'cursed double-hit: two hits 0.12 s apart + warbling D5/Ab5 tritone ring',
      build: function (B) {
        B.hit(0, 200, 2400, 1);
        B.hit(0.12, 160, 1900, 0.9);
        B.tone({ t: 0.12, type: 'triangle', f: B.n('D5'), d: 0.42, g: 0.16, vib: [7, 9] });
        B.tone({ t: 0.12, type: 'triangle', f: B.n('Ab5'), d: 0.42, g: 0.16, vib: [6, 11] });
      } },
    { name: 'dash', group: 'combat', dur: 0.32, peak: -16, critical: false,
      desc: 'Shadow Step dash: fast rising whoosh + sine glide + A5 shadow shimmer',
      build: function (B) {
        B.noise({ f: 500, f1: 2600, q: 1.5, d: 0.22, a: 0.06, g: 1.0 });
        B.tone({ f: 260, f1: 780, d: 0.18, a: 0.03, g: 0.3 });
        B.tone({ t: 0.12, type: 'triangle', f: B.n('A5'), d: 0.18, g: 0.08, vib: [14, 20] });
      } },

    // ===== tells: warn (lead, length = the game's tell time) then strike (play at the real hazard) =====
    { name: 'spikeWarn', group: 'tells', dur: 0.5, peak: -14, critical: true, lead: 0.5,
      desc: 'spike tell (= SPIKE_WARN 0.5 s): accelerating A6 ticks + rising triangle swell',
      build: function (B) {
        var ts = [0, 0.16, 0.28, 0.37, 0.43, 0.47];
        var a6 = B.n('A6');
        for (var i = 0; i < ts.length; i++) B.tone({ t: ts[i], type: 'square', f: a6, d: 0.025, g: 0.25 + i * 0.07 });
        B.tone({ type: 'triangle', f: 440, f1: 880, d: 0.5, g: 0.25, shape: 'swell' });
      } },
    { name: 'spikeStrike', group: 'tells', dur: 0.26, peak: -12, critical: true,
      desc: 'spikes strike: beating metal shing (E7/F7 saws) + scrape + thunk',
      build: function (B) {
        var bp = B.filt('bandpass', 2600, 1.5);
        B.tone({ type: 'sawtooth', f: B.n('E7'), f1: 2350, d: 0.16, g: 0.6, dest: bp });
        B.tone({ type: 'sawtooth', f: B.n('F7'), f1: 2490, d: 0.16, g: 0.6, dest: bp });
        B.noise({ f: 4000, f1: 2200, q: 2, d: 0.14, g: 0.8 });
        B.tone({ f: 220, f1: 70, d: 0.1, g: 0.35, dest: B.shape(3) });
      } },
    { name: 'laserWarn', group: 'tells', dur: 0.5, peak: -14, critical: true, lead: 0.5,
      desc: 'laser tell (= TURRET_WARN 0.5 s): charging whine 600 Hz to 2.4 kHz, vibrato, swell',
      build: function (B) {
        B.tone({ f: 600, f1: 2400, d: 0.5, g: 0.5, vib: [18, 30], shape: 'swell' });
        var lp = B.filt('lowpass', 2500, 0.8);
        B.tone({ type: 'square', f: 300, f1: 1200, d: 0.5, g: 0.12, shape: 'swell', dest: lp });
      } },
    { name: 'laserBurn', group: 'tells', dur: 0.6, peak: -12, critical: true,
      desc: 'laser burn: zap + beating A6 saw sizzle + band-passed hiss, 0.45 s sustain',
      build: function (B) {
        var lp = B.filt('lowpass', 4000, 0.9);
        B.tone({ f: 3000, f1: 800, d: 0.06, g: 0.5 });
        B.tone({ type: 'sawtooth', f: B.n('A6'), d: 0.58, hold: 0.3, g: 0.18, dest: lp });
        B.tone({ type: 'sawtooth', f: 1767, d: 0.58, hold: 0.3, g: 0.18, dest: lp });
        B.tone({ type: 'sawtooth', f: B.n('A3'), d: 0.58, hold: 0.3, g: 0.12, dest: lp });
        B.noise({ f: 3000, q: 0.8, d: 0.58, hold: 0.3, g: 0.35 });
      } },
    { name: 'teslaCharge', group: 'tells', dur: 0.6, peak: -14, critical: true, lead: 0.6,
      desc: 'tesla tell (= TESLA_CHARGE 0.6 s): rising saw hum 110 to 440 Hz + quickening 2-3 kHz sparks',
      build: function (B) {
        var lp = B.filt('lowpass', 900, 1.5, null, 3000, 0, 0.6);
        B.tone({ type: 'sawtooth', f: 110, f1: 440, d: 0.6, g: 0.5, shape: 'swell', dest: lp });
        var t = 0.05;
        while (t < 0.56) {
          B.tone({ t: t, type: 'square', f: 2000 + B.rng() * 1000, d: 0.012, g: 0.12 + t * 0.35 });
          t += 0.11 * (1 - t / 0.75) + 0.012;
        }
      } },
    { name: 'teslaArc', group: 'tells', dur: 0.45, peak: -12, critical: true,
      desc: 'tesla arc: rich 98 Hz buzz + stuttering 3 kHz arc noise + 2.9 kHz spits',
      build: function (B) {
        var o = B.o;
        var lp = B.filt('lowpass', 3500, 0.8);
        B.tone({ type: 'sawtooth', f: B.n('G2'), d: 0.43, hold: 0.2, g: 0.25, dest: lp });
        B.tone({ type: 'square', f: B.n('G2') * 1.01, d: 0.43, hold: 0.2, g: 0.12, dest: lp });
        var g = B.noise({ f: 3000, q: 0.7, d: 0.42, hold: 0.25, g: 1.0 });
        var am = o.createGain();
        g.disconnect(); g.connect(am);
        am.connect(B.filt('bandpass', 3000, 0.7));
        for (var t = 0; t < 0.42; t += 0.018) am.gain.setValueAtTime(0.25 + B.rng() * 0.75, t);
        for (var k = 0; k < 5; k++) B.tone({ t: k * 0.08, type: 'square', f: 2900, f1: 1800, d: 0.02, g: 0.2 });
      } },
    { name: 'holyWarn', group: 'tells', dur: 0.6, peak: -13, critical: true, lead: 0.6,
      desc: 'Holy Dash tell (= HOLY_WARN 0.6 s): smug D-major brass swell + rising 1.2-3.6 kHz glint',
      build: function (B) {
        var lp = B.filt('lowpass', 1200, 0.9, null, 3500, 0, 0.6);
        var ch = ['D4', 'F#4', 'A4', 'D5'];
        for (var i = 0; i < ch.length; i++) B.tone({ type: 'sawtooth', f: B.n(ch[i]), d: 0.6, g: 0.14, cents: (i - 1.5) * 6, shape: 'swell', dest: lp });
        B.tone({ f: 1200, f1: 3600, d: 0.6, g: 0.18, shape: 'swell' });
      } },
    { name: 'holyDash', group: 'tells', dur: 0.45, peak: -12, critical: true,
      desc: 'Holy Dash launch: big whoosh + D4 to D6 saw rip + A6 bell',
      build: function (B) {
        B.noise({ f: 800, f1: 3000, q: 1, d: 0.35, a: 0.02, g: 1.0 });
        var lp = B.filt('lowpass', 3500, 0.8);
        B.tone({ type: 'sawtooth', f: B.n('D4'), f1: B.n('D6'), fd: 0.15, d: 0.25, g: 0.2, dest: lp });
        B.bell({ f: B.n('A6'), ratios: [1, 2.0, 2.76], d: 0.4, g: 0.25 });
      } },

    // ===== world =====
    { name: 'doorOpen', group: 'world', dur: 0.9, peak: -13, critical: false,
      desc: 'exit door opens (on the beat: hard onset at t=0): thunk + D5/F5/A5 bell chord + stone grind',
      build: function (B) {
        B.tone({ f: 120, f1: 55, d: 0.2, g: 0.8, dest: B.shape(3) });
        var ch = ['D5', 'F5', 'A5'];
        for (var i = 0; i < ch.length; i++) B.bell({ t: i * 0.04, f: B.n(ch[i]), ratios: [1, 2.0, 3.0], d: 0.84 - i * 0.04, g: 0.22 });
        B.noise({ t: 0.03, type: 'lowpass', f: 700, f1: 300, q: 0.7, d: 0.5, a: 0.05, g: 0.4, color: 'brown' });
      } },
    { name: 'doorShut', group: 'world', dur: 0.6, peak: -14, critical: false,
      desc: 'door shuts: low slam + noise thump + Eb5 metal clank',
      build: function (B) {
        B.tone({ f: 100, f1: 40, d: 0.3, g: 1.0, dest: B.shape(3) });
        B.noise({ type: 'lowpass', f: 1200, q: 0.7, d: 0.12, g: 0.6 });
        B.bell({ t: 0.01, f: B.n('Eb5'), ratios: [1, 2.76, 5.4], d: 0.5, g: 0.2 });
      } },
    { name: 'orb', group: 'world', dur: 0.45, peak: -15, critical: false,
      desc: 'Soul Orb pickup: D6 F6 A6 rising arpeggio with octave shimmer',
      build: function (B) {
        var ar = ['D6', 'F6', 'A6'];
        for (var i = 0; i < ar.length; i++) {
          var f = B.n(ar[i]);
          B.tone({ t: i * 0.05, type: 'triangle', f: f, d: 0.3, g: 0.3 });
          B.tone({ t: i * 0.05, f: f * 2, d: 0.2, g: 0.08, vib: [9, 12] });
        }
      } },
    { name: 'fireTick', group: 'world', dur: 0.09, peak: -26, critical: false,
      desc: 'fire front advances one column: quiet wooden tick 1.4 kHz + low pop (tonal, not crackle)',
      build: function (B) {
        B.tone({ f: 1400, f1: 900, d: 0.025, g: 1.0 });
        B.noise({ f: 2500, q: 2, d: 0.015, g: 0.25 });
        B.tone({ f: 180, f1: 120, d: 0.06, g: 0.3 });
      } },

    // ===== build and UI =====
    { name: 'uiMove', group: 'ui', dur: 0.06, peak: -22, critical: false,
      desc: 'menu move: short D6 tick',
      build: function (B) {
        var lp = B.filt('lowpass', 5000, 0.7);
        B.tone({ type: 'square', f: B.n('D6'), d: 0.03, g: 0.4, dest: lp });
        B.tone({ f: B.n('D5'), d: 0.04, g: 0.3 });
      } },
    { name: 'uiConfirm', group: 'ui', dur: 0.22, peak: -18, critical: false,
      desc: 'confirm: D5 then A5, triangle + soft square',
      build: function (B) {
        var lp = B.filt('lowpass', 4000, 0.7);
        B.tone({ type: 'triangle', f: B.n('D5'), d: 0.12, g: 0.5 });
        B.tone({ t: 0.06, type: 'triangle', f: B.n('A5'), d: 0.16, g: 0.5 });
        B.tone({ t: 0.06, type: 'square', f: B.n('A5'), d: 0.08, g: 0.08, dest: lp });
      } },
    { name: 'uiBack', group: 'ui', dur: 0.2, peak: -19, critical: false,
      desc: 'back: A5 then D5, falling',
      build: function (B) {
        B.tone({ type: 'triangle', f: B.n('A5'), d: 0.1, g: 0.5 });
        B.tone({ t: 0.055, type: 'triangle', f: B.n('D5'), d: 0.14, g: 0.5 });
      } },
    { name: 'place', group: 'ui', dur: 0.2, peak: -16, critical: false,
      desc: 'piece placed: stone thunk 260 Hz + 1.8 kHz click',
      build: function (B) {
        B.tone({ f: 260, f1: 110, d: 0.12, g: 0.9, dest: B.shape(2.5) });
        B.tone({ type: 'square', f: 1800, f1: 1400, d: 0.02, g: 0.18 });
        B.noise({ type: 'lowpass', f: 1500, q: 0.7, d: 0.05, g: 0.35 });
      } },
    { name: 'turn', group: 'ui', dur: 0.18, peak: -18, critical: false,
      desc: 'piece turned: three-click ratchet 2.2 kHz over a 600 Hz knock',
      build: function (B) {
        for (var i = 0; i < 3; i++) {
          B.tone({ t: i * 0.045, type: 'square', f: 2200 - i * 120, d: 0.016, g: 0.35 });
          B.tone({ t: i * 0.045, f: 600, d: 0.03, g: 0.3 });
        }
      } },
    { name: 'invalid', group: 'ui', dur: 0.32, peak: -15, critical: false,
      desc: 'red / invalid placement: two sour Bb2+B2 saw buzzes ("nuh-uh")',
      build: function (B) {
        var lp = B.filt('lowpass', 2600, 1.2);
        B.tone({ type: 'sawtooth', f: B.n('Bb2'), d: 0.11, hold: 0.06, g: 0.35, dest: lp });
        B.tone({ type: 'sawtooth', f: B.n('B2'), d: 0.11, hold: 0.06, g: 0.35, dest: lp });
        B.tone({ t: 0.15, type: 'sawtooth', f: B.n('A2'), d: 0.15, hold: 0.08, g: 0.35, dest: lp });
        B.tone({ t: 0.15, type: 'sawtooth', f: B.n('Bb2'), d: 0.15, hold: 0.08, g: 0.35, dest: lp });
      } },
    { name: 'lockArm', group: 'ui', dur: 1.6, peak: -11, critical: false,
      desc: 'Lock & Arm stinger: lock clank + clack, then D3/A3/D4/Ab4 organ swell (tritone) + D5 bell toll',
      build: function (B) {
        B.tone({ f: 150, f1: 50, d: 0.25, g: 0.9, dest: B.shape(3) });
        B.bell({ f: 740, ratios: [1, 2.76, 5.4], d: 0.35, g: 0.25 });
        B.tone({ t: 0.12, type: 'square', f: 1600, d: 0.02, g: 0.25 });
        var lp = B.filt('lowpass', 1400, 0.9);
        var ch = ['D3', 'A3', 'D4', 'Ab4'];
        for (var i = 0; i < ch.length; i++) B.tone({ t: 0.15, type: 'sawtooth', f: B.n(ch[i]), d: 1.42, a: 0.12, hold: 0.55, g: 0.13, cents: (i % 2 ? 5 : -5), dest: lp });
        B.bell({ t: 0.15, f: B.n('D5'), d: 1.4, g: 0.2 });
      } },

    // ===== stingers (up to 3 s) =====
    { name: 'death', group: 'stinger', dur: 2.8, peak: -10, critical: false,
      desc: 'death card: thud + D4 bell toll + D-minor organ that sags 30% (tape stop) + thin A5 ringing flatline',
      build: function (B) {
        B.tone({ f: 110, f1: 38, d: 0.4, g: 0.9, dest: B.shape(3) });
        B.bell({ f: B.n('D4'), d: 2.6, g: 0.35 });
        var lp = B.filt('lowpass', 1600, 0.8, null, 350, 0, 2.6);
        var ch = ['D3', 'F3', 'A3', 'D4'];
        for (var i = 0; i < ch.length; i++) {
          var f = B.n(ch[i]);
          B.tone({ type: 'sawtooth', f: f, f1: f * 0.7, fd: 2.6, d: 2.75, a: 0.03, hold: 0.6, g: 0.16, cents: (i - 1.5) * 7, dest: lp });
        }
        B.tone({ t: 0.3, f: B.n('A5'), d: 2.45, a: 0.4, hold: 1.4, g: 0.06 });
      } },
    { name: 'victory', group: 'stinger', dur: 2.8, peak: -10, critical: false,
      desc: 'throne retaken: D4 F#4 A4 D5 brass fanfare into a held D-major chord + D3 gong + D6 bell',
      build: function (B) {
        var lp = B.filt('lowpass', 2400, 0.9);
        var ar = ['D4', 'F#4', 'A4', 'D5'];
        for (var i = 0; i < ar.length; i++) {
          var f = B.n(ar[i]), t = i * 0.12;
          B.tone({ t: t, type: 'sawtooth', f: f, d: 2.75 - t, a: 0.02, hold: 1.1 - t, g: 0.14, cents: (i - 1.5) * 5, dest: lp });
          B.tone({ t: t, type: 'sawtooth', f: f, d: 2.75 - t, a: 0.02, hold: 1.1 - t, g: 0.08, cents: (1.5 - i) * 7, dest: lp });
        }
        B.bell({ t: 0.36, f: B.n('D3'), ratios: [1, 2.0, 2.76, 5.4], d: 2.4, g: 0.35 });
        B.bell({ t: 0.36, f: B.n('D6'), ratios: [1, 2.0], d: 1.6, g: 0.12 });
      } },
    { name: 'ambush', group: 'stinger', dur: 2.0, peak: -11, critical: false,
      desc: 'ambush trapdoor: creak, clunk, falling whistle, then splash with bubbles',
      build: function (B) {
        var o = B.o;
        // creak: stepped-pitch saw into a resonant bandpass gliding 350-850-450 Hz
        var osc = o.createOscillator(); osc.type = 'sawtooth';
        for (var t = 0; t < 0.5; t += 0.02) osc.frequency.setValueAtTime(90 + B.rng() * 50, t);
        var bp = o.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 14;
        bp.frequency.setValueAtTime(350, 0); bp.frequency.linearRampToValueAtTime(850, 0.25); bp.frequency.linearRampToValueAtTime(450, 0.5);
        var g = o.createGain(); g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(1.4, 0.05); g.gain.setValueAtTime(1.4, 0.42); g.gain.linearRampToValueAtTime(0, 0.5);
        osc.connect(bp); bp.connect(g); g.connect(B.out); osc.start(0); osc.stop(0.52);
        // clunk
        B.tone({ t: 0.5, f: 120, f1: 45, d: 0.25, g: 0.9, dest: B.shape(3) });
        B.noise({ t: 0.5, type: 'lowpass', f: 1200, q: 0.7, d: 0.1, g: 0.5 });
        // falling whistle
        B.tone({ t: 0.55, f: 1800, f1: 350, d: 0.6, a: 0.05, hold: 0.4, g: 0.18 });
        // splash
        B.noise({ t: 1.15, type: 'lowpass', f: 3000, f1: 600, q: 0.7, d: 0.55, g: 0.9 });
        B.noise({ t: 1.15, f: 2000, q: 1, d: 0.3, g: 0.45 });
        B.tone({ t: 1.15, f: 90, f1: 40, d: 0.2, g: 0.6, dest: B.shape(2) });
        for (var k = 0; k < 9; k++) {
          var tb = 1.2 + B.rng() * 0.65;
          B.tone({ t: tb, f: 300 + B.rng() * 300, f1: 900 + B.rng() * 600, d: 0.04, g: 0.18 * (1.9 - tb) });
        }
      } }
  ];

  // ---------- runtime state (built once) ----------
  var ctx = null, bus = null;
  var N = DEFS.length;
  var BUF = new Array(N);
  var GAIN_OF = new Array(N);
  var LAST = new Float64Array(N);
  var IDX = {};
  var LIST = [];
  var INFO = [];
  for (var i = 0; i < N; i++) { IDX[DEFS[i].name] = i; LIST.push(DEFS[i].name); LAST[i] = -1e9; }
  var groups = {};
  var api = { list: LIST, info: INFO, ready: false, renderMs: 0, maxSliceMs: 0, noteLog: '', CONFIG: CONFIG };

  function renderOne(o) {
    return new Promise(function (res, rej) {
      o.oncomplete = function (e) { res(e.renderedBuffer); };
      var p = o.startRendering();
      if (p && p.then) p.then(res, rej);
    });
  }
  function yieldSlice() { return new Promise(function (r) { setTimeout(r, 0); }); }

  // Renders all sounds once. Time-sliced: each sound is one slice (build its small graph on the main thread,
  // render it on the audio render thread via OfflineAudioContext, normalise in place), then yields with setTimeout(0)
  // before the next, so no frame carries more than one sound's graph build and scan.
  function init(audioCtx, masterGain, opts) {
    opts = opts || {};
    ctx = audioCtx;
    var sr = ctx.sampleRate;
    var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    bus = ctx.createGain(); bus.gain.value = CONFIG.BUS_GAIN; bus.connect(masterGain || ctx.destination);
    for (var gname in CONFIG.GROUP_GAIN) {
      var gg = ctx.createGain(); gg.gain.value = CONFIG.GROUP_GAIN[gname]; gg.connect(bus); groups[gname] = gg;
    }
    api.bus = bus;
    var t0 = performance.now();
    var noteLines = [];
    var i = 0;
    function step() {
      if (i >= N) {
        api.renderMs = performance.now() - t0;
        api.ready = true;
        api.noteLog = noteLines.join('\n');
        if (CONFIG.PRINT_NOTES && typeof console !== 'undefined') console.log('SFX note frequencies (Hz):\n' + api.noteLog);
        return Promise.resolve({ ms: api.renderMs, count: N, maxSliceMs: api.maxSliceMs });
      }
      var d = DEFS[i], s0 = performance.now();
      var len = Math.ceil(d.dur * sr);
      var o = new OAC(1, len, sr);
      var notes = {};
      d.build(Builder(o, sr, d.dur, hashName(d.name), notes));
      var buildMs = performance.now() - s0;
      return renderOne(o).then(function (b) {
        var s1 = performance.now();
        var x = b.getChannelData(0), pk = 0, nan = 0, j;
        for (j = 0; j < x.length; j++) { var v = x[j]; if (v !== v) { nan++; x[j] = 0; } else if (v > pk) pk = v; else if (-v > pk) pk = -v; }
        var k = pk > 0 ? Math.pow(10, d.peak / 20) / pk : 0;
        var fl = Math.max(1, Math.round(CONFIG.END_FADE * sr)), st = x.length - fl;
        for (j = 0; j < x.length; j++) x[j] *= (j < st ? k : k * (x.length - j) / fl);
        BUF[i] = b; GAIN_OF[i] = groups[d.group];
        var mainMs = buildMs + (performance.now() - s1);
        if (mainMs > api.maxSliceMs) api.maxSliceMs = mainMs;
        INFO[i] = { name: d.name, group: d.group, dur: d.dur, peakDb: d.peak, critical: d.critical, lead: d.lead || 0, desc: d.desc, nanFixed: nan, rawPeak: pk, mainMs: mainMs };
        var parts = [];
        for (var nm in notes) parts.push(nm + '=' + notes[nm].toFixed(2));
        if (parts.length) noteLines.push(d.name + ': ' + parts.join(' '));
        i++;
        if (opts.onProgress) opts.onProgress(i, N, d.name);
        return yieldSlice().then(step);
      });
    }
    return step();
  }

  // id: number from SFX.id(name) (preferred in per-frame code) or the name string. when: audio-clock time (default now).
  function play(id, when) {
    var i = typeof id === 'number' ? id : IDX[id];
    if (i === undefined || !ctx) return false;
    var b = BUF[i];
    if (!b) return false;
    var now = ctx.currentTime;
    var t = when === undefined || when < now ? now : when;
    var dt = t - LAST[i];
    if (dt < CONFIG.RETRIGGER && dt > -CONFIG.RETRIGGER) return false;
    LAST[i] = t;
    var s = ctx.createBufferSource();
    s.buffer = b;
    s.connect(GAIN_OF[i]);
    s.start(t);
    return true;
  }
  function id(name) { var i = IDX[name]; return i === undefined ? -1 : i; }
  function lead(name) { var i = IDX[name]; return i === undefined ? 0 : DEFS[i].lead || 0; }
  function setVolume(v) { if (bus) bus.gain.setTargetAtTime(v, ctx.currentTime, 0.02); }
  function setGroup(g, v) { if (groups[g]) groups[g].gain.setTargetAtTime(v, ctx.currentTime, 0.02); }
  function buffer(i) { return BUF[i]; }

  api.init = init; api.play = play; api.id = id; api.lead = lead;
  api.setVolume = setVolume; api.setGroup = setGroup; api.buffer = buffer; api.noteHz = noteHz;
  return api;
})();
