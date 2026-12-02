// Unused-render audit (read-only: wraps canvas APIs, never touches game code). Every non-main canvas paint opens or extends a "version"
// of that canvas's content; a version is shown when its canvas is blitted onto the main canvas (id "c"), directly or through other
// canvases it was drawn into. A full-cover paint (opaque fillRect, clearRect or an opaque canvas blit over the whole canvas, or a size
// assignment) ends the chain of versions on that canvas. Result per canvas: versions shown within 120 frames, shown later, overwritten
// before shown, never shown, read back (getImageData / createPattern / toDataURL), with the canvas API ms of each class.
(() => {
  const LATE = 120;
  const A = window.__aud = { cv: {}, mainBlits: 0, mainOther: 0, end: null };
  const pnow = performance.now.bind(performance);
  const fr = () => (window.__game ? window.__game.stats.frames : -1);
  let nId = 0;
  function reg(c, st) {
    const id = ++nId;
    const r = { id, st: st || [], w: c.width, h: c.height, chain: [], paints: 0, cost: 0,
      cls: { ok: [0, 0], late: [0, 0], over: [0, 0], never: [0, 0], read: [0, 0] }, waste: [], ex: { over: [], never: [], late: [] } };
    A.cv[id] = r; c.__aid = id; return r;
  }
  function stackNow() { return (new Error().stack || '').split('\n').filter((l) => /\.html:\d+:\d+/.test(l)).slice(0, 3).map((l) => { const m = l.match(/:(\d+):(\d+)\)?\s*$/); return m ? m[1] + ':' + m[2] : l.trim().slice(0, 60); }); }
  const oCreate = Document.prototype.createElement;
  Document.prototype.createElement = function (tag) { const el = oCreate.apply(this, arguments); if (String(tag).toLowerCase() === 'canvas') reg(el, stackNow()); return el; };
  const rec = (c) => (c.__aid ? A.cv[c.__aid] : reg(c, ['unregistered']));
  // finalise one version (it can no longer be shown: covered, or the run ended)
  function fin(r, v, endF) {
    let k;
    if (v.read && v.shown < 0) k = 'read';
    else if (v.shown >= 0) k = v.shown - v.fl > LATE ? 'late' : 'ok';
    else if (endF !== undefined) k = endF - v.fl > LATE ? 'never' : 'ok';
    else k = 'over';
    r.cls[k][0]++; r.cls[k][1] += v.cost;
    if (r.ex[k] && r.ex[k].length < 6) r.ex[k].push([v.f0, v.fl, v.shown, +v.cost.toFixed(3), v.ops, v.st]);
    // E4e3 check: wasted versions outside the title (render_audit_checks.js)
    if ((k === 'over' || k === 'never' || k === 'late') && !/^title/.test(v.st)) r.waste.push([k, v.f0, v.st, +v.cost.toFixed(3)]);
  }
  function cover(r) { for (const v of r.chain) fin(r, v); r.chain = []; }
  function cur(r, f) {
    let v = r.chain[r.chain.length - 1];
    // a version already shown gets a new delta version for later paints (its own shown flag); paints while unshown merge (sliced refreshes)
    if (!v || v.shown >= 0 || v.read) {
      // shown or read versions are decided: finalise and drop them, keep the unshown ones on the chain
      if (v) { const keep = []; for (const q of r.chain) { if (q.shown >= 0 || q.read) fin(r, q); else keep.push(q); } r.chain = keep; }
      v = { f0: f, fl: f, ops: 0, cost: 0, shown: -1, read: false, parts: [], opaque: false, st: G() }; r.chain.push(v); }
    return v;
  }
  function G() { const g = window.__game; if (!g) return 'load'; const s = g.core.G.state; return s + (g.core.G.scene >= 0 ? ':scene' : '') + (g.fe && g.fe().mode ? ':fe' + g.fe().mode : ''); }
  function show(v, f) { if (v.shown >= 0) return; v.shown = f; for (const p of v.parts) for (const q of p) show(q, f); }
  function opaqueStyle(s) { if (typeof s !== 'string') return false; if (/^rgba|hsla/.test(s)) return /,\s*1(\.0*)?\)$/.test(s); if (/^#[0-9a-f]{8}$/i.test(s)) return /ff$/i.test(s); return true; }
  function covers(ctx, x, y, w, h) {
    const c = ctx.canvas; if (!(x <= 0 && y <= 0)) return false;
    const t = ctx.getTransform(); if (t.b || t.c) return false;
    const X = t.a * x + t.e, Y = t.d * y + t.f;
    return X <= 0 && Y <= 0 && X + t.a * w >= c.width && Y + t.d * h >= c.height;
  }
  const C2 = CanvasRenderingContext2D.prototype;
  const oDI = C2.drawImage;
  C2.drawImage = function (s) {
    const c = this.canvas;
    if (c.id === 'c') { if (s && s.__aid) { A.mainBlits++; const r = A.cv[s.__aid]; const f = fr(); for (const v of r.chain) show(v, f); } else A.mainOther++; return oDI.apply(this, arguments); }
    const t0 = pnow(); const out = oDI.apply(this, arguments); const dt = pnow() - t0;
    const r = rec(c), f = fr(), n = arguments.length;
    let x, y, w, h;
    if (n >= 9) { x = arguments[5]; y = arguments[6]; w = arguments[7]; h = arguments[8]; } else if (n >= 5) { x = arguments[1]; y = arguments[2]; w = arguments[3]; h = arguments[4]; } else { x = arguments[1]; y = arguments[2]; w = s.width; h = s.height; }
    const src = s && s.__aid ? A.cv[s.__aid] : null;
    const srcOpaque = !!(src && src.chain.length && src.chain[0].opaque);
    if (srcOpaque && this.globalAlpha === 1 && this.globalCompositeOperation === 'source-over' && covers(this, x, y, w, h)) cover(r);
    const v = cur(r, f); v.ops++; v.cost += dt; v.fl = f; r.paints++; r.cost += dt;
    if (r.chain.length === 1 && v.ops === 1 && srcOpaque) v.opaque = true;
    if (src && src.chain.length) v.parts.push(src.chain.slice());
    return out;
  };
  for (const m of ['fillRect', 'clearRect', 'putImageData', 'fillText', 'strokeRect', 'strokeText', 'fill', 'stroke']) {
    const o = C2[m];
    C2[m] = function () {
      const c = this.canvas;
      if (c.id === 'c') return o.apply(this, arguments);
      const t0 = pnow(); const out = o.apply(this, arguments); const dt = pnow() - t0;
      const r = rec(c), f = fr();
      let cov = false, op = false;
      if (m === 'clearRect') cov = covers(this, arguments[0], arguments[1], arguments[2], arguments[3]);
      else if (m === 'fillRect') { op = this.globalAlpha === 1 && this.globalCompositeOperation === 'source-over' && opaqueStyle(this.fillStyle); cov = op && covers(this, arguments[0], arguments[1], arguments[2], arguments[3]); }
      else if (m === 'putImageData') { const im = arguments[0]; cov = arguments[1] <= 0 && arguments[2] <= 0 && im.width >= c.width && im.height >= c.height; }
      if (cov) cover(r);
      const v = cur(r, f); v.ops++; v.cost += dt; v.fl = f; r.paints++; r.cost += dt;
      if (cov && m === 'fillRect' && v.ops === 1) v.opaque = true;
      return out;
    };
  }
  // read-backs count as a use of the content
  const markRead = (c) => { if (!c || c.id === 'c') return; const r = rec(c); for (const v of r.chain) v.read = true; };
  const oGID = C2.getImageData; C2.getImageData = function () { markRead(this.canvas); return oGID.apply(this, arguments); };
  const oCP = C2.createPattern; C2.createPattern = function (s) { markRead(s); return oCP.apply(this, arguments); };
  const oTD = HTMLCanvasElement.prototype.toDataURL; HTMLCanvasElement.prototype.toDataURL = function () { markRead(this); return oTD.apply(this, arguments); };
  // a size assignment clears the canvas
  for (const p of ['width', 'height']) {
    const d = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, p);
    Object.defineProperty(HTMLCanvasElement.prototype, p, { configurable: true, get: d.get, set: function (v) { d.set.call(this, v); if (this.id !== 'c' && this.__aid) { const r = A.cv[this.__aid]; cover(r); r.w = this.width; r.h = this.height; } } });
  }
  window.__audEnd = function () {
    const f = fr(), out = [];
    for (const id in A.cv) { const r = A.cv[id]; for (const v of r.chain) fin(r, v, f); r.chain = []; r.w = r.w || 0;
      out.push({ id: r.id, st: r.st, size: r.w + 'x' + r.h, paints: r.paints, cost: +r.cost.toFixed(2), cls: Object.fromEntries(Object.entries(r.cls).map(([k, a]) => [k, [a[0], +a[1].toFixed(2)]])), ex: r.ex, waste: r.waste }); }
    return { frames: f, mainBlits: A.mainBlits, mainOther: A.mainOther, canvases: out };
  };
})();
