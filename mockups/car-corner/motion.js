/* Car Corner motion: everything here is driving. The page is complete without this file.
   No hidden start states: each piece is only displaced at the moment its animation starts. */
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE = 'cubic-bezier(.22,1,.36,1)', BRAKE = 'cubic-bezier(.1,.7,.3,1)';
  const roads = $('#roads'), panels = $$('.road');

  /* ---------- odometer: turn the digits from `prev` to the text already in the element ---------- */
  function roll(el, prev, ms, turns = 0){
    if (calm || !el) return;
    const text = el.dataset.text || el.textContent, old = prev.padStart(text.length, '0').slice(-text.length);
    el.dataset.text = text;
    const box = document.createElement('span'); box.className = 'reels'; box.setAttribute('aria-hidden', 'true');
    let left = 0; const done = () => { if (!--left && box.isConnected) { el.textContent = text; delete el.dataset.text; } };
    [...text].forEach((ch, i) => {
      const reel = box.appendChild(document.createElement('span')); reel.className = 'reel';
      const from = /\d/.test(old[i]) ? +old[i] : 0, to = +ch;
      if (!/\d/.test(ch) || (from === to && !turns)) { reel.textContent = ch; return; }
      const steps = to >= from || turns ? to - from + 10 * (turns * i + (to < from ? 1 : 0)) : to - from;
      const n = Math.abs(steps), dir = Math.sign(steps);
      if (!n) { reel.textContent = ch; return; }
      const seq = Array.from({ length:n + 1 }, (_, k) => (((from + dir * k) % 10) + 10) % 10);
      if (dir < 0) seq.reverse();
      const strip = reel.appendChild(document.createElement('i')); strip.innerHTML = seq.join('<br>');
      const far = `translateY(${-n * 1.2}em)`;
      left++;
      strip.animate({ transform: dir > 0 ? ['none', far] : [far, 'none'] }, { duration:ms, easing:EASE, fill:'both' }).onfinish = done;
    });
    if (left) el.replaceChildren(box); else delete el.dataset.text;
  }

  /* ---------- the three roads keep travelling ---------- */
  // Each photo is laid twice, half a lap apart. The upper copy dissolves in and out while the lower one
  // starts again, so the view only ever moves forwards.
  const TRAVEL = {
    coast:['scale(1.24) translateX(8.5%)', 'scale(1.24) translateX(-8.5%)'],
    ridge:['scale(1.26) translateY(-9%)', 'scale(1.26) translateY(9%)'],
    valley:['scale(1)', 'scale(1.5)'],
  };
  const LAP = 14000, trips = new Map();
  let line = null, picked = false;
  const holds = new Set();                      // reasons the auto-advance waits: hover, focus, away, button
  const resting = () => holds.has('away') || holds.has('button');
  function sync(){
    if (line) holds.size || picked ? line.pause() : line.play();
    trips.forEach(list => list.forEach(a => resting() ? a.pause() : a.play()));
    roads.classList.toggle('cruise', !holds.size && !picked);
  }
  const hold = (why, on) => { on ? holds.add(why) : holds.delete(why); sync(); };

  function opened(p){
    if (calm) return;
    trips.forEach((list, key) => list.forEach(a => a.updatePlaybackRate(key === p.dataset.road ? 1.3 : 1)));
    if (p !== opened.last) p.querySelector('.road-txt').animate(
      { transform:['translateX(-70px)', 'none'], opacity:[0, 1] }, { duration:420, easing:EASE });
    if (!picked && (p !== opened.last || !line)) {
      line?.cancel();
      line = p.querySelector('.prog').animate({ transform:['scaleX(0)', 'scaleX(1)'] }, { duration:6500 });
      line.onfinish = () => { line = null; opened.next(); };
    }
    opened.last = p; sync();
  }
  opened.next = () => {
    const p = panels[(panels.indexOf(opened.last) + 1) % panels.length];
    panels.forEach(x => x.classList.toggle('open', x === p)); opened(p);
  };
  function pickedRoad(p){
    if (calm) return;
    picked = true; line?.cancel(); line = null; sync();
    const km = p.querySelector('.km'); roll(km, '000', 1100, 1);
  }

  /* ---------- sketch map: the route draws itself behind a car ---------- */
  let trip = 0;
  function drive(){
    const path = $('#m-on'), car = $('#m-car'), len = path.getTotalLength(), id = ++trip;
    car.style.display = '';
    const at = t => {
      const d = len * t, a = path.getPointAtLength(Math.max(0, d - 2)), b = path.getPointAtLength(Math.min(len, d + 2)), c = path.getPointAtLength(d);
      car.setAttribute('transform', `translate(${c.x} ${c.y}) rotate(${Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI})`);
      path.style.strokeDashoffset = 1 - t;
    };
    if (calm) return at(1);
    let t0; const ms = 1400 + len * 1.6;
    const step = now => {
      if (id !== trip) return;
      t0 ??= now; const x = Math.min(1, (now - t0) / ms); at(x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2);
      if (x < 1) requestAnimationFrame(step);
    };
    at(0); requestAnimationFrame(step);
  }

  /* ---------- fleet: rows pull in from the right, and close up when filtered ---------- */
  const pullIn = (r, i = 0) => {
    const o = { duration:720, delay:i * 60, easing:BRAKE, fill:'backwards' };
    r.animate({ transform:['translateX(75vw)', 'none'] }, o);
    r.querySelector('.pic').animate({ transform:['translateX(120px) skewX(-10deg)', 'translateX(-5px) skewX(4deg)', 'none'], offset:[0, .7, 1] }, { ...o, duration:950 });
  };
  let sorting = 0;
  async function filter(rows, stays){
    const id = ++sorting;
    if (calm) return rows.forEach(r => { r.hidden = !stays(r); });
    const was = new Map(rows.filter(r => !r.hidden).map(r => [r, r.getBoundingClientRect().top]));
    const out = [...was.keys()].filter(r => !stays(r));
    const exits = out.map(r => r.animate({ transform:['none', 'translateX(-45vw)'], opacity:[1, 0] }, { duration:200, easing:'ease-in', fill:'forwards' }));
    await Promise.allSettled(exits.map(a => a.finished));
    exits.forEach(a => a.cancel());
    if (id !== sorting) return;
    rows.forEach(r => { r.hidden = !stays(r); });
    let n = 0;
    rows.filter(stays).forEach(r => {
      if (!was.has(r)) return pullIn(r, n++);
      const dy = was.get(r) - r.getBoundingClientRect().top;
      if (dy) r.animate({ transform:[`translateY(${dy}px)`, 'none'] }, { duration:380, easing:EASE });
    });
  }

  window.Motion = { roll, opened, picked:pickedRoad, drive, filter };
  drive();
  if (calm) return;

  panels.forEach(p => {
    const img = p.querySelector('img'), top = img.cloneNode(); top.alt = '';
    top.removeAttribute('fetchpriority'); img.after(top);
    const o = { duration:LAP, iterations:Infinity }, transform = TRAVEL[p.dataset.road];
    trips.set(p.dataset.road, [
      img.animate({ transform }, { ...o, iterationStart:.3 }),
      top.animate({ transform }, { ...o, iterationStart:.8 }),
      top.animate({ opacity:[0, 0, 1, 1, 0, 0], offset:[0, .2, .32, .68, .8, 1] }, { ...o, iterationStart:.8 }),
    ]);
    p.append(Object.assign(document.createElement('span'), { className:'prog' }));
  });

  const btn = Object.assign(document.createElement('button'), { type:'button', className:'hold' });
  const face = on => { btn.setAttribute('aria-label', on ? 'Play the moving photos' : 'Pause the moving photos');
    btn.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${on ? 'M3 1l11 7-11 7z' : 'M2 1h4v14H2zM10 1h4v14h-4z'}"/></svg>`; };
  face(false); roads.append(btn);
  btn.addEventListener('click', () => { const on = !holds.has('button'); hold('button', on); face(on); });

  roads.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hold('hover', true); });
  roads.addEventListener('pointerleave', () => hold('hover', false));
  roads.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') hold('hover', true); });
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') hold('hover', false); });
  addEventListener('pointercancel', () => hold('hover', false));
  roads.addEventListener('focusin', e => { if (e.target.matches('.road:focus-visible')) hold('focus', true); });
  roads.addEventListener('focusout', () => hold('focus', false));
  let seen = true; const away = () => hold('away', !seen || document.hidden);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; away(); }).observe(roads);
  document.addEventListener('visibilitychange', away);
  opened.last = panels[0]; opened(panels[0]);

  /* ---------- scroll moments ---------- */
  // story photos keep driving in their own direction as the page moves past them
  const VIEWS = {
    's-coast':['scale(1.2) translateX(-7.5%)', 'scale(1.2) translateX(7.5%)'],
    's-ridge':['scale(1.3) translateY(-10.5%)', 'scale(1.3) translateY(10.5%)'],
    's-valley':['scale(1)', 'scale(1.3)'],
  };
  const passing = Object.entries(VIEWS).map(([cls, transform]) => {
    const frame = $(`.${cls} .frame`), img = frame.firstElementChild;
    if (cls === 's-valley') img.style.transformOrigin = '45% 62%';
    if (window.ViewTimeline) { img.animate({ transform }, { timeline:new ViewTimeline({ subject:frame }), fill:'both' }); return null; }
    const a = img.animate({ transform }, { duration:1000, fill:'both' }); a.pause(); return { frame, a };
  }).filter(Boolean);
  if (passing.length) {
    let due = false;
    const place = () => { due = false; passing.forEach(({ frame, a }) => { const r = frame.getBoundingClientRect();
      a.currentTime = 1000 * Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height))); }); };
    addEventListener('scroll', () => { if (!due) { due = true; requestAnimationFrame(place); } }, { passive:true });
    place();
  }
  const once = (els, fn, margin = '0px') => {
    const io = new IntersectionObserver(es => es.filter(e => e.isIntersecting).forEach((e, i) => { io.unobserve(e.target); fn(e.target, i); }), { rootMargin:margin });
    els.forEach(el => io.observe(el));
  };
  once($$('#cars tr'), pullIn);
  once($$('.count'), el => roll(el, '', 1200, 1), '0px 0px -14% 0px');
  once([$('.map svg')], drive, '0px 0px -35% 0px');
  once([$('.foot-big')], el => el.animate([
    { transform:'translateX(-110vw) skewX(-18deg)', easing:BRAKE }, { transform:'translateX(1.4vw) skewX(6deg)', offset:.68, easing:'ease-in-out' }, { transform:'none' }], { duration:1250 }));
})();
