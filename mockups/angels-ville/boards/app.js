(() => {
'use strict';
const img = p => (window.IMGMAP && IMGMAP[p]) || p, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const M = window.Motion, RM = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement, EASE = [.22, 1, .36, 1];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const DPR = () => Math.min(2, window.devicePixelRatio || 1), small = () => innerWidth <= 860;
if (RM) root.classList.add('rm');

/* painted plaster: soft trowel marks, tiles without a seam */
{ const n = 420, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d');
  for (let i = 0; i < 26; i++) { const a = hash(i, 1) * n, b = hash(2, i) * n, r = 50 + hash(i, 3) * 80, d = hash(i, 5) > .5 ? '255,255,255,' : '70,84,106,', o = hash(i, 5) > .5 ? .3 : .028; for (const u of [-n, 0, n]) for (const v of [-n, 0, n]) { const g = x.createRadialGradient(a + u, b + v, 0, a + u, b + v, r); g.addColorStop(0, `rgba(${d}${o})`); g.addColorStop(1, `rgba(${d}0)`); x.fillStyle = g; x.fillRect(a + u - r, b + v - r, r * 2, r * 2); } }
  for (let i = 0; i < 5200; i++) { x.fillStyle = hash(i, 8) > .5 ? 'rgba(40,50,66,.055)' : 'rgba(255,255,255,.5)'; const q = 1 + hash(i, 11) * 1.4; x.fillRect(hash(i, 9) * n, hash(10, i) * n, q, q * .8); }
  root.style.setProperty('--plaster', `url(${c.toDataURL()})`); }

const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = img(src); });
/* every stage photo is cut to the same 1636 x 848 frame, with the pavilion centred at x 816 and its floor at y 408 */
const FW = 1636, FH = 848, CX = 816;
function fit(cv, keep) { const W = cv.clientWidth, H = cv.clientHeight, d = DPR(), w = Math.round(W * d), h = Math.round(H * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const s = Math.max(w / FW, h / FH); return { w, h, d, s, x: clamp(w / 2 - CX * s, w - FW * s, 0), y: (h - FH * s) * (keep ?? .5) }; }

/* ---------- hero: living photos. Water moves, bulbs flicker, and boards slide across to change the set-up ---------- */
const hero = $('.hero'), stage = $('.stage'), cv = $('.cv'), cx = cv.getContext('2d'), NB = 8, HOLD = 5200;
const LOOK = [
  { n: 'lilac', water: [[[150, 572], [1020, 546], [1060, 596], [1200, 655], [1420, 694], [1636, 706], [1636, 848], [0, 848], [0, 684]], [[1190, 572], [1636, 562], [1636, 622], [1400, 606]]], glow: [[646, 207, 60, .35]] },
  { n: 'night', water: [[[0, 612], [848, 610], [878, 694], [958, 774], [1076, 848], [0, 848]], [[912, 616], [1636, 626], [1636, 826], [1300, 776], [1060, 704], [962, 658]]], glow: [[452, 27, 34], [630, 73, 30], [686, 82, 28], [938, 27, 34], [974, 6, 64], [912, 57, 28], [964, 73, 26], [1035, 65, 28], [1128, 52, 28], [1241, 30, 34], [890, 77, 24], [866, 83, 24], [845, 84, 22], [1494, 320, 60], [1165, 292, 44]] },
  { n: 'blue', water: [[[252, 604], [1164, 568], [1300, 628], [1636, 672], [1636, 848], [84, 848]], [[1370, 572], [1636, 556], [1636, 614], [1480, 592]]], glow: [[650, 250, 22], [643, 283, 20], [683, 230, 22], [672, 285, 20], [965, 230, 22], [975, 285, 20]] },
  { n: 'open', water: [], glow: [[772, 20, 34], [811, 62, 28], [836, 88, 24], [853, 90, 24], [897, 78, 26], [972, 66, 30], [1093, 32, 36], [1203, 315, 60], [1577, 322, 84]] }];
const ims = [], heroFit = zoom => { const W = cv.clientWidth, H = cv.clientHeight, d = Math.min(1.5, DPR()), w = Math.round(W * d), h = Math.round(H * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const sm = small(), s = Math.max(w * (sm ? 1 : .66) / 1240, h / FH) * zoom, fx = sm ? .5 : .755; return { w, h, d, s, x: sm ? clamp(w * fx - CX * s, w - FW * s, 0) : Math.max(w - FW * s, w * fx - CX * s), y: sm ? Math.min(0, Math.max(h - FH * s, h * .42 - 330 * s)) : (h - FH * s) * .5 }; };
function scene(i, f, now) {
  const im = ims[i], L = LOOK[i]; if (!im) return; cx.drawImage(im, f.x, f.y, FW * f.s, FH * f.s); if (RM) return;
  for (const P of L.water) { cx.save(); cx.beginPath(); P.forEach(([a, b], k) => cx[k ? 'lineTo' : 'moveTo'](f.x + a * f.s, f.y + b * f.s)); cx.clip();
    const y0 = Math.min(...P.map(p => p[1])), y1 = Math.max(...P.map(p => p[1]));
    for (let y = y0; y < y1;) { const k = (y - 540) / 308, step = 1.6 + k * 1.8, amp = .8 + k * 4.2, t = now / 1000, dx = Math.sin(y * (.24 - k * .15) - t * 1.9) * amp + Math.sin(y * .061 + t * 1.2) * amp * .6, dy = Math.sin(y * .11 - t * 1.7) * (1 + k * 2.4); cx.drawImage(im, 0, clamp(y + dy, 0, FH - step - 1), FW, step + 1, f.x + dx * f.s - 6 * f.s, f.y + y * f.s, (FW + 12) * f.s, (step + 1.2) * f.s); y += step; }
    cx.restore(); }
  cx.globalCompositeOperation = 'lighter'; L.glow.forEach(([a, b, r, o], k) => { const v = .5 + .5 * Math.sin(now / 1000 * (1.1 + hash(k, 3) * 2.2) + k * 2.4), X = f.x + a * f.s, Y = f.y + b * f.s, q = r * 1.9 * f.s, g = cx.createRadialGradient(X, Y, 0, X, Y, q); g.addColorStop(0, `rgba(255,196,104,${(o || .5) * (.25 + v * .75)})`); g.addColorStop(1, 'rgba(255,160,60,0)'); cx.fillStyle = g; cx.fillRect(X - q, Y - q, q * 2, q * 2); }); cx.globalCompositeOperation = 'source-over';
}
let at0 = 0, to = -1, t0 = 0, since = 0, auto = !RM, still = RM, seenHero = true, hraf = 0, last = 0;
const looks = $('.looks'), lb = $$('[data-l]', looks);
function drawHero(now) {
  const zoom = RM || small() ? 1 : 1 + .035 * clamp((now - since) / 9000), f = heroFit(zoom); scene(at0, f, now); if (to < 0) return;
  const p = clamp((now - t0) / 1250), bh = f.h / NB, bw = f.w * .34, nf = heroFit(1);
  const E = Array.from({ length: NB }, (_, k) => io(clamp((p - hash(k, to + 2) * .34) / .66)));
  cx.save(); cx.beginPath(); E.forEach((e, k) => { const tail = Math.max(0, e * (f.w + bw) - bw); cx.rect(k % 2 ? 0 : f.w - tail, Math.round(k * bh), tail, Math.round((k + 1) * bh) - Math.round(k * bh)); }); cx.clip(); scene(to, nf, now); cx.restore();
  E.forEach((e, k) => { if (e <= 0 || e >= 1) return; const y = Math.round(k * bh), h = Math.round((k + 1) * bh) - y, head = e * (f.w + bw), x = k % 2 ? head - bw : f.w - head; cx.fillStyle = '#fbfcfc'; cx.fillRect(x, y, bw, h); cx.fillStyle = '#1d2026'; cx.fillRect(x, y + h - 4 * f.d, bw, 4 * f.d); });
  if (p >= 1) { at0 = to; to = -1; since = now; }
}
function beat(now) { hraf = 0; if (!seenHero || document.hidden) return; if (now - last > 30) { last = now; drawHero(now); if (auto && !still && to < 0 && now - since > HOLD) go((at0 + 1) % 4); } if (!still || to >= 0) hraf = requestAnimationFrame(beat); }
const run = () => { if (!hraf) hraf = requestAnimationFrame(beat); };
function go(i) { if (i === at0 && to < 0 || !ims[i]) return; if (to >= 0) at0 = to; to = i; t0 = performance.now(); if (RM) { at0 = i; to = -1; drawHero(t0); } lb.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); looks.classList.toggle('run', auto && !still); const b = lb[i]; if (looks.scrollWidth > looks.clientWidth) looks.scrollTo({ left: b.offsetLeft - 16, behavior: RM ? 'auto' : 'smooth' }); run(); }
looks.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.l) { auto = false; looks.classList.remove('run'); go(+b.dataset.l); return; } still = !still; auto = !still; since = performance.now(); b.classList.toggle('off', still); b.setAttribute('aria-label', still ? 'Play the moving photo' : 'Pause the moving photo'); looks.classList.toggle('run', auto); run(); });
if (RM) $('.hold').hidden = true;
new IntersectionObserver(e => { seenHero = e[0].isIntersecting; if (seenHero) { since = performance.now(); run(); } }).observe(stage); document.addEventListener('visibilitychange', () => { since = performance.now(); run(); });
LOOK.forEach((L, i) => load(`../img/stage-${L.n}.webp`).then(im => { ims[i] = im; if (!i) { stage.classList.add('on'); since = performance.now(); drawHero(since); looks.classList.toggle('run', auto); run(); } if (i === 3) redraw(); }).catch(() => {}));
if (!RM && M) $$('.pk').forEach((b, i) => M.animate(b, { transform: ['translateX(-104%)', 'translateX(0%)'] }, { duration: .8, delay: .05 + i * .07, ease: EASE }));

/* ---------- the date in bulbs, like the big numbers guests bring ---------- */
const G = { 0: [[[.5, 0], [.86, .1], [1, .36], [1, .64], [.86, .9], [.5, 1], [.14, .9], [0, .64], [0, .36], [.14, .1], [.5, 0]]], 1: [[[.16, .2], [.56, 0], [.56, 1]]], 2: [[[.02, .24], [.16, .06], [.5, 0], [.86, .08], [.97, .28], [.86, .48], [.02, 1], [1, 1]]], 3: [[[.04, .1], [.5, 0], [.9, .1], [.92, .36], [.5, .48], [.96, .6], [.94, .88], [.5, 1], [.02, .9]]], 4: [[[.76, 1], [.76, 0], [0, .68], [1, .68]]], 5: [[[.92, 0], [.14, 0], [.08, .44], [.55, .4], [.96, .56], [.94, .86], [.5, 1], [.03, .9]]], 6: [[[.86, .06], [.42, .12], [.08, .46], [.06, .78], [.4, 1], [.84, .92], [.95, .68], [.76, .48], [.4, .47], [.08, .66]]], 7: [[[0, 0], [.98, 0], [.38, 1]]], 8: [[[.5, .47], [.12, .34], [.12, .1], [.5, 0], [.88, .1], [.88, .34], [.5, .47], [.04, .66], [.08, .92], [.5, 1], [.92, .92], [.96, .66], [.5, .47]]], 9: [[[.92, .34], [.6, .53], [.24, .52], [.05, .32], [.16, .08], [.6, 0], [.92, .22], [.94, .54], [.58, .88], [.14, .94]]] };
/* round the curved parts; corners stay corners */
const CURVE = { 0: [[0, 10]], 2: [[0, 5]], 3: [[0, 4], [4, 8]], 5: [[2, 7]], 6: [[0, 9]], 8: [[0, 6], [6, 12]], 9: [[0, 9]] };
for (const n in CURVE) { const P = G[n][0], out = []; let i = 0; for (const [a, b] of CURVE[n]) { while (i < a) out.push(P[i++]); const loop = P[a][0] === P[b][0] && P[a][1] === P[b][1], q = k => loop ? P[a + ((k - a) % (b - a) + (b - a)) % (b - a)] : P[Math.min(b, Math.max(a, k))];
  for (; i < b; i++) for (let t = 0; t < 1; t += .125) { const A = q(i - 1), B = q(i), C = q(i + 1), D = q(i + 2); out.push([0, 1].map(j => .5 * (2 * B[j] + (C[j] - A[j]) * t + (2 * A[j] - 5 * B[j] + 4 * C[j] - D[j]) * t * t + (3 * B[j] - A[j] - 3 * C[j] + D[j]) * t * t * t))); } }
  while (i < P.length) out.push(P[i++]); G[n][0] = out; }
function bulbs(pts, gap) { const o = []; let carry = 0; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], L = Math.hypot(c - a, d - b); let s = carry; while (s <= L) { o.push([a + (c - a) * s / L, b + (d - b) * s / L]); s += gap; } carry = s - L; } return o; }
const show = $('.show-cv'), sx = show.getContext('2d'); let lit = null, sraf = 0;
function drawShow(now) {
  sraf = 0; const im = ims[3]; if (!im || !show.clientWidth) return; const f = fit(show, .55), e = lit ? clamp((now - lit.t0) / 900) : 0, on = RM ? 1 : e;
  sx.drawImage(im, f.x, f.y, FW * f.s, FH * f.s);
  sx.fillStyle = `rgba(10,14,34,${.18 + .4 * on})`; sx.fillRect(0, 0, f.w, f.h);
  if (!lit) return;
  const ds = String(lit.n).split(''), h = Math.min(330 * f.s, f.h * .66), dw = h * .52, th = h * .2, gap = h * .3, base = Math.min(f.y + 560 * f.s, f.h * (small() ? .84 : .86)), W = ds.length * dw + (ds.length - 1) * gap; let x = f.w / 2 - W / 2;
  const rise = RM ? 0 : (1 - (1 - Math.pow(1 - clamp(e * 2.4), 3))) * h * .5;
  sx.globalCompositeOperation = 'screen'; const gl = sx.createRadialGradient(f.w / 2, base - h * .45, 0, f.w / 2, base - h * .45, h * 1.7); gl.addColorStop(0, `rgba(255,190,96,${.42 * on})`); gl.addColorStop(1, 'rgba(255,170,70,0)'); sx.fillStyle = gl; sx.fillRect(0, 0, f.w, f.h); sx.globalCompositeOperation = 'source-over';
  sx.fillStyle = 'rgba(4,6,14,.45)'; sx.beginPath(); sx.ellipse(f.w / 2, base + th * .62, W * .62 + th, th * .34, 0, 0, 7); sx.fill();
  sx.lineJoin = sx.lineCap = 'round'; const all = [];
  ds.forEach(n => {
    const P = G[n][0].map(([a, b]) => [x + a * dw, base - h + b * h - (th * .1) + rise]), trace = (dx, dy) => { sx.beginPath(); P.forEach(([a, b], i) => i ? sx.lineTo(a + dx, b + dy) : sx.moveTo(a + dx, b + dy)); sx.stroke(); };
    sx.lineWidth = th * 1.16; for (let i = 7; i > 0; i--) { sx.strokeStyle = i === 7 ? '#6d6a70' : '#a7a2a4'; trace(i * th * .035, i * th * .02); }
    sx.strokeStyle = '#f7f3ee'; trace(0, 0); sx.lineWidth = th * .8; sx.strokeStyle = '#d9d1cb'; trace(0, 0); sx.lineWidth = th * .7; sx.strokeStyle = `rgb(${214 + 24 * on},${204 - 12 * on},${196 - 58 * on})`; trace(0, 0);
    all.push(...bulbs(P, th * .52)); x += dw + gap; });
  let busy = false;
  all.forEach(([a, b], i) => { const at = .3 + i / all.length * .55, q = RM ? 1 : clamp((e - at) / .1), fl = q > 0 && q < 1 ? (hash(i, Math.floor(now / 40)) > .4 ? 1 : .3) : q; if (q < 1) busy = true;
    if (fl > 0) { sx.globalCompositeOperation = 'lighter'; const r = th * .5, g = sx.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(255,190,96,${.3 * fl})`); g.addColorStop(1, 'rgba(255,170,60,0)'); sx.fillStyle = g; sx.fillRect(a - r, b - r, r * 2, r * 2); sx.globalCompositeOperation = 'source-over'; }
    sx.fillStyle = fl > .5 ? '#fff6dd' : '#8f8780'; sx.beginPath(); sx.arc(a, b, th * .15, 0, 7); sx.fill(); });
  if (!RM && (e < 1 || busy)) sraf = requestAnimationFrame(drawShow);
}
const redraw = () => { if (!sraf) sraf = requestAnimationFrame(drawShow); };

/* ---------- dates ---------- */
const now0 = new Date(), today = new Date(now0.getFullYear(), now0.getMonth(), now0.getDate()), key = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const MO = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const long = d => `${WD[d.getDay()]}, ${MO[d.getMonth()]} ${d.getDate()}`, short = d => `${WD[d.getDay()].slice(0, 3)}, ${MO[d.getMonth()].slice(0, 3)} ${d.getDate()}, ${d.getFullYear()}`;
const marks = new Map();                           // what the owner's view changed
const booked = d => { const k = key(d); if (marks.has(k)) return marks.get(k); const w = d.getDay(), far = (d - today) / 864e5, q = hash(d.getMonth() * 31 + d.getDate(), d.getFullYear() % 97 + 3); return q < ([.5, .1, .12, .1, .2, .42, .7][w]) * (far > 75 ? .35 : far > 40 ? .65 : 1); };
const LAST = 11; let mo = 0, sel = null, owner = false;
const weeks = $('.weeks'), tell = $('.tell'), picked = $('.picked'), monthAt = i => new Date(today.getFullYear(), today.getMonth() + i, 1);
const lastDay = new Date(today.getFullYear(), today.getMonth() + LAST + 1, 0);
if (today.getDate() > 24) mo = 1;                  // a nearly finished month is not a useful first view
function build(dir) {
  const a = monthAt(mo), y = a.getFullYear(), m = a.getMonth(), n = new Date(y, m + 1, 0).getDate(), lead = a.getDay(); $('#month').textContent = `${MO[m]} ${y}`;
  $$('.nav').forEach(b => b.setAttribute('aria-disabled', String(+b.dataset.m < 0 ? mo <= 0 : mo >= LAST))); weeks.replaceChildren();
  for (let i = 0; i < Math.ceil((lead + n) / 7); i++) { const r = document.createElement('div'); r.className = 'wk'; for (let c = 0; c < 7; c++) { const k = i * 7 + c - lead + 1; if (k < 1 || k > n) { const s = document.createElement('span'); s.className = 'day none'; r.append(s); continue; } const b = document.createElement('button'); b.type = 'button'; b.className = 'day'; b._d = new Date(y, m, k); b.append(String(k), document.createElement('small')); r.append(b); } weeks.append(r); }
  paint(); if (dir && !RM && M) $$('.wk', weeks).forEach((r, i) => M.animate(r, { transform: [`translateX(${(i % 2 ? -1 : 1) * 104}%)`, 'translateX(0%)'] }, { duration: .5, delay: i * .045, ease: EASE }));
}
function paint() {
  let first = null; $$('button.day', weeks).forEach(b => { const d = b._d, past = d < today, bk = booked(d), on = sel && +d === +sel; b.classList.toggle('past', past); b.classList.toggle('bk', bk); b.lastChild.textContent = bk ? 'Booked' : ''; b.setAttribute('aria-pressed', String(!!on)); b.setAttribute('aria-disabled', String(past)); b.setAttribute('aria-label', `${long(d)}, ${past ? 'past' : bk ? 'booked' : 'open'}`); b.tabIndex = -1; if (on) first = b; });
  first = first || $$('button.day', weeks).find(b => b._d >= today) || $('button.day', weeks); if (first) first.tabIndex = 0;
}
const nextOpen = d => { const x = new Date(d); for (let i = 0; i < 400; i++) { x.setDate(x.getDate() + 1); if (x > lastDay) return null; if (!booked(x)) return x; } return null; };
function pick(d, quiet) { sel = d; paint(); if (d) { lit = { n: d.getDate(), t0: performance.now() }; picked.textContent = long(d); if (!quiet) { tell.textContent = `${long(d)} is open.`; const q = document.createElement('button'); q.type = 'button'; q.className = 'more'; q.textContent = 'Continue'; q.onclick = () => form.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); tell.append(q); } } else { lit = null; picked.textContent = 'Choose an open date'; } redraw(); write(); }
function goTo(d) { const i = (d.getFullYear() - today.getFullYear()) * 12 + d.getMonth() - today.getMonth(); if (i !== mo) { const dir = i > mo ? 1 : -1; mo = clamp(i, 0, LAST); build(dir); } }
weeks.addEventListener('click', e => {
  const b = e.target.closest('button.day'); if (!b) return; const d = b._d; if (d < today) { tell.textContent = 'That date has passed.'; return; }
  if (owner) { const v = !booked(d); marks.set(key(d), v); nearest(); if (v && sel && +sel === +d) pick(null); else paint(); tell.textContent = `${long(d)} is now ${v ? 'booked. Guests can no longer request it' : 'open again'}.`; if (!RM && M) M.animate(b, { transform: [`translateX(${v ? -100 : 100}%)`, 'translateX(0%)'] }, { duration: .35, ease: EASE }); return; }
  if (booked(d)) { const n = nextOpen(d); tell.textContent = `${long(d)} is booked. `; if (n) { const q = document.createElement('button'); q.type = 'button'; q.textContent = `Try ${long(n)}`; q.onclick = () => { goTo(n); pick(n); }; tell.append(q); } if (!RM && M) M.animate(b, { transform: ['translateX(0px)', 'translateX(-6px)', 'translateX(5px)', 'translateX(0px)'] }, { duration: .28 }); return; }
  pick(d);
});
weeks.addEventListener('keydown', e => { const s = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], b = e.target.closest('button.day'); if (!s || !b) return; e.preventDefault(); const d = new Date(b._d); d.setDate(d.getDate() + s); if (d < monthAt(0) || d > lastDay) return; goTo(d); const t = $$('button.day', weeks).find(x => +x._d === +d); if (t) { $$('button.day', weeks).forEach(x => x.tabIndex = -1); t.tabIndex = 0; t.focus(); } });
$$('.nav').forEach(b => b.addEventListener('click', () => { const s = +b.dataset.m; if (mo + s < 0 || mo + s > LAST) return; mo += s; build(s); }));
{ let x0 = null, y0 = 0; weeks.addEventListener('pointerdown', e => { x0 = e.pointerType === 'mouse' ? null : e.clientX; y0 = e.clientY; }); weeks.addEventListener('pointerup', e => { if (x0 === null) return; const dx = e.clientX - x0; if (Math.abs(dx) > 60 && Math.abs(e.clientY - y0) < 40) $(`.nav[data-m="${dx < 0 ? 1 : -1}"]`).click(); x0 = null; }); weeks.style.touchAction = 'pan-y'; }
const sw = $('.sw'), onBar = $('.on-bar'); function setOwner(v) { owner = v; sw.setAttribute('aria-pressed', String(v)); sw.textContent = v ? "Turn off the owner's view" : "Try the owner's view"; onBar.hidden = !v; tell.textContent = v ? 'Changes are not saved in this sample.' : ''; paint(); }
sw.addEventListener('click', () => { setOwner(!owner); if (owner) $('.cal').scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); }); $('.done').addEventListener('click', () => { setOwner(false); });
/* three nearest open dates, right on the first screen */
function nearest() { const box = $('.nx'); box.replaceChildren(); let d = new Date(today); for (let i = 0; i < 3; i++) { d = nextOpen(d); if (!d) break; const t = d, b = document.createElement('button'), a = document.createElement('span'), n = document.createElement('b'); b.type = 'button'; a.textContent = `${WD[t.getDay()].slice(0, 3)}, ${MO[t.getMonth()].slice(0, 3)}`; n.textContent = t.getDate(); b.setAttribute('aria-label', long(t)); b.append(a, n); b.onclick = () => { goTo(t); pick(t); toDates(small() ? $('.pair') : null); }; box.append(b); } }

/* ---------- request ---------- */
const form = $('.req'), heads = $('#heads'), msg = $('#msg');
const val = n => form.elements[n] && form.elements[n].value || '', count = () => { const n = parseInt(heads.value.replace(/\D/g, ''), 10); return n > 0 ? Math.min(n, 9999) : 0; };
const OCC = { Birthday: 'Birthday po', Debut: 'Debut po', Reunion: 'Reunion po', 'Company outing': 'Company outing po', 'Family swim': 'Family swim po' };
function text() { const t = val('time'), o = OCC[val('occ')], n = count(), when = sel ? `available ang ${short(sel)}${t ? ` (${t})` : ''}` : 'may bakante pa po kayong date'; const who = o && n ? ` ${o}, mga ${n} na tao.` : o ? ` ${o}.` : n ? ` Mga ${n} po kami.` : ''; return `Magandang araw po, Angels Ville. Itatanong ko lang po kung ${when}.${who} Magkano po ang rate? Maraming salamat po.`; }
function write() { const t = text(), q = encodeURIComponent(t); msg.textContent = t; $('#go').href = `https://m.me/61567764752026?text=${q}`; $('#wa').href = `https://wa.me/639919788269?text=${q}`; }
form.addEventListener('submit', e => e.preventDefault()); form.addEventListener('change', write);
heads.addEventListener('input', () => { const v = heads.value.replace(/\D/g, '').slice(0, 4); if (v !== heads.value) heads.value = v; write(); });
$$('.step button').forEach(b => b.addEventListener('click', () => { const n = clamp(count() + +b.dataset.n, 0, 9999); heads.value = n || ''; write(); }));
$('#go').addEventListener('click', async () => { let ok = false; try { await navigator.clipboard.writeText(text()); ok = true; } catch (e) {} $('.note').textContent = ok ? 'Message copied. If the chat opens empty, paste it there.' : 'If the chat opens empty, copy the message above.'; });

build(); nearest(); { let d = new Date(Math.max(+today, +monthAt(mo))); const end = new Date(d.getFullYear(), d.getMonth() + 1, 0), c = []; for (const x = new Date(d); x <= end; x.setDate(x.getDate() + 1)) if (!booked(x)) c.push(new Date(x)); d = c.find(x => x.getDay() === 6 && x.getDate() > 9) || c.find(x => [5, 0].includes(x.getDay()) && x.getDate() > 9) || c.find(x => x.getDate() > 9) || c[0] || d; goTo(d); pick(booked(d) ? null : d, true); }
new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { if (lit) lit.t0 = performance.now(); redraw(); if (ims[3]) o.disconnect(); } }, { threshold: .4 }).observe(show);
new ResizeObserver(() => redraw()).observe(show); new ResizeObserver(() => { if (ims[0]) drawHero(performance.now()); }).observe(cv);

/* ---------- rate, lanes, header ---------- */
if (!RM && M) {
  M.inView('.big6', el => { M.animate(50, 100, { duration: 1, ease: EASE, onUpdate: v => el.style.fontStretch = v + '%' }); }, { amount: .4 });
  M.scroll(M.animate('.rate figure img', { transform: ['translateY(-6%)', 'translateY(6%)'] }, { ease: 'linear' }), { target: $('.rate figure'), offset: ['start end', 'end start'] });
  $$('.inc li').forEach((l, i) => M.inView(l, () => { M.animate(l, { transform: [`translateX(${i % 2 ? 40 : -40}%)`, 'translateX(0%)'], opacity: [0, 1] }, { duration: .55, ease: EASE }); }, { amount: .2 }));
}
const lanes = $$('.lane'); function moveLanes() { for (const l of lanes) { const r = l.parentNode.getBoundingClientRect(), over = Math.max(0, l.scrollWidth - root.clientWidth); const k = RM ? 0 : clamp((innerHeight - l.offsetTop - r.top) / (innerHeight + l.offsetHeight)); l.style.transform = `translateX(${-(l.dataset.dir > 0 ? k : 1 - k) * over}px)`; } }
if (RM) lanes.forEach(l => { l.style.width = 'auto'; l.style.overflowX = 'auto'; }); else { addEventListener('scroll', moveLanes, { passive: true }); addEventListener('resize', moveLanes); addEventListener('load', moveLanes); moveLanes(); }
{ const top = $('.top'), dates = $('#dates'), bar = $('.bar'); let y0 = scrollY; const f = () => { const y = scrollY, r = dates.getBoundingClientRect(), inside = r.top < 80 && r.bottom > 120; bar.classList.toggle('on', hero.getBoundingClientRect().bottom < innerHeight * .35 && !(r.top < innerHeight * .7 && r.bottom > innerHeight * .5)); if (Math.abs(y - y0) < 8 && !inside) return; top.classList.toggle('up', inside || y > y0 && y > innerHeight * .7); y0 = y; }; addEventListener('scroll', f, { passive: true }); }
function toDates(where) { const d = $('#dates'); (where || d).scrollIntoView({ behavior: 'instant', block: 'start' }); d.focus({ preventScroll: true }); if (!RM && M) $$('.wk', weeks).forEach((r, i) => M.animate(r, { transform: [`translateX(${(i % 2 ? -1 : 1) * 104}%)`, 'translateX(0%)'] }, { duration: .6, delay: .1 + i * .06, ease: EASE })); }
$$('a[href="#dates"]').forEach(a => a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); toDates(null); }));

/* ---------- photo viewer, phone Back closes it ---------- */
const view = $('.view'), pics = $$('.lane button'); let at = 0;
const put = i => { at = (i + pics.length) % pics.length; const s = $('img', pics[at]), v = $('img', view); v.src = s.src; v.alt = s.alt; $('p', view).textContent = $('span', pics[at]).textContent; if (!RM && M) M.animate(v, { clipPath: ['inset(0 0 100% 0)', 'inset(0 0 0% 0)'] }, { duration: .4, ease: EASE }); };
pics.forEach((b, i) => b.addEventListener('click', () => { if (view.open) return; put(i); view.showModal(); try { history.pushState({ v: 1 }, ''); } catch (e) {} }));
const shut = () => { if (view.open) view.close(); }; addEventListener('popstate', shut);
view.addEventListener('close', () => { if (history.state && history.state.v) history.back(); pics[at].focus({ preventScroll: true }); });
view.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; +b.dataset.v ? put(at + +b.dataset.v) : shut(); });
view.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') put(at - 1); if (e.key === 'ArrowRight') put(at + 1); });
})();
