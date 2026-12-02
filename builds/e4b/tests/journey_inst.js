// E4c0 audit instrumentation (read-only: wraps browser APIs, never touches game code). Config in window.__E4C0 set before this runs.
(() => {
  const P = window.__E4C0 || {};
  const COUNT = P.mode === 'count';
  const R = window.__rec = { frames: [], events: [], longs: [], loaf: [], marks: [], scenes: {}, sceneNames: [], first: [], created: { canvas: 0, image: 0, imgdata: 0 }, steps: 0, logicMs: 0, snap: null };
  const pnow = () => performance.now();
  function ev(what) { R.events.push([pnow(), what]); if (R.events.length > 4000) R.events.splice(0, 1000); }
  window.__mark = function (name) { R.marks.push([pnow(), name, R.frames.length]); };
  // ---- creation counters ----
  const oCreate = Document.prototype.createElement;
  let canvasN = 0;
  Document.prototype.createElement = function (tag) {
    const el = oCreate.apply(this, arguments);
    if (String(tag).toLowerCase() === 'canvas') { el.__n = ++canvasN; R.created.canvas++; if (cur) cur.canv++; ev('new canvas #' + el.__n); }
    return el;
  };
  const OImage = window.Image;
  window.Image = function (w, h) { const im = new OImage(w, h); R.created.image++; if (cur) cur.img++; ev('new Image'); return im; };
  window.Image.prototype = OImage.prototype;
  const C2 = CanvasRenderingContext2D.prototype;
  function isMain(ctx) { return ctx.canvas && ctx.canvas.id === 'c'; }
  function srcName(s) {
    if (s instanceof HTMLImageElement) return (s.src || '').split('/').pop();
    if (s instanceof HTMLCanvasElement) return 'canvas#' + (s.__n || (s.id || '?')) + '(' + s.width + 'x' + s.height + ')';
    return String(s && s.constructor && s.constructor.name);
  }
  const seenMain = new WeakSet();
  let cur = null, lastSrc = null;
  function nc() { return { dI: 0, fR: 0, fT: 0, mT: 0, st: 0, sr: 0, sT: 0, sw: 0, oth: 0, odI: 0, ofR: 0, ofT: 0, ost: 0, ooth: 0, canv: 0, img: 0, imgd: 0, red: 0, sigs: COUNT ? [] : null, hash: 5381 }; }
  function h(s) { let x = cur.hash; for (let i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) | 0; cur.hash = x; }
  function sig(s) { if (!COUNT || !cur) return; cur.sigs.push(s); h(s); }
  const oDI = C2.drawImage;
  C2.drawImage = function (s) {
    if (isMain(this)) {
      if (!seenMain.has(s)) { seenMain.add(s); const n = srcName(s); R.first.push([pnow(), n, R.frames.length]); ev('first draw ' + n); }
      if (cur) {
        cur.dI++; if (lastSrc !== s) { cur.sw++; lastSrc = s; }
        if (COUNT) { let n = s.__sn; if (!n) { n = srcName(s); try { s.__sn = n; } catch (e) {} } sig('dI|' + n + '|' + Array.prototype.slice.call(arguments, 1).map(Math.round).join(',')); }
      }
    } else if (cur) cur.odI++;
    return oDI.apply(this, arguments);
  };
  if (COUNT) {
    const wrapM = (name, key, okey, sigf) => {
      const o = C2[name];
      C2[name] = function () {
        if (cur) { if (isMain(this)) { cur[key]++; if (sigf) sig(sigf(this, arguments)); } else cur[okey]++; }
        return o.apply(this, arguments);
      };
    };
    wrapM('fillRect', 'fR', 'ofR', (c, a) => 'fR|' + c.fillStyle + '|' + [a[0], a[1], a[2], a[3]].map(Math.round).join(','));
    wrapM('fillText', 'fT', 'ofT', (c, a) => 'fT|' + a[0] + '|' + Math.round(a[1]) + ',' + Math.round(a[2]) + '|' + c.fillStyle);
    wrapM('measureText', 'mT', 'ooth', null);
    wrapM('save', 'sr', 'ooth', null);
    wrapM('restore', 'sr', 'ooth', null);
    wrapM('setTransform', 'sT', 'ooth', null);
    ['strokeRect', 'clearRect', 'beginPath', 'fill', 'stroke', 'arc', 'rect', 'putImageData', 'translate', 'scale', 'rotate'].forEach((n) => wrapM(n, 'oth', 'ooth', null));
    const PROPS = ['fillStyle', 'font', 'globalAlpha', 'filter', 'imageSmoothingEnabled', 'textAlign', 'textBaseline', 'globalCompositeOperation', 'strokeStyle'];
    R.stKinds = {};
    for (const p of PROPS) {
      const d = Object.getOwnPropertyDescriptor(C2, p);
      if (!d || !d.set) continue;
      Object.defineProperty(C2, p, {
        configurable: true, get: d.get,
        set: function (v) {
          if (cur) {
            if (isMain(this)) { cur.st++; R.stKinds[p] = (R.stKinds[p] || 0) + 1; if (d.get.call(this) === v) cur.red++; } else cur.ost++;
          }
          d.set.call(this, v);
        }
      });
    }
  }
  for (const n of ['getImageData', 'createImageData']) {
    const o = C2[n];
    C2[n] = function () { R.created.imgdata++; if (cur) cur.imgd++; ev(n); return o.apply(this, arguments); };
  }
  // ---- long animation frames ----
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (e.duration > 50) {
        const sc = (e.scripts || []).slice().sort((a, b) => b.duration - a.duration).slice(0, 3).map((s) => (s.invoker || s.name) + ' ' + Math.round(s.duration) + 'ms');
        R.loaf.push([Math.round(e.startTime), Math.round(e.duration), Math.round(e.blockingDuration || 0), Math.round(e.renderStart ? e.startTime + e.duration - e.renderStart : 0), sc.join('; ')]);
      }
    }).observe({ type: 'long-animation-frame', buffered: true });
  } catch (e) { R.loafErr = String(e); }
  // ---- scene label ----
  let lastScene = '', lastVer = -1, lastOn = 0, lastHeap = 0, patched = false;
  function scene() {
    const g = window.__game;
    if (!g) return 'boot';
    const G = g.core.G;
    let s = G.state;
    if (s === 'room' || s === 'test') s += ':' + g.core.room.kind;
    if (s === 'card') s += ':' + G.cardNext;
    if (G.paused) s += ':paused';
    return s;
  }
  function sceneIdx(s) { let i = R.sceneNames.indexOf(s); if (i < 0) { i = R.sceneNames.length; R.sceneNames.push(s); } return i; }
  function patchCore() {
    const g = window.__game; if (!g || patched) return;
    patched = true;
    const core = g.core, ou = core.update;
    let n = 0;
    core.update = function (dt) {
      if (window.__bot && window.__botOn && (core.G.state === 'room' || (window.__botAll))) window.__bot(dt);
      const t0 = pnow(); ou(dt); R.logicMs += pnow() - t0; R.steps++;
      n++;
      if (P.snapAt && n === P.snapAt) R.snap = window.__snapshot();
    };
  }
  // ---- rAF wrapper: one game frame per vsync, or every 2nd vsync (P.skip), or pumped by hand (P.manual) ----
  const oRAF = window.requestAnimationFrame.bind(window);
  let pending = null, vs = 0, prevTs = 0;
  window.requestAnimationFrame = function (cb) { pending = cb; if (!P.manual) oRAF(tick); return 1; };
  function tick(ts) {
    vs++;
    if ((P.skip && (vs & 1)) || window.__freeze) { oRAF(tick); return; }
    const cb = pending; pending = null;
    if (cb) runFrame(cb, ts);
  }
  window.__pump = function (ts) { const cb = pending; pending = null; if (cb) runFrame(cb, ts); };
  function runFrame(cb, ts) {
    patchCore();
    cur = nc(); lastSrc = null;
    const st0 = R.steps, lm0 = R.logicMs;
    const t0 = pnow();
    cb(ts);
    const t1 = pnow();
    const s = scene();
    if (s !== lastScene) { ev('scene ' + lastScene + ' -> ' + s); lastScene = s; }
    const g = window.__game;
    if (g) {
      const rv = g.core.room.version; if (rv !== lastVer) { ev('room.version ' + rv); lastVer = rv; }
      let on = 0; const en = g.core.enemies; for (let i = 0; i < en.length; i++) if (en[i].on) on++;
      if (on > lastOn) ev('spawn enemies ' + lastOn + '->' + on); lastOn = on;
    }
    const heap = performance.memory ? performance.memory.usedJSHeapSize / 1048576 : 0;
    if (lastHeap - heap > 0.5) ev('GC heap ' + lastHeap.toFixed(1) + '->' + heap.toFixed(1) + 'MB');
    lastHeap = heap;
    const si = sceneIdx(s), gap = prevTs ? ts - prevTs : 0;
    R.frames.push([Math.round(ts * 10) / 10, Math.round((t1 - t0) * 100) / 100, Math.round((R.logicMs - lm0) * 100) / 100, R.steps - st0, si,
      cur.dI, cur.fR, cur.fT, cur.mT, cur.st, cur.red, cur.sr, cur.sT, cur.sw, cur.oth, cur.odI + cur.ofR + cur.ofT + cur.ost + cur.ooth, cur.canv, cur.img, cur.imgd, Math.round(heap * 10) / 10, cur.hash]);
    if (gap > 50 || t1 - t0 > 50) {
      const lo = t0 - 200 - (gap > 50 ? gap : 0);
      R.longs.push([Math.round(ts), Math.round(gap), Math.round(t1 - t0), s, R.events.filter((e) => e[0] >= lo && e[0] <= t1).map((e) => Math.round(e[0] - t0) + 'ms ' + e[1]).slice(-12)]);
    }
    prevTs = ts;
    if (COUNT) {
      let S = R.scenes[s]; if (!S) S = R.scenes[s] = { frames: 0, same: 0, lastHash: 0, sigs: new Map() };
      S.frames++; if (cur.hash === S.lastHash) S.same++; S.lastHash = cur.hash;
      const seen = new Set();
      for (const x of cur.sigs) { if (seen.has(x)) continue; seen.add(x); if (S.sigs.size < 20000 || S.sigs.has(x)) S.sigs.set(x, (S.sigs.get(x) || 0) + 1); }
    }
    cur = null;
  }
  window.__export = function () {
    const sc = {};
    for (const k in R.scenes) {
      const S = R.scenes[k], top = [];
      for (const [x, n] of S.sigs) if (n >= S.frames * 0.95 && S.frames >= 10) top.push([x, n]);
      sc[k] = { frames: S.frames, sameAsPrev: S.same, staticOps: top.slice(0, 60), nStatic: top.length };
    }
    return { frames: R.frames, events: R.events.slice(-50), longs: R.longs, loaf: R.loaf, loafErr: R.loafErr, marks: R.marks, scenes: sc, sceneNames: R.sceneNames, first: R.first, created: R.created, stKinds: R.stKinds, snap: R.snap, steps: R.steps };
  };
})();
