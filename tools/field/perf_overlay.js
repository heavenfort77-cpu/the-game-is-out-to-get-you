// Field data on a real device (side session 2026-12-08): loaded in <head> of a COPY of index.html (tools/field/make.sh), never in
// the game itself. Times every game-loop frame (interval between frames + the game's own callback time) per screen, counts long
// animation frames where the browser has them, reads the GPU name, and saves one summary per visit to the artifact db (runs/<id>).
// Per-frame code: preallocated histograms, one cached rAF wrapper, no allocation.
(function () {
  'use strict';
  // CONFIG
  // build sha shown and saved with every run (make.sh writes it)
  var BUILD = '__BUILD__';
  // interval histogram: 0.5 ms bins up to 250 ms; longer gaps (tab hidden, app switch) counted apart, not as frames
  var IV_BIN = 0.5, IV_BINS = 500, GAP_MS = 250;
  // game callback CPU histogram: 0.05 ms bins up to 50 ms
  var CPU_BIN = 0.05, CPU_BINS = 1000;
  // how often the screen name is read (frames) and how often the summary is saved (ms)
  var KEY_EVERY = 15, SAVE_MS = 20000;
  // most screens tracked (front end modes + game states)
  var MAX_KEYS = 24;

  var names = [], ivH = [], cpuH = [], over20 = new Uint32Array(MAX_KEYS), over33 = new Uint32Array(MAX_KEYS);
  var gaps = new Uint32Array(MAX_KEYS), worstIv = new Float32Array(MAX_KEYS), worstCpu = new Float32Array(MAX_KEYS);
  var keyIdx = Object.create(null), cur = 0, lastTs = -1, nFrame = 0, calls = 0, maxCalls = 0;
  var loaf = { supported: false, count: 0, top: [] };
  var t0Page = performance.now(), runId = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  function keyFor(s) {
    var i = keyIdx[s];
    if (i !== undefined) return i;
    if (names.length >= MAX_KEYS) return MAX_KEYS - 1;
    i = names.length; names.push(s); keyIdx[s] = i;
    ivH.push(new Uint32Array(IV_BINS + 1)); cpuH.push(new Uint32Array(CPU_BINS + 1));
    return i;
  }
  keyFor('load');

  function readKey() {
    var g = window.__game;
    if (!g || !g.fe) return;
    var f = g.fe();
    var s = f.on && f.mode > 0 ? ['off', 'loading', 'splash', 'menu', 'options', 'credits', 'intro'][f.mode] || 'fe' : String(f.game);
    cur = keyFor(s);
    var x = g.glx;
    if (x && x.isGL && x.renderer && x.renderer.info) { calls = x.renderer.info.render.calls; if (calls > maxCalls) maxCalls = calls; }
  }

  var raf = window.requestAnimationFrame.bind(window), lastCb = null, lastWrap = null;
  function record(ts, cpu) {
    if (lastTs >= 0) {
      var iv = ts - lastTs;
      if (iv > GAP_MS) gaps[cur]++;
      else {
        ivH[cur][Math.min(IV_BINS, (iv / IV_BIN) | 0)]++;
        if (iv > 20) over20[cur]++;
        if (iv > 33.4) over33[cur]++;
        if (iv > worstIv[cur]) worstIv[cur] = iv;
      }
    }
    lastTs = ts;
    cpuH[cur][Math.min(CPU_BINS, (cpu / CPU_BIN) | 0)]++;
    if (cpu > worstCpu[cur]) worstCpu[cur] = cpu;
    if (++nFrame % KEY_EVERY === 0) readKey();
  }
  window.requestAnimationFrame = function (cb) {
    if (cb.name !== 'frame') return raf(cb);
    if (cb !== lastCb) {
      lastCb = cb;
      lastWrap = function (ts) { var a = performance.now(); cb(ts); record(ts, performance.now() - a); };
    }
    return raf(lastWrap);
  };
  document.addEventListener('visibilitychange', function () { lastTs = -1; if (document.hidden) save(); });

  try {
    if (PerformanceObserver.supportedEntryTypes && PerformanceObserver.supportedEntryTypes.indexOf('long-animation-frame') >= 0) {
      loaf.supported = true;
      new PerformanceObserver(function (list) {
        list.getEntries().forEach(function (e) {
          loaf.count++;
          var sc = (e.scripts || []).slice().sort(function (a, b) { return b.duration - a.duration; }).slice(0, 2).map(function (s) {
            return (s.sourceFunctionName || s.invoker || '?') + ' ' + Math.round(s.duration) + 'ms';
          });
          loaf.top.push({ ms: Math.round(e.duration), block: Math.round(e.blockingDuration || 0), at: Math.round(e.startTime / 1000) + 's', screen: names[cur], scripts: sc });
          loaf.top.sort(function (a, b) { return b.ms - a.ms; });
          if (loaf.top.length > 6) loaf.top.length = 6;
        });
      }).observe({ type: 'long-animation-frame', buffered: true });
    }
  } catch (e) { loaf.supported = false; }

  function pct(h, bin, n, p) {
    var want = Math.ceil(n * p), c = 0;
    for (var i = 0; i < h.length; i++) { c += h[i]; if (c >= want) return Math.round((i + 0.5) * bin * 100) / 100; }
    return null;
  }
  function gpuName() {
    try {
      var g = window.__game, x = g && g.glx;
      if (!x || !x.isGL || !x.renderer) return 'Canvas2D (no WebGL2 or fallback)';
      var gl = x.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
      return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    } catch (e) { return 'unknown'; }
  }
  function summary() {
    var sc = {};
    for (var k = 0; k < names.length; k++) {
      var n = 0, m = 0, h = ivH[k];
      for (var i = 0; i < h.length; i++) n += h[i];
      for (i = 0; i < cpuH[k].length; i++) m += cpuH[k][i];
      if (!n && !m) continue;
      sc[names[k]] = {
        frames: n, gaps: gaps[k], over20ms: over20[k], over33ms: over33[k],
        interval_ms: { p50: pct(h, IV_BIN, n, 0.5), p95: pct(h, IV_BIN, n, 0.95), p99: pct(h, IV_BIN, n, 0.99), worst: Math.round(worstIv[k] * 10) / 10 },
        game_cpu_ms: { p50: pct(cpuH[k], CPU_BIN, m, 0.5), p95: pct(cpuH[k], CPU_BIN, m, 0.95), worst: Math.round(worstCpu[k] * 100) / 100 }
      };
    }
    var g = window.__game, cap = g && g.frameCap ? g.frameCap() : null;
    return {
      build: BUILD, run: runId, started: new Date(Date.now() - (performance.now() - t0Page)).toString().slice(0, 24),
      seconds: Math.round((performance.now() - t0Page) / 1000), ua: navigator.userAgent, dpr: window.devicePixelRatio,
      screen: screen.width + 'x' + screen.height, viewport: innerWidth + 'x' + innerHeight, gpu: gpuName(),
      frameCap: cap, maxDrawCalls: maxCalls, gameError: g && g.getError ? g.getError().slice(0, 300) : '', screens: sc, loaf: loaf
    };
  }
  window.__perfField = { summary: summary };

  // saving: one doc per visit, one write in flight at a time
  var db = null, saving = false, lastSaved = '';
  function setStatus(t) { var e = document.getElementById('pf-status'); if (e) e.textContent = t; }
  function save() {
    if (!db || saving) return;
    var s = summary(), j = JSON.stringify(s);
    if (j === lastSaved) return;
    saving = true;
    db.doc('runs/' + runId).set(s).then(function () { lastSaved = j; setStatus('saved ' + s.seconds + ' s'); },
      function (e) { setStatus('save failed: ' + (e && e.message || e)); }).then(function () { saving = false; });
  }
  try {
    if (window.claude && window.claude.use) {
      window.claude.use('db').then(function (d) { db = d; if (!d) setStatus('not saving (no db): use Copy'); else { setStatus('saving'); save(); } },
        function () { setStatus('not saving: use Copy'); });
    }
  } catch (e) { db = null; }
  setInterval(save, SAVE_MS);
  window.addEventListener('pagehide', save);

  // panel: a small button; taps on it never reach the game
  function ui() {
    var css = document.createElement('style');
    css.textContent = '#pf-b{position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:99;min-width:56px;height:30px;font:12px system-ui;' +
      'background:rgba(0,0,0,.45);color:#fff;border:1px solid rgba(255,255,255,.35);border-radius:0 0 8px 8px}' +
      '#pf-p{position:fixed;inset:34px 8px auto 8px;max-height:75vh;overflow:auto;z-index:99;background:rgba(10,10,14,.92);color:#eee;' +
      'font:12px/1.4 ui-monospace,monospace;padding:10px;border-radius:8px;display:none;white-space:pre-wrap}' +
      '#pf-p button{font:13px system-ui;min-height:44px;margin:0 8px 8px 0;padding:0 14px}';
    document.head.appendChild(css);
    var b = document.createElement('button'); b.id = 'pf-b'; b.textContent = 'perf';
    var p = document.createElement('div'); p.id = 'pf-p';
    p.innerHTML = '<button id="pf-c">Copy</button><button id="pf-s">Save now</button><span id="pf-status"></span>' +
      '<textarea id="pf-t" readonly style="display:block;width:100%;height:50vh;font:11px ui-monospace,monospace;user-select:text;-webkit-user-select:text"></textarea>';
    p.querySelector('#pf-status').textContent = db ? 'saving' : (window.claude && window.claude.use ? 'starting' : 'not saved here: tap Copy, paste it in the chat');
    function stop(e) { e.stopPropagation(); }
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'click', 'keydown'].forEach(function (t) {
      b.addEventListener(t, stop); p.addEventListener(t, stop);
    });
    b.addEventListener('click', function () {
      var on = p.style.display !== 'block'; p.style.display = on ? 'block' : 'none';
      if (on) document.getElementById('pf-t').value = JSON.stringify(summary());
    });
    document.body.appendChild(b); document.body.appendChild(p);
    document.getElementById('pf-s').addEventListener('click', function () { lastSaved = ''; save(); });
    document.getElementById('pf-c').addEventListener('click', function () {
      // itch runs the game in an iframe that may refuse the clipboard API: select the text box and use execCommand first
      var ta = document.getElementById('pf-t'), ok = false;
      ta.value = JSON.stringify(summary()); ta.focus(); ta.select(); ta.setSelectionRange(0, ta.value.length);
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      if (ok) { setStatus('copied: paste it in the chat'); return; }
      try { navigator.clipboard.writeText(ta.value).then(function () { setStatus('copied: paste it in the chat'); },
        function () { setStatus('copy refused: the text is selected, long-press it to copy'); }); }
      catch (e) { setStatus('copy refused: the text is selected, long-press it to copy'); }
    });
  }
  if (document.body) ui(); else document.addEventListener('DOMContentLoaded', ui);
})();
