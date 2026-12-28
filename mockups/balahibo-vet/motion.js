// Balahibo motion: the hero dog (breathing, head tilt, ear flick), animals arriving, colour wipes, prices and form steps.
// Everything here is optional: without it, or with reduced motion on, the page is complete and still.
(() => {
  window.balahiboMotion = true;
  const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion:reduce)');
  if (!root.classList.contains('mo')) return;
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  calm.addEventListener('change', () => { if (calm.matches) { root.classList.remove('mo'); stop(); $('#still').hidden = true; } });
  const on = () => root.classList.contains('mo');
  const ready = (img, ms) => Promise.race([img.complete && img.naturalWidth ? img.decode().catch(() => {}) : new Promise(r => { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); }), new Promise(r => setTimeout(r, ms))]);

  // Hero dog
  const hero = $('.hero'), brs = $$('.hero .br'), head = $('.l-head'), ear = $('.l-ear'), btn = $('#still');
  let raf = 0, seen = true, paused = false, last = 0, t = 0;
  let rot = 0, vel = 0, look = 0, lookUntil = 0, idle = 0, nextIdle = 0, flick = -1, nextFlick = 1.6;
  const IDLE = [-3.6, 1.2, 3.2, -1.5, 3.8, 0]; let turn = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(.04, (now - (last || now)) / 1000); last = now; t += dt;
    if (t > nextIdle) { idle = IDLE[turn++ % IDLE.length]; nextIdle = t + 2.1 + (turn * 7 % 5) * .35; }
    if (t > nextFlick) { flick = t; nextFlick = t + 3.4 + (turn * 3 % 4) * .6; }
    const aim = t < lookUntil ? look : idle;
    vel += ((aim - rot) * 26 - vel * 6.4) * dt; rot += vel * dt;
    const breath = Math.sin(t * 1.75), f = t - flick;
    const twitch = flick >= 0 && f < .7 ? Math.sin(f * 27) * Math.exp(-f * 5.5) * 7 : 0;
    const b = `scale(${(1 + breath * .003).toFixed(5)},${(1.006 + breath * .006).toFixed(5)})`;
    brs.forEach(el => { el.style.transform = b; });
    head.style.transform = `translateY(${(breath * -.12).toFixed(3)}%) rotate(${rot.toFixed(3)}deg)`;
    ear.style.transform = `rotate(${(twitch - vel * .22).toFixed(3)}deg)`;
  }
  const stop = () => { cancelAnimationFrame(raf); raf = 0; last = 0; };
  const go = () => { if (!raf && seen && !paused && !document.hidden && on() && hero.classList.contains('up')) raf = requestAnimationFrame(frame); };
  const aimAt = (e, secs) => {
    const r = $('.dog').getBoundingClientRect();
    look = Math.max(-4.5, Math.min(4.5, (e.clientX - r.left - r.width * .46) / r.width * 6)); lookUntil = t + secs;
  };
  hero.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') aimAt(e, 2.5); });
  hero.addEventListener('pointerdown', e => { if (e.target.closest('a,button')) return; aimAt(e, 1.8); if (Math.abs(look) < 2.5) look = look < 0 ? -4 : 4; flick = t; nextFlick = t + 4; });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; seen ? go() : stop(); }).observe(hero);
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : go());
  btn.hidden = false;
  btn.addEventListener('click', () => {
    paused = !paused; btn.setAttribute('aria-pressed', paused); paused ? stop() : go();
  });
  ready($('figure.dog img'), 3000).then(() => { hero.classList.add('up'); setTimeout(go, 1080); });

  // Run something once, when an element is properly in view
  const once = (els, amount, fn) => {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } }), { threshold: amount });
    els.forEach(el => io.observe(el));
  };

  // Animals arrive, then answer a tap or a passing mouse
  const HELLO = {
    pink: [{ transform: 'none' }, { transform: 'translateY(-2.4%) rotate(1.2deg)' }, { transform: 'none' }, { transform: 'translateY(-1.2%) rotate(-.8deg)' }, { transform: 'none' }],
    green: [{ transform: 'none' }, { transform: 'rotate(-3deg)' }, { transform: 'rotate(3deg)' }, { transform: 'rotate(-2deg)' }, { transform: 'rotate(1.5deg)' }, { transform: 'none' }],
    orange: [{ transform: 'none' }, { transform: 'translateY(14%)' }, { transform: 'translateY(12%) rotate(-2.5deg)' }, { transform: 'scale(.985,1.025)' }, { transform: 'none' }],
    sky: [{ transform: 'none' }, { transform: 'translate(1.5%,2%) rotate(3deg)' }, { transform: 'translate(1.5%,2%) rotate(3deg)' }, { transform: 'none' }],
    mint: [{ transform: 'none' }, { transform: 'rotate(10deg)' }, { transform: 'rotate(-3deg)' }, { transform: 'rotate(9deg)' }, { transform: 'none' }]
  };
  const pics = $$('.pic');
  once(pics, .3, p => ready($('img', p), 2500).then(() => {
    p.classList.add('in');
    const kind = Object.keys(HELLO).find(k => p.closest('.' + k)), el = kind === 'mint' ? $('.arm', p) : $('.act', p);
    let hi;
    const greet = () => { if (!on() || el.getAnimations().some(a => a.playState === 'running') || hi?.playState === 'running') return; hi = el.animate(HELLO[kind], { duration: kind === 'mint' ? 1500 : 900, easing: 'ease-in-out' }); };
    p.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') greet(); });
    p.addEventListener('click', greet);
  }));

  // Each colour swells over the one before it
  const wipes = $$('.wipe'); let queued = false;
  const sweep = () => {
    queued = false; const vh = innerHeight;
    for (const w of wipes) { const y = w.getBoundingClientRect().top / vh; if (y > -.2 && y < 1.4) w.style.setProperty('--s', on() ? Math.max(0, Math.min(1, (y - .35) / .5)).toFixed(3) : 0); }
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(sweep); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); sweep();

  // Prices tick up to their amount. Same number of digits all the way, so nothing shifts.
  const tick = (el, wait) => {
    const node = [...el.childNodes].find(n => n.nodeType === 3 && /\d/.test(n.data)); if (!node) return;
    const full = node.data, end = Number(full.replace(/\D/g, '')), from = 10 ** (String(end).length - 1), t0 = performance.now() + wait;
    const put = v => { node.data = full.replace(/[\d,]+/, v.toLocaleString('en-PH')); };
    if (end <= from) return;
    const run = now => { const k = Math.max(0, Math.min(1, (now - t0) / 650)); if (k < 1 && on()) { put(Math.round((from + (end - from) * (1 - (1 - k) ** 3)) / 10) * 10); requestAnimationFrame(run); } else node.data = full; };
    requestAnimationFrame(run);
  };
  once([...$$('#menu li'), ...$$('#sizes tr'), ...$$('.rate')], .6, r => $$('.p, td, b', r).filter(e => /^₱/.test(e.textContent)).forEach((e, i) => tick(e, i * 90)));

  // Today's row lights up from the left
  once($$('.week'), .3, w => w.classList.add('lit'));

  // Form steps slide sideways
  addEventListener('formstep', e => {
    if (on()) e.detail.el.animate([{ transform: `translateX(${e.detail.dir * 56}px)`, opacity: .15 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' });
  });
})();
