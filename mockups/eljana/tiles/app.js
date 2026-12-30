(() => {
'use strict';
const img = p => (window.IMGMAP && IMGMAP[p]) || p;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const M = window.Motion || null;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const io3 = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const out3 = t => 1 - Math.pow(1 - t, 3);
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const DPR = () => Math.min(2, window.devicePixelRatio || 1);
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };
const anim = (el, kf, o) => { if (RM || !M) return null; try { return M.animate(el, kf, o); } catch (e) { return null; } };
const EASE = [.22, 1, .36, 1];

/* ---------- surfaces: small mosaic for the fields, speckled clay and stone ---------- */
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); return `rgb(${[n >> 16, n >> 8 & 255, n & 255].map(v => clamp(Math.round(v * k), 0, 255)).join()})`; };
function fieldTile(hex, jit, grout) {           // 12 x 12 little tiles, repeats
  const s = 32, c = mk(s * 12, s * 12), x = c.getContext('2d');
  x.fillStyle = shade(hex, grout); x.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) {
    x.fillStyle = shade(hex, 1 + (hash(i + 3, j + 9) - .5) * jit); x.fillRect(i * s + 1, j * s + 1, s - 2, s - 2);
  }
  return c;
}
function clay(hex, seed, s = 128) {
  const c = mk(s, s), x = c.getContext('2d'); x.fillStyle = hex; x.fillRect(0, 0, s, s);
  for (let i = 0; i < 9; i++) {                 // uneven firing
    const px = hash(i, seed) * s, py = hash(seed, i + 5) * s, r = s * (.25 + hash(i, i + seed) * .4), g = x.createRadialGradient(px, py, 0, px, py, r);
    const d = hash(i + seed, 2) > .5; g.addColorStop(0, d ? 'rgba(50,14,4,.07)' : 'rgba(224,150,110,.09)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, s, s);
  }
  for (let i = 0; i < 420; i++) {
    x.fillStyle = hash(i, seed + 7) > .5 ? 'rgba(40,12,4,.16)' : 'rgba(255,205,175,.12)';
    const q = 1 + hash(i, 4) * 2; x.fillRect(hash(i, seed + 1) * s, hash(seed + 2, i) * s, q, q);
  }
  return c;
}
const F = { pool: fieldTile('#1fa6bf', .1, .93), night: fieldTile('#06262e', .22, .78), stone: fieldTile('#e4dfd5', .045, .955) };
const CLAY = ['#a24930', '#8f4a35', '#ab5236', '#96523d'].map((h, i) => clay(h, i + 1));
for (const k in F) root.style.setProperty('--fx-' + k, `url(${F[k].toDataURL()})`);
{ const c = mk(256, 256), x = c.getContext('2d'); for (let i = 0; i < 1500; i++) { x.fillStyle = hash(i, 7) > .5 ? 'rgba(20,10,4,.1)' : 'rgba(255,240,225,.12)'; const q = 1 + hash(i, 4) * 2; x.fillRect(hash(i, 1) * 256, hash(2, i) * 256, q, q); } root.style.setProperty('--grit', `url(${c.toDataURL()})`); }
CLAY.forEach((c, i) => root.style.setProperty('--t' + i, `url(${c.toDataURL('image/jpeg', .85)})`));

/* ---------- one ticker, sleeps when nothing moves ---------- */
const live = new Set(); let raf = 0;
const tick = now => { raf = 0; for (const o of [...live]) if (!o.frame(now)) live.delete(o); if (live.size) raf = requestAnimationFrame(tick); };
const wake = o => { live.add(o); if (!raf) raf = requestAnimationFrame(tick); };

const cache = {};
const load = src => cache[src] || (cache[src] = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = img(src); }));

/* photo cover-cropped into a w x h box, cut into tiles */
function cover(ctx, im, x, y, w, h, fx = .5, fy = .5) {
  const s = Math.max(w / im.naturalWidth, h / im.naturalHeight), sw = w / s, sh = h / s;
  ctx.drawImage(im, (im.naturalWidth - sw) * fx, (im.naturalHeight - sh) * fy, sw, sh, x, y, w, h);
}
function bevel(ctx, x, y, w, h, d) {
  ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(x, y, w, d); ctx.fillStyle = 'rgba(0,18,24,.22)'; ctx.fillRect(x, y + h - d, w, d);
}
/* a tile turning about its own middle: t 0..1, first half shows A, second half B */
function turn(ctx, A, B, x, y, w, h, t) {
  const src = t < .5 ? A : B; if (!src) return;
  const k = Math.abs(Math.cos(Math.PI * t)); if (k < .02) return;
  const s = 1 - Math.sin(Math.PI * t) * .1, dw = w * s, dh = h * k * s, dx = x + (w - dw) / 2, dy = y + (h - dh) / 2;
  ctx.drawImage(src, x, y, w, h, dx, dy, dw, dh);
  if (t > 0 && t < 1) { ctx.fillStyle = t < .5 ? `rgba(2,24,30,${(1 - k) * .55})` : `rgba(255,248,225,${(1 - k) * .5})`; ctx.fillRect(dx, dy, dw, dh); }
}

/* ---------- Mosaic: canvas grid whose tiles each hold a face ---------- */
class Mosaic {
  constructor(host, o) {
    this.host = host; this.o = o; this.cv = document.createElement('canvas'); this.cv.setAttribute('aria-hidden', 'true'); this.cx = this.cv.getContext('2d');
    this.face = -1; this.build();
  }
  build() {
    const r = this.host.getBoundingClientRect(), W = this.host.clientWidth || r.width, H = this.host.clientHeight || r.height, d = this.o.dpr || DPR(), g = this.o.grid(W, H);
    this.w = W; this.h = H; this.d = d; this.cols = g.cols; this.rows = g.rows; this.n = g.cols * g.rows;
    this.cv.width = Math.round(W * d); this.cv.height = Math.round(H * d);
    this.X = Array.from({ length: g.cols + 1 }, (_, i) => Math.round(this.cv.width * i / g.cols)); this.Y = Array.from({ length: g.rows + 1 }, (_, i) => Math.round(this.cv.height * i / g.rows));
    const gap = Math.max(1, Math.round((this.o.gap ?? 1) * d));
    this.faces = this.o.faces.map((f, fi) => {
      const c = mk(this.cv.width, this.cv.height), x = c.getContext('2d');
      if (typeof f === 'function') f(x, this, gap); else if (f) { cover(x, f, 0, 0, c.width, c.height, ...(this.o.focus?.[fi] || [])); }
      if (this.o.cut !== false) {
        for (let i = 0; i < this.n; i++) { const [a, b, w, h] = this.box(i); bevel(x, a + gap, b + gap, w - 2 * gap, h - 2 * gap, Math.max(1, d)); }
        for (let i = 0; i <= g.cols; i++) x.clearRect(this.X[i] - gap, 0, 2 * gap, c.height);
        for (let j = 0; j <= g.rows; j++) x.clearRect(0, this.Y[j] - gap, c.width, 2 * gap);
      }
      return c;
    });
    const f = this.face;
    this.a = new Int8Array(this.n).fill(f); this.b = new Int8Array(this.n).fill(f);
    this.t0 = new Float64Array(this.n); this.du = new Float32Array(this.n).fill(-1); this.back = new Float64Array(this.n);
    this.skip = new Uint8Array(this.n); for (let i = 0; i < this.n; i++) this.skip[i] = this.o.skip && this.o.skip(i % g.cols, i / g.cols | 0, g.cols, g.rows) ? 1 : 0;
    this.all();
  }
  box(i) { const c = i % this.cols, r = i / this.cols | 0; return [this.X[c], this.Y[r], this.X[c + 1] - this.X[c], this.Y[r + 1] - this.Y[r]]; }
  put(i, t) {
    if (this.skip[i]) return; const [x, y, w, h] = this.box(i); this.cx.clearRect(x, y, w, h);
    turn(this.cx, this.a[i] < 0 ? null : this.faces[this.a[i]], this.b[i] < 0 ? null : this.faces[this.b[i]], x, y, w, h, t);
  }
  all() { this.cx.clearRect(0, 0, this.cv.width, this.cv.height); for (let i = 0; i < this.n; i++) this.put(i, 1); }
  prog(i, now) { return this.du[i] < 0 ? 1 : clamp((now - this.t0[i]) / this.du[i]); }
  flip(i, to, delay = 0, dur = 520) {
    if (this.b[i] === to) return; const now = performance.now(), t = this.prog(i, now);
    if (t >= 1) { this.a[i] = this.b[i]; this.t0[i] = now + delay; }
    else { const e = t <= 0 ? 0 : t; if (e < .5) this.t0[i] = now - e * dur; else { this.a[i] = this.b[i]; this.t0[i] = now - (1 - e) * dur; } }
    this.b[i] = to; this.du[i] = dur; wake(this);
  }
  wave(to, { from = [0, 0], step = 46, dur = 560, jitter = 60 } = {}) {
    this.face = to; this.back.fill(0);
    if (RM) { this.a.fill(to); this.b.fill(to); this.du.fill(-1); this.all(); return; }
    for (let i = 0; i < this.n; i++) { const c = i % this.cols, r = i / this.cols | 0; this.flip(i, to, Math.hypot(c - from[0], r - from[1]) * step + hash(c, r) * jitter, dur); }
  }
  at(cx, cy) { const r = this.host.getBoundingClientRect(), c = Math.floor((cx - r.left) / r.width * this.cols), y = Math.floor((cy - r.top) / r.height * this.rows); return c < 0 || y < 0 || c >= this.cols || y >= this.rows ? -1 : y * this.cols + c; }
  frame(now) {
    let busy = false;
    for (let i = 0; i < this.n; i++) {
      if (this.back[i]) { if (now >= this.back[i]) { this.back[i] = 0; this.flip(i, this.face); } else busy = true; }
      if (this.du[i] < 0) continue;
      const t = this.prog(i, now); this.put(i, io3(t)); if (t >= 1) this.du[i] = -1; else busy = true;
    }
    if (!busy && this.done) { const d = this.done; this.done = null; d(); return true; }
    return busy;
  }
}
const mosaics = [];
const near = (el, fn, margin = '500px 0px') => { const o = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { o.disconnect(); fn(); } }, { rootMargin: margin }); o.observe(el); };
const seen = (el, fn, amount = .3) => { const o = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { o.disconnect(); fn(); } }, { threshold: amount }); o.observe(el); };
const narrow = () => matchMedia('(max-width:820px),(max-aspect-ratio:19/20)').matches;
const pageW = () => root.clientWidth;                 // without the scrollbar, so the grid really ends at the page edge
const G = () => narrow() ? pageW() / 10 : Math.min(pageW() / 20, 96);
/* one small tile is G/3: put blocks and section ends on the grout lines */
const SECT = $$('.walk,.stays,.more,.ask,.find');
function grid() {
  const g = G(), t = g / 3, up = v => { const k = v / t; return Math.abs(k - Math.round(k)) * t < .3 ? 0 : (Math.ceil(k) - k) * t; };
  const set = (e, k, v) => { v = v.toFixed(2) + 'px'; if (e.style.getPropertyValue(k) !== v) e.style.setProperty(k, v); };
  set(root, '--g', g); set(root, '--bx', narrow() ? 0 : (pageW() - 20 * g) / 2);
  if (!narrow()) $$('.stay').forEach(e => e.style.removeProperty('--sb'));
  for (const s of narrow() ? SECT.flatMap(s => s.matches('.stays') ? $$('.stay', s) : s) : SECT) {
    for (const e of $$('.spot,.wall,.req,.letters', s)) set(e, '--sn', up(e.getBoundingClientRect().top - s.getBoundingClientRect().top));
    set(s, '--sb', up(s.getBoundingClientRect().height - (parseFloat(s.style.getPropertyValue('--sb')) || 0)));
  }
}
root.style.setProperty('--g', G() + 'px');
const byG = (k = 1) => (W, H) => { const g = G() * k; return { cols: Math.max(1, Math.round(W / g)), rows: Math.max(1, Math.round(H / g)) }; };

/* ---------- hero ---------- */
const sign = $('.sign'), WORDS = ['SWIMTILLDARK', 'STAYTILLNOON'];
function letters(host) {
  return [...WORDS[0]].map((ch, i) => {
    const s = document.createElement('span'); s.className = 'lt'; s.setAttribute('aria-hidden', 'true');
    s.innerHTML = `<i><b>${ch}</b><b>${WORDS[1][i]}</b></i>`; host.append(s); return s.firstChild;
  });
}
class Hero {
  constructor(stage, fixed) {
    this.stage = stage; this.fixed = fixed; this.cv = $('.hero-cv', stage); this.cx = this.cv.getContext('2d'); this.lt = letters($('.sign', stage));
    this.p = this.goal = fixed || 0; this.poke = new Map(); this.ims = []; this.intro = null; this.layout();
    Promise.allSettled([load('../img/pool-day.webp'), load('../img/pool-night.webp')]).then(r => {
      this.ims = r.map(x => x.status === 'fulfilled' ? x.value : null); this.scenes();
      if (!RM && this.p < .02 && this.ims[0]) { this.intro = performance.now(); wake(this); } else this.draw(true);
    });
  }
  layout() {
    const W = this.stage.clientWidth, H = this.stage.clientHeight, tall = narrow() && W / H < .95; this.W = W; this.H = H;
    const u = tall ? Math.min(W / 10, H / 16.6) : Math.min(W / 20, H / 11.6); this.u = u; this.cols = Math.ceil(W / u - .01); this.rows = Math.ceil(H / u - .01);
    const short = !tall && u < 46; this.stage.classList.toggle('short', short);
    let hx, hy;
    if (tall) { const need = 206 / u; hx = Math.max(.5, (W / u - 8) / 2) < 1.2 ? 1 : 1; hy = Math.max(2, Math.floor(H / u - 6 - need)); this.reg = [0, 0, this.cols, hy + 3]; }
    else { hx = 1; hy = short ? 5 / 3 : Math.max(1, Math.min(2, Math.floor(H / u - 6 - 3.4))); this.reg = [5, 0, this.cols - 5, Math.max(8, this.rows - (short ? 3 : 1))]; }
    this.hx = hx; this.hy = hy;
    this.stage.style.setProperty('--u', u + 'px'); this.stage.style.setProperty('--hx', hx * u + 'px'); this.stage.style.setProperty('--hy', hy * u + 'px'); this.stage.style.setProperty('--ly', (hy + 6) * u + 'px');
    const d = DPR(); this.d = d; this.cv.width = Math.round(W * d); this.cv.height = Math.round(H * d); this.tall = tall;
    this.X = i => Math.round(i * u * d);
    const n = this.cols * this.rows; this.order = new Float32Array(n); this.last = new Float32Array(n).fill(-9); this.has = new Uint8Array(n);
    const span = this.cols + this.rows * .8;
    for (let i = 0; i < n; i++) { const c = i % this.cols, r = i / this.cols | 0; this.order[i] = ((this.cols - c) + r * .8) / span * .78 + hash(c, r) * .08; if (c >= hx && c < hx + 8.4 && r >= hy + 5.5) this.order[i] = .5 + hash(c, r) * .03;   // under the lead text everything turns at once, with the text
      this.has[i] = this.photo(c, r); }
    this.scenes(); this.seat();
  }
  seat() {                                       // name tag and button cover whole tiles too
    const u = this.u, t = u / 3, b = $('.lead .tile-btn', this.stage), n = $('.name'); if (!b) return;
    n.style.cssText = '';
    if (!narrow()) n.style.cssText = `margin-left:${u}px;padding:0;justify-content:center;min-height:0;width:${Math.ceil((n.offsetWidth - .5) / t) * t}px;height:${Math.ceil(47 / t) * t}px`;
    b.style.cssText = ''; if (this.stage.classList.contains('short')) return;
    const w = Math.min(8 * u, Math.ceil((b.offsetWidth + 11.5) / t) * t), h = Math.round((b.offsetHeight + 12) / t) * t, y = b.offsetTop - 6, m = Math.ceil(y / t - .05) * t - y;
    b.style.cssText = `padding:0;width:${w - 12}px;min-height:0;height:${h - 12}px;margin-top:${m}px`;
  }
  photo(c, r) {                                  // which squares carry the photo: ragged where it meets the water
    const [x, y, w, h] = this.reg; if (c < x || r < y || c >= x + w || r >= y + h) return 0;
    if (this.stage.classList.contains('short') && r + 1 > this.hy + 6) return 0;
    const q = hash(c + 11, r + 4), b = y + h - 1 - r;
    if (b === 0 && q < .62) return 0; if (b === 1 && q < .22) return 0;
    if (!this.tall) { const l = c - x; if (l === 0 && q < .55) return 0; if (l === 1 && q < .25) return 0; if (r > this.hy + 5 && c < this.hx + 8) return 0; }
    else if (r >= this.hy && b === 0) return 0;
    return 1;
  }
  scenes() {
    const d = this.d, u = this.u, W = this.cv.width, H = this.cv.height, gap = Math.max(1, Math.round(d * .75));
    this.sc = ['pool', 'night'].map((f, k) => {
      const c = mk(W, H), x = c.getContext('2d'), pat = x.createPattern(F[f], 'repeat'); const s = u * d * 4 / F[f].width;
      x.save(); x.scale(s, s); x.fillStyle = pat; x.fillRect(0, 0, W / s, H / s); x.restore();
      const im = this.ims[k]; if (im) {
        const [rx, ry, rw, rh] = this.reg, px = this.X(rx), py = this.X(ry), pw = this.X(rx + rw) - px, ph = this.X(ry + rh) - py, t = mk(pw, ph);
        cover(t.getContext('2d'), im, 0, 0, pw, ph, k ? .5 : (this.tall ? .3 : .25), k ? .6 : .6);
        for (let i = 0; i < this.has.length; i++) if (this.has[i]) {
          const X = this.X(i % this.cols), Y = this.X(i / this.cols | 0), w = this.X(i % this.cols + 1) - X, h = this.X((i / this.cols | 0) + 1) - Y;
          x.fillStyle = k ? '#031a20' : '#137f95'; x.fillRect(X, Y, w, h);
          x.drawImage(t, X - px + gap, Y - py + gap, w - 2 * gap, h - 2 * gap, X + gap, Y + gap, w - 2 * gap, h - 2 * gap); bevel(x, X + gap, Y + gap, w - 2 * gap, h - 2 * gap, d);
        }
      }
      return c;
    });
    this.last.fill(-9);
  }
  val(i, now) {
    const q = clamp((this.p * 1.16 - this.order[i]) / .16); let t = io3(q); const s = this.poke.get(i);
    if (s !== undefined && now) { const e = now - s; if (e > 1500) this.poke.delete(i); else { const k = e < 0 ? 0 : e < 420 ? io3(e / 420) : e < 1000 ? 1 : 1 - io3((e - 1000) / 500); t = t < .5 ? t + (1 - 2 * t) * k : t - (2 * t - 1) * k; } }
    return t;
  }
  draw(force, now) {
    const x = this.cx, D = this.sc[0], N = this.sc[1];
    if (force) this.last.fill(-9);
    for (let i = 0; i < this.last.length; i++) {
      const t = this.val(i, now); if (t === this.last[i]) continue; this.last[i] = t;
      const c = i % this.cols, r = i / this.cols | 0, X = this.X(c), Y = this.X(r), w = this.X(c + 1) - X, h = this.X(r + 1) - Y;
      if (t > 0 && t < 1) { x.fillStyle = '#041d24'; x.fillRect(X, Y, w, h); }
      if (X + w > this.cv.width || Y + h > this.cv.height) { const sw = Math.min(w, this.cv.width - X), sh = Math.min(h, this.cv.height - Y); if (sw > 0 && sh > 0) turn(x, D, N, X, Y, sw, sh, t); }
      else turn(x, D, N, X, Y, w, h, t);
    }
    this.lt.forEach((el, k) => {
      const c = Math.floor(this.hx + k % 4 * 2 + .5), r = Math.floor(this.hy + (k / 4 | 0) * 2 + .5), o = this.order[clamp(r * this.cols + c, 0, this.order.length - 1)];
      const t = io3(clamp((this.p * 1.16 - o) / .2)); if (el._t !== t) { el._t = t; el.style.transform = `rotateX(${t * 180}deg)`; }
    });
    this.stage.classList.toggle('dark', this.p * 1.16 > .59);
  }
  frame(now) {
    if (this.intro) {                            // tiles come in from the edges, outermost first
      const e = now - this.intro, x = this.cx, [rx, ry, rw, rh] = this.reg, u = this.u * this.d, D = this.sc[0]; let busy = false;
      if (this.goal > .03) { this.intro = null; this.draw(true); return true; }
      x.drawImage(this.bare(), 0, 0);
      for (let i = 0; i < this.has.length; i++) if (this.has[i]) {
        const c = i % this.cols, r = i / this.cols | 0, edge = Math.min(c - rx, rx + rw - 1 - c, r - ry, ry + rh - 1 - r), t = clamp((e - edge * 130 - hash(c, r) * 260) / 620);
        if (t < 1) busy = true; if (t <= 0) continue;
        const k = out3(t), X = this.X(c), Y = this.X(r), w = this.X(c + 1) - X, h = this.X(r + 1) - Y, ax = (c - rx - rw / 2) / rw, ay = (r - ry - rh / 2) / rh, f = (1 - k) * u * 3.2;
        if (t >= 1) { x.drawImage(D, X, Y, w, h, X, Y, w, h); continue; }
        const sy = Math.abs(Math.cos((1 - k) * Math.PI * 1.5));
        x.save(); x.translate(X + w / 2 + ax * f, Y + h / 2 + ay * f); x.rotate((1 - k) * (hash(r, c) - .5) * 1.4); x.scale(1, Math.max(.03, sy)); x.globalAlpha = Math.min(1, t * 4);
        x.drawImage(D, X, Y, w, h, -w / 2, -h / 2, w, h); x.restore();
      }
      if (!busy) { this.intro = null; this.draw(true); } return busy;
    }
    const dt = this.goal - this.p; this.p = Math.abs(dt) < .0006 ? this.goal : this.p + dt * .16;
    this.draw(false, now); return this.p !== this.goal || this.poke.size > 0;
  }
  bare() {
    if (this._b && this._b.width === this.cv.width && this._b.height === this.cv.height) return this._b;
    const c = mk(this.cv.width, this.cv.height), x = c.getContext('2d'), s = this.u * this.d * 4 / F.pool.width; x.scale(s, s); x.fillStyle = x.createPattern(F.pool, 'repeat'); x.fillRect(0, 0, c.width / s, c.height / s); return this._b = c;
  }
  splash(i, rad = 0) {
    if (RM || this.intro || !this.ims[1]) return; const now = performance.now(), c = i % this.cols, r = i / this.cols | 0;
    for (let y = r - rad; y <= r + rad; y++) for (let x = c - rad; x <= c + rad; x++) { if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) continue; const q = Math.hypot(x - c, y - r); if (q > rad + .3) continue; const k = y * this.cols + x; if (!this.poke.has(k)) this.poke.set(k, now + q * 90); }
    wake(this);
  }
  resize() { if (this.stage.clientWidth === this.W && this.stage.clientHeight === this.H) return; this.intro = null; this.layout(); this.draw(true); }
}
const heroEl = $('.hero'), stage = $('.stage'), heroes = [];
if (RM) {                                        // still version: afternoon, then night, one after the other
  const n = stage.cloneNode(true); n.classList.add('dark'); $('.sign', n).setAttribute('aria-hidden', 'true'); $('.hero-cv', n).setAttribute('aria-label', 'The pool lit up at night'); $('noscript', n)?.remove();
  heroEl.append(n); heroes.push(new Hero(stage, 0), new Hero(n, 1));
} else {
  const h = new Hero(stage); heroes.push(h);
  const read = () => { const r = heroEl.getBoundingClientRect(), k = clamp(-r.top / Math.max(1, r.height - innerHeight)); h.goal = clamp((k - .06) / .8); if (h.goal !== h.p) wake(h); };
  addEventListener('scroll', read, { passive: true }); read(); h.p = h.goal;
  h.lt.forEach((el, i) => anim(el.parentNode, { opacity: [0, 1], transform: ['translateY(-40px) rotate(-9deg) scale(.8)', 'translateY(0px) rotate(0deg) scale(1)'] }, { delay: .1 + i * .045, duration: .6, ease: EASE }));
  let lp = -1; stage.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const i = Math.floor(e.clientY / h.u) * h.cols + Math.floor(e.clientX / h.u); if (i !== lp && h.has[i]) { lp = i; h.splash(i); } }, { passive: true });
  stage.addEventListener('pointerdown', e => { if (e.target.closest('a')) return; const i = Math.floor(e.clientY / h.u) * h.cols + Math.floor(e.clientX / h.u); if (h.has[i]) h.splash(i, 2); });
  let vis = true; new IntersectionObserver(e => vis = e[0].isIntersecting).observe(stage);
  setInterval(() => {                            // every few seconds a handful of squares turn over by themselves
    if (!vis || document.hidden || h.p > .02 && h.p < .98) return; const [x, y, w, H] = h.reg;
    for (let k = 0; k < 20; k++) { const c = x + Math.floor(w * (.2 + Math.random() * .75)), r = y + Math.floor(H * (.45 + Math.random() * .4)), i = r * h.cols + c; if (h.has[i] && !(c < h.hx + 8 && r >= h.hy && r < h.hy + 6)) { h.splash(i, 1); break; } }
  }, 4200);
}

/* ---------- walk around ---------- */
const NOTCH = {                                  // squares left out so the name has its own cleared block
  kubo: (c, r, C, R) => narrow() ? r >= R - 2 && c < 8 || r === R - 1 && c === 9 : r >= R - 5 && c >= C - 3 || r === 0 && c === C - 1 || r === R - 1 && c < 2,
  hall: (c, r, C, R) => narrow() ? r >= R - 2 && c < 7 || r === R - 1 && c === 9 : r < 2 && c < 2 || r === R - 1 && c > C - 3 || r > R - 3 && c === 0,
  house: (c, r, C, R) => narrow() ? r >= R - 2 && c < 8 || r === 0 && c === 9 : r >= R - 4 && c >= C - 3 || r === 0 && c === 0
};
$$('.spot').forEach(el => {
  const k = el.dataset.spot, host = $('.mos', el), btns = $$('.dn button', el);
  const mark = f => btns.forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.face === f)));
  let m = null, want = 0;
  near(host, () => Promise.allSettled([load(`../img/${k}-day.webp`), load(`../img/${k}-night.webp`)]).then(r => {
    if (r.some(x => x.status !== 'fulfilled')) return;
    m = new Mosaic(host, { faces: r.map(x => x.value), grid: byG(), skip: NOTCH[k], focus: k === 'kubo' ? [[.3, .75], [.5, .6]] : k === 'hall' ? [[.5, .4], [.6, .3]] : [[.5, .6], [.6, .6]] });
    mosaics.push(m); host.append(m.cv); host.classList.add('on');
    if (RM) { m.wave(want); return; }
    const side = k === 'hall' ? m.cols : 0;
    seen(host, () => {
      m.wave(want, { from: [side, m.rows], step: 50 });
      m.done = () => {                           // a hand passes over once, to show what it does
        if (touched) return; const now = performance.now();
        for (let i = 0; i < m.n; i++) { const c = i % m.cols, rr = i / m.cols | 0, band = Math.abs(rr - m.rows * .45 - Math.sin(c * .6) * 1.1); if (band < 1.1) { m.flip(i, 1 - m.face, c * 55); m.back[i] = now + 1100 + c * 55; } }
      };
    }, .1);
  }));
  let touched = false, down = null, last = -1, turned = 0;
  const all = (f, from) => { want = f; mark(f); if (m) m.wave(f, { from }); };
  btns.forEach(b => b.addEventListener('click', () => { touched = true; const f = +b.dataset.face; all(f, [k === 'hall' ? 0 : m ? m.cols : 0, m ? m.rows : 0]); }));
  const spots = (x0, y0, x1, y1, fn) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (G() * .5))); for (let s = 0; s <= n; s++) { const i = m.at(x0 + (x1 - x0) * s / n, y0 + (y1 - y0) * s / n); if (i >= 0 && i !== last) { last = i; fn(i); } } };
  host.addEventListener('pointerdown', e => { if (!m || RM || e.button) return; touched = true; down = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, drag: false }; last = -1; turned = 0; });
  host.addEventListener('pointermove', e => {
    if (!m || RM) return;
    if (down) {
      if (!down.drag && Math.hypot(e.clientX - down.sx, e.clientY - down.sy) > 9) { down.drag = true; try { host.setPointerCapture(e.pointerId); } catch (_) {} }
      if (down.drag) spots(down.x, down.y, e.clientX, e.clientY, i => { const c = i % m.cols, r = i / m.cols | 0; [[0, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const y = r + b; if (y < 0 || y >= m.rows) return; const j = y * m.cols + c + a; if (m.b[j] === m.face) turned++; m.back[j] = 0; m.flip(j, 1 - m.face, b ? 70 : 0); }); });
      down.x = e.clientX; down.y = e.clientY;
    } else if (e.pointerType === 'mouse') {
      const i = m.at(e.clientX, e.clientY); if (i < 0 || i === last) return; last = i; touched = true;
      if (m.b[i] === m.face || m.back[i]) { m.flip(i, 1 - m.face, 0, 420); m.back[i] = performance.now() + 1300; }
    }
  });
  const up = e => {
    if (!down) return; const d = down; down = null;
    if (!d.drag) { if (e.type === 'pointerup') { const i = m.at(e.clientX, e.clientY); all(1 - m.face, [i % m.cols, i / m.cols | 0]); } return; }
    let n = 0; for (let i = 0; i < m.n; i++) if (m.b[i] !== m.face) n++;
    if (n > m.n * .5) { const i = Math.max(0, m.at(e.clientX, e.clientY)); all(1 - m.face, [i % m.cols, i / m.cols | 0]); }   // most of it turned: finish the job
  };
  host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up); host.addEventListener('pointerleave', () => { if (!down) last = -1; });
  if (RM) host.addEventListener('click', () => m && all(1 - m.face, [0, 0]));
  const h3 = $('h3', el); if (!RM && M) seen(h3, () => anim(h3, { clipPath: ['inset(0 100% 0 0)', 'inset(0 -5% -10% 0)'], transform: ['translateX(-24px)', 'translateX(0px)'] }, { duration: .7, ease: EASE }), .6);
});

/* ---------- terracotta rim ---------- */
$$('.rim').forEach(el => {
  const paint = (clayOn) => (x, m) => {
    for (let i = 0; i < m.n; i++) { const [a, b, w, h] = m.box(i), c = i % m.cols, r = i / m.cols | 0;
      if (!clayOn) continue; const q = w * .1, z = CLAY[Math.floor(hash(c + 2, r + 1) * 4)]; x.save(); x.translate(a + w / 2, b + h / 2); x.rotate((hash(c, r + 8) - .5) * .05); x.drawImage(z, -w / 2 + q, -h / 2 + q, w - 2 * q, h - 2 * q); x.fillStyle = 'rgba(255,220,195,.22)'; x.fillRect(-w / 2 + q, -h / 2 + q, w - 2 * q, m.d); x.restore(); }
  };
  const m = new Mosaic(el, { faces: [paint(true)], cut: false, grid: (W, H) => { const s = H / 2.0; return { cols: Math.max(6, Math.round(W / s)), rows: 2 }; } });
  mosaics.push(m); el.append(m.cv);
  if (RM) m.wave(0); else seen(el, () => m.wave(0, { from: [0, 0], step: Math.min(70, 900 / m.cols), dur: 620 }), .2);
});

/* ---------- stays ---------- */
$$('[data-panel]').forEach((host, idx) => near(host, () => load(`../img/${host.dataset.panel}.webp`).then(im => {
  const m = new Mosaic(host, { faces: [im], grid: byG(), focus: [[.45, idx ? .62 : .6]], skip: (c, r, C, R) => r === R - 1 && hash(c + idx * 7, 3) < .6 || r === R - 2 && hash(c + idx * 5, 8) < .22 });
  mosaics.push(m); host.append(m.cv); host.classList.add('on'); if (RM) m.wave(0); else seen(host, () => m.wave(0, { from: [idx ? 0 : m.cols, 0], step: 55 }), .2);
}).catch(() => {})));
const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join()})`; };
const sky = h => { h %= 24; const S = [[0, '#0d4552'], [5, '#0d4552'], [7, '#7fcbd8'], [11, '#e8f6f4'], [14, '#d8f1f1'], [17, '#8fd3de'], [19, '#1c7f93'], [21, '#0f5261'], [24, '#0d4552']]; for (let i = 1; i < S.length; i++) if (h <= S[i][0]) return mix(S[i - 1][1], S[i][1], (h - S[i - 1][0]) / (S[i][0] - S[i - 1][0])); };
const strips = {};
$$('.strip').forEach(s => {
  const day = s.dataset.strip === 'day', n = day ? 12 : 22, h0 = day ? 10 : 14, lab = day ? { 0: '10 AM', 4: '2 PM', 8: '6 PM', 12: '10 PM' } : { 0: '2 PM', 10: 'Midnight', 22: '12 noon' };
  strips[s.dataset.strip] = Array.from({ length: n }, (_, i) => { const e = document.createElement('i'); e.style.setProperty('--c', sky(h0 + i + .5)); e.style.gridColumn = i + 1; s.append(e); return e; });
  for (const k in lab) { const e = document.createElement('em'); e.textContent = lab[k]; e.style.left = k / 22 * 100 + '%'; if (+k === 22) e.style.transform = 'translateX(-100%)'; s.append(e); }
  if (!RM && M) seen(s, () => strips[s.dataset.strip].forEach((e, i) => { const off = e.classList.contains('off'); anim(e, { opacity: [0, 1], transform: ['rotateX(-90deg)', off ? 'rotateX(180deg)' : 'rotateX(0deg)'] }, { delay: i * .04, duration: .45, ease: EASE })?.finished?.then(() => { e.style.transform = ''; e.style.opacity = ''; }); }), .5);
});
const win = w => { strips.day.forEach((e, i) => { const on = w === 'am' ? i < 8 : i >= 4; e.style.transitionDelay = (w === 'am' ? 12 - i : i) * 22 + 'ms'; e.classList.toggle('off', !on); }); $$('.pick button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.win === w))); $('#ask-day').dataset.ask = w; };
win('am'); $$('.pick button').forEach(b => b.addEventListener('click', () => win(b.dataset.win)));

/* ---------- photo wall ---------- */
const photos = $$('.wall button');
if (!RM) photos.forEach((b, i) => near(b, () => {
  const im0 = $('img', b); load(im0.getAttribute('src')).then(im => {
    if (b.getBoundingClientRect().top < innerHeight * .4) return;       // already being looked at, leave it alone
    const m = new Mosaic(b, { faces: [im], grid: byG(), dpr: Math.min(1.5, DPR()) }); b.insertBefore(m.cv, $('span', b)); b.classList.add('cover');
    const end = () => { b.classList.remove('cover'); m.cv.remove(); m.faces = []; };
    seen(b, () => { m.done = end; m.wave(0, { from: [i % 2 ? m.cols : 0, i % 3 ? 0 : m.rows], step: 60, jitter: 160 }); }, .02);
    addEventListener('resize', end, { once: true });
  }).catch(() => {});
}, '300px 0px'));

const dlg = $('.big-photo'), dImg = $('img', dlg), dCap = $('figcaption', dlg), dCv = $('canvas', dlg); let cur = -1, fly = 0;
const thumb = () => $('img', photos[cur]);
function size() {
  const t = thumb(), nw = +t.getAttribute('width'), nh = +t.getAttribute('height'), bw = Math.min(innerWidth - 32, 1500), bh = innerHeight - 88 - 16 - 48 - 16;
  const s = Math.min(bw / nw, bh / nh, 1.4); dImg.style.width = Math.round(nw * s) + 'px'; dImg.style.height = Math.round(nh * s) + 'px';
}
function show(i, from) {
  cur = (i + photos.length) % photos.length; const t = thumb(); dImg.src = img(t.getAttribute('src')); dImg.alt = t.alt; dCap.textContent = $('span', photos[cur]).textContent; size();
  const my = ++fly; dlg.classList.remove('fly'); const x = dCv.getContext('2d'); x.clearRect(0, 0, dCv.width, dCv.height); if (RM) return;
  dlg.classList.add('fly');
  load(t.getAttribute('src')).then(im => {
    if (my !== fly || !dlg.open) return; const d = Math.min(1.5, DPR()), to = dImg.getBoundingClientRect(); dCv.width = innerWidth * d; dCv.height = innerHeight * d; x.scale(d, d);
    const C = Math.max(4, Math.round(to.width / (narrow() ? 42 : 90))), R = Math.max(3, Math.round(to.height / (to.width / C))), sw = im.naturalWidth / C, sh = im.naturalHeight / R, w = to.width / C, h = to.height / R, t0 = performance.now();
    const f = from || { left: to.left + to.width / 2 - 1, top: to.top + to.height, width: to.width * .2, height: to.height * .2 };
    wake({ frame(now) {                          // the wall photo breaks up and its tiles fly out to the large one
      if (my !== fly) return false; x.clearRect(0, 0, innerWidth, innerHeight); let busy = false;
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        const p = clamp((now - t0 - Math.hypot(c - C / 2, r - R / 2) * 26 - hash(c, r) * 120) / 480); if (p < 1) busy = true; const k = out3(p);
        const tw = f.width / C + (w - f.width / C) * k, th = f.height / R + (h - f.height / R) * k, X = f.left + f.width * c / C + (to.left + c * w - f.left - f.width * c / C) * k, Y = f.top + f.height * r / R + (to.top + r * h - f.top - f.height * r / R) * k - Math.sin(p * Math.PI) * 26;
        if (!from && !p) continue; const flat = Math.abs(Math.cos((1 - k) * Math.PI)); x.drawImage(im, c * sw, r * sh, sw, sh, X, Y + th * (1 - flat) / 2, tw + (p >= 1 ? .5 : -1), th * flat + (p >= 1 ? .5 : -1));
      }
      if (!busy) { dlg.classList.remove('fly'); requestAnimationFrame(() => my === fly && x.clearRect(0, 0, innerWidth, innerHeight)); } return busy;
    } });
  }).catch(() => dlg.classList.remove('fly'));
}
const shut = () => { fly++; if (dlg.open) dlg.close(); root.style.overflow = ''; };
const askClose = () => { if (history.state && history.state.photo) { history.back(); setTimeout(() => { if (dlg.open) shut(); }, 350); } else shut(); };
photos.forEach((b, i) => b.addEventListener('click', () => { if (dlg.open) return; const r = b.getBoundingClientRect(); try { history.pushState({ photo: 1 }, ''); } catch (e) {} root.style.overflow = 'hidden'; dlg.showModal(); show(i, r); }));
dlg.addEventListener('cancel', e => { e.preventDefault(); askClose(); });
dlg.addEventListener('close', () => root.style.overflow = '');
dlg.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1); });
$$('[data-go]', dlg).forEach(b => b.addEventListener('click', () => show(cur + +b.dataset.go)));
$('[data-close]', dlg).addEventListener('click', askClose);
addEventListener('popstate', e => { if (dlg.open && !(e.state && e.state.photo)) shut(); });
if (history.state && history.state.photo) try { history.replaceState(null, ''); } catch (e) {}

/* ---------- calendar ---------- */
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const st = { date: null, stay: '', occ: '', heads: null };
const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const lastDay = () => { const t = today(); return new Date(t.getFullYear() + 1, t.getMonth(), Math.min(t.getDate(), new Date(t.getFullYear() + 1, t.getMonth() + 1, 0).getDate())); };
const same = (a, b) => a && b && +a === +b;
let view = (t => new Date(t.getFullYear(), t.getMonth() + (new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate() - t.getDate() < 4 ? 1 : 0), 1))(today()), focusD = today();   // last days of a month: open on the next one
const days = $('.days'), title = $('#cal-title');
const cells = Array.from({ length: 42 }, () => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'day'; b.innerHTML = '<span class="in"><span class="f"></span><span class="w"><b></b></span></span>'; days.append(b); return b;
});
function render() {
  const y = view.getFullYear(), m = view.getMonth(), first = view.getDay(), n = new Date(y, m + 1, 0).getDate(), t = today(), z = lastDay();
  title.textContent = `${MON[m]} ${y}`;
  if (focusD.getMonth() !== m || focusD.getFullYear() !== y) { focusD = new Date(y, m, 1); if (focusD < t) focusD = t; }
  cells.forEach((b, i) => {
    const k = i - first + 1, on = k >= 1 && k <= n; b.classList.toggle('blank', !on); b.style.display = i >= 35 && first + n <= 35 ? 'none' : '';
    if (!on) { b._d = null; b.tabIndex = -1; b.disabled = true; b.classList.remove('sel'); return; }
    const d = new Date(y, m, k); b._d = d; b.disabled = false; const no = d < t || d > z, sel = same(d, st.date);
    $('.f', b).textContent = k; $('.w b', b).textContent = k; b.setAttribute('aria-disabled', String(no)); b.setAttribute('aria-pressed', String(!!sel)); b.classList.toggle('sel', !!sel);
    b.setAttribute('aria-label', `${DOW[d.getDay()]}, ${MON[m]} ${k}, ${y}${no ? ', not selectable' : ''}`); b.tabIndex = same(d, focusD) ? 0 : -1;
    if (sel && !$('.w img', b)) { const im = new Image(); im.alt = ''; im.src = img('../img/house-day.webp'); $('.w', b).prepend(im); }
  });
  const nav = $$('.nav'); nav[0].setAttribute('aria-disabled', String(view <= new Date(t.getFullYear(), t.getMonth(), 1))); nav[1].setAttribute('aria-disabled', String(new Date(y, m + 1, 1) > z));
}
const calWave = (dir, slow) => { if (!RM && M) cells.forEach((b, i) => { if (b._d) { const c = i % 7, r = i / 7 | 0; anim(b, { transform: [`rotateX(${dir * -88}deg)`, 'rotateX(0deg)'], opacity: [.2, 1] }, { duration: .42, delay: ((dir > 0 ? c : 6 - c) + r) * (slow ? .04 : .022), ease: EASE }); } }); };
function month(k, keep) { const v = new Date(view.getFullYear(), view.getMonth() + k, 1), t = today(); if (v < new Date(t.getFullYear(), t.getMonth(), 1) || v > lastDay()) return false; view = v; render(); calWave(k); return true; }
$$('.nav').forEach(b => b.addEventListener('click', () => month(+b.dataset.m)));
function choose(b) {
  if (!b._d || b.getAttribute('aria-disabled') === 'true') return; st.date = same(st.date, b._d) ? null : b._d; focusD = b._d; render(); say('date');
  const at = cells.indexOf(b); if (st.date) cells.forEach((o, i) => { const q = Math.hypot(i % 7 - at % 7, (i / 7 | 0) - (at / 7 | 0)); if (q > 0 && q < 2.4 && o._d) anim(o, { transform: ['scale(1)', `scale(${.8 + q * .06})`, 'scale(1)'] }, { delay: q * .06, duration: .42, ease: 'easeOut' }); });
}
days.addEventListener('click', e => { const b = e.target.closest('.day'); if (b) choose(b); });
days.addEventListener('keydown', e => {
  const b = e.target.closest('.day'); if (!b || !b._d) return; const d = b._d, y = d.getFullYear(), m = d.getMonth(), k = d.getDate();
  const last = q => new Date(y, m + q + 1, 0).getDate();
  const to = { ArrowLeft: () => new Date(y, m, k - 1), ArrowRight: () => new Date(y, m, k + 1), ArrowUp: () => new Date(y, m, k - 7), ArrowDown: () => new Date(y, m, k + 7), Home: () => new Date(y, m, k - d.getDay()), End: () => new Date(y, m, k + 6 - d.getDay()), PageUp: () => new Date(y, m - 1, Math.min(k, last(-1))), PageDown: () => new Date(y, m + 1, Math.min(k, last(1))) }[e.key]; if (!to) return;
  e.preventDefault(); let n = to(); if (n < today()) n = today(); if (n > lastDay()) n = lastDay(); focusD = n; const dm = (n.getFullYear() - view.getFullYear()) * 12 + n.getMonth() - view.getMonth();
  if (dm) { view = new Date(n.getFullYear(), n.getMonth(), 1); render(); calWave(Math.sign(dm)); } else render();
  cells.find(c => same(c._d, n))?.focus();
});
render(); if (!RM) seen(days, () => calWave(1, true), .15);

/* ---------- message ---------- */
const STAY = { am: 'day stay (10 AM to 6 PM)', pm: 'day stay (2 PM to 10 PM)', night: 'overnight stay (2 PM to 12 noon)' }, OCC = { birthday: 'Birthday po', swim: 'Family outing po', reunion: 'Reunion po', other: 'May event po kami' };
const msgEl = $('#msg'), go = $('#go'), sms = $('#sms'), status = $('.status');
function parts() {
  const d = st.date && `${DOW[st.date.getDay()]}, ${MON[st.date.getMonth()].slice(0, 3)} ${st.date.getDate()}, ${st.date.getFullYear()}`, s = STAY[st.stay], o = OCC[st.occ], h = st.heads, p = [['', 'Magandang araw po, Eljana Private Resort. ']];
  if (d) { p.push(['', 'Itatanong ko lang po kung available ang '], ['date', d]); if (s) p.push(['', ', '], ['stay', s]); p.push(['', '. ']); }
  else if (s) p.push(['', 'Nais ko lang pong magtanong tungkol sa '], ['stay', s], ['', '. ']); else p.push(['', 'Nais ko lang pong magtanong tungkol sa resort ninyo. ']);
  const ht = h === 1 ? '1 tao lang' : `mga ${h} na tao`;
  if (o && h) p.push(['occ', o], ['', ', '], ['heads', ht], ['', '. ']); else if (o) p.push(['occ', o], ['', '. ']); else if (h) p.push(['heads', h === 1 ? '1 tao lang po.' : `Mga ${h} na tao po kami.`], ['', ' ']);
  p.push(['', 'Magkano po ang rate? Maraming salamat po.']); return p;
}
const text = () => parts().map(x => x[1]).join('');
function say(k) {
  msgEl.replaceChildren(...parts().map(([key, t]) => { const s = document.createElement('span'); s.textContent = t; if (key) s.style.fontWeight = 700; if (key && key === k) anim(s, { backgroundColor: ['rgba(31,166,191,.6)', 'rgba(31,166,191,0)'] }, { duration: 1.1, ease: 'easeOut' }); return s; }));
  const t = encodeURIComponent(text()); go.href = 'https://m.me/ELJANAPrivateResort?text=' + t; sms.href = 'sms:+639951332275?&body=' + t; status.textContent = '';
}
const setStay = v => { if (!STAY[v]) return; st.stay = v; $$('input[name=stay]').forEach(i => i.checked = i.value === v); say('stay'); };
$$('input[name=stay]').forEach(i => i.addEventListener('change', () => setStay(i.value)));
$$('input[name=occ]').forEach(i => i.addEventListener('change', () => { st.occ = i.value; say('occ'); }));
const heads = $('#heads'), hint = $('#heads-n'), HINT = hint.textContent;
const setHeads = (n, write) => { const over = n > 300; st.heads = n ? clamp(n, 1, 300) : null; if (write) heads.value = st.heads || ''; hint.textContent = over ? 'For groups of more than 300, please tell us the exact number on Messenger.' : HINT; say('heads'); };
const readN = v => { const m = String(v).normalize('NFKC').replace(/[\s,]/g, '').match(/\d+/); return m ? Math.min(9999, parseInt(m[0], 10)) || 0 : 0; };
heads.addEventListener('input', () => setHeads(readN(heads.value))); heads.addEventListener('blur', () => { heads.value = st.heads || ''; });
heads.addEventListener('keydown', e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); bump(e.key === 'ArrowUp' ? 1 : -1); } if (e.key === 'Enter') { e.preventDefault(); heads.blur(); } });
const bump = k => { const n = st.heads || 0; setHeads(clamp(n + k, 0, 300), true); if (!RM) anim(heads, { transform: [`translateY(${k * -7}px)`, 'translateY(0px)'] }, { duration: .22, ease: 'easeOut' }); };
$$('[data-step]').forEach(b => { let t1, t2, held = false; const k = +b.dataset.step, stop = () => { clearTimeout(t1); clearInterval(t2); };
  b.addEventListener('pointerdown', () => { held = false; stop(); t1 = setTimeout(() => { held = true; t2 = setInterval(() => bump(k), 70); }, 420); });
  ['pointerup', 'pointerleave', 'pointercancel', 'blur', 'contextmenu'].forEach(e => b.addEventListener(e, stop)); b.addEventListener('click', () => { if (!held) bump(k); held = false; }); });
$('.req').addEventListener('submit', e => e.preventDefault());
say();
function oldCopy(t) { const a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.append(a); a.select(); a.setSelectionRange(0, t.length); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); return ok; }
go.addEventListener('click', () => {
  const t = text(), good = () => { status.textContent = 'Your message has been copied. If Messenger opens without it, please paste it into the chat.'; anim(msgEl, { transform: ['rotateX(0deg)', 'rotateX(-14deg)', 'rotateX(0deg)'] }, { duration: .45, ease: 'easeOut' }); }, bad = () => { status.textContent = 'Opening Messenger. If your message does not appear, please copy it from above and paste it into the chat.'; };
  if (navigator.clipboard && isSecureContext) navigator.clipboard.writeText(t).then(good, () => oldCopy(t) ? good() : bad()); else oldCopy(t) ? good() : bad();
});

/* ---------- one tap to the request, through a flood of terracotta ---------- */
const ask = $('#ask'); let wiping = false;
function jump() { ask.scrollIntoView({ block: 'start', behavior: 'instant' }); try { ask.focus({ preventScroll: true }); } catch (e) {} }
function toAsk(e, el) {
  const s = el.dataset.ask; if (s) setStay(s); e.preventDefault(); if (wiping) return; try { if (location.hash !== '#ask') history.pushState(null, '', '#ask'); } catch (_) {}
  if (RM) return jump(); wiping = true;
  const host = document.createElement('div'); host.className = 'wipe'; host.setAttribute('aria-hidden', 'true'); document.body.append(host); const r = el.getBoundingClientRect();
  const m = new Mosaic(host, { dpr: 1, cut: false, grid: byG(narrow() ? 1.25 : 1.25), faces: [(x, m) => { x.fillStyle = '#e4dfd5'; x.fillRect(0, 0, m.cv.width, m.cv.height); for (let i = 0; i < m.n; i++) { const [a, b, w, h] = m.box(i), q = w * .06; x.drawImage(CLAY[Math.floor(hash(i, 3) * 4)], a + q, b + q, w - 2 * q, h - 2 * q); } }] });
  m.cv.style.cssText = 'width:100%;height:100%'; host.append(m.cv); const k = 260 / Math.hypot(m.cols, m.rows), c = [(r.left + r.width / 2) / m.w * m.cols, (r.top + r.height / 2) / m.h * m.rows];
  m.wave(0, { from: c, step: k, dur: 260, jitter: 40 });
  setTimeout(() => { jump(); m.wave(-1, { from: [m.cols / 2, 0], step: k * 1.4, dur: 340, jitter: 60 }); }, 600); setTimeout(() => { host.remove(); wiping = false; }, 1500);
}
$$('[data-ask]').forEach(a => a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; toAsk(e, a); }));

/* phone bar: only when no other ask button is on screen */
const heroAsk = $('.lead .tile-btn'), bar = $('.askbar'), vis2 = new Set(), barIO = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? vis2.add(e.target) : vis2.delete(e.target)); bar.classList.toggle('on', !vis2.size); $('.top').classList.toggle('lead-on', vis2.has(heroAsk)); });
[heroAsk, ask, ...$$('.stay .tile-btn')].forEach(e => barIO.observe(e));

/* corner tiles step aside while reading */
{ const top = $('.top'); let y0 = scrollY, inAsk = false; new IntersectionObserver(e => { inAsk = e[0].isIntersecting; top.classList.toggle('inask', inAsk); }, { rootMargin: '-20% 0px -40% 0px' }).observe(ask);
  addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - y0) < 8) return; top.classList.toggle('away', y > y0 && y > heroEl.offsetHeight - innerHeight || inAsk); y0 = y; }, { passive: true }); }

/* painted letters drop into their squares at the end */
if (!RM && M) { const L = $$('.letters span'); seen($('.letters'), () => L.forEach((s, i) => { anim(s, { transform: ['perspective(700px) rotateX(-90deg)', 'perspective(700px) rotateX(0deg)'], opacity: [0, 1] }, { delay: i * .08, duration: .6, ease: EASE }); anim($('img', s), { transform: ['translateY(-70%) rotate(-10deg)', 'translateY(0%) rotate(0deg)'] }, { delay: .2 + i * .08, type: 'spring', stiffness: 260, damping: 16 }); }), .3); }

grid(); { const ro = new ResizeObserver(() => grid()); SECT.forEach(s => ro.observe(s)); }
document.fonts?.ready.then(() => { heroes.forEach(h => h.seat()); grid(); });

/* resize: rebuild only when the width or the hero height really changed */
let rt, rw = innerWidth; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { grid(); heroes.forEach(h => h.resize()); if (innerWidth !== rw) { rw = innerWidth; mosaics.forEach(m => { live.delete(m); m.build(); }); } if (dlg.open && cur >= 0) { size(); fly++; dlg.classList.remove('fly'); } }, 140); });
})();
