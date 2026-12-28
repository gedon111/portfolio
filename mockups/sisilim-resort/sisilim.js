// Sisilim Garden Resort (sample): availability calendar, price estimate and booking summary. Nothing is sent anywhere.
(() => {
  const $ = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), EASE = 'cubic-bezier(.22,1,.36,1)';
  const move1 = (el, frames, ms, more) => !calm.matches && el.animate ? el.animate(frames, { duration: ms, easing: EASE, ...more }) : null;
  const RATES = { day: [6000, 8000], night: [8000, 10000], both: [13000, 16000] };
  const STAY = { day: 'Day swim, 8 AM to 5 PM', night: 'Overnight, 7 PM to 6 AM', both: 'Day and night, 8 AM to 6 AM the next day' };
  const INCLUDED = 30, EXTRA = 150, MAX = 50, MONTHS = 6;
  const peso = n => '₱' + n.toLocaleString('en-PH');
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const long = d => d.toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const short = d => d.toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric' });

  // Philippine date, whatever the visitor's clock is set to.
  const [ty, tm, td] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date()).split('-').map(Number);
  const today = new Date(ty, tm - 1, td);
  const first = plus(today, 1); // no same-day requests
  const last = new Date(ty, tm - 1 + MONTHS, 0);

  // Easter (Gregorian), for Holy Week.
  const easter = y => {
    const a = y % 19, b = y / 100 | 0, c = y % 100, h = (19 * a + b - (b >> 2) - ((b - ((b + 8) / 25 | 0) + 1) / 3 | 0) + 15) % 30;
    const l = (32 + 2 * (b % 4) + 2 * (c >> 2) - h - c % 4) % 7, m = (a + 11 * h + 22 * l) / 451 | 0, n = h + l - 7 * m + 114;
    return new Date(y, (n / 31 | 0) - 1, n % 31 + 1);
  };
  const FIXED = ['01-01', '04-09', '05-01', '06-12', '11-01', '11-30', '12-08', '12-24', '12-25', '12-30', '12-31'];
  const holiday = d => FIXED.includes(iso(d).slice(5)) || [-3, -2].some(n => iso(plus(easter(d.getFullYear()), n)) === iso(d));
  const peak = d => [0, 5, 6].includes(d.getDay()) || holiday(d);

  // Sample bookings: made up from the date itself so they stay the same between visits. A real site reads the owner's calendar.
  const open = d => {
    if (d < first || d > last) return { day: false, night: false };
    let h = 2166136261;
    for (const c of iso(d)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    h ^= h >>> 15; h = Math.imul(h, 2246822507); h = (h ^ h >>> 13) >>> 0;
    const busy = peak(d) ? 52 : 20;
    return { day: h % 100 >= busy, night: (h >>> 8) % 100 >= busy };
  };
  const can = (o, stay) => stay === 'both' ? o.day && o.night : o[stay];

  // Near the end of a month, start on the next one, where there is more to choose from.
  const start = plus(first, 9);
  let view = new Date(start.getFullYear(), start.getMonth(), 1), sel = null;
  const form = $('ask'), done = $('done'), grid = $('grid');
  const stay = () => form.elements.stay.value;

  // Running total under the form. It counts to its new value.
  let shown = 0, tick = 0;
  function total() {
    const g = Number(form.elements.guests.value), ok = sel && stay() && Number.isInteger(g) && g >= 1 && g <= MAX;
    cancelAnimationFrame(tick);
    if (!ok) { shown = 0; $('live').textContent = !sel ? 'Pick a date' : !stay() ? 'Choose a stay' : `1 to ${MAX} guests`; return; }
    const to = RATES[stay()][+peak(parse(sel))] + Math.max(0, g - INCLUDED) * EXTRA, from = shown, t0 = performance.now();
    if (from === to || calm.matches) { shown = to; $('live').textContent = peso(to); return; }
    const run = t => {
      const k = Math.min(1, Math.max(0, (t - t0) / 420)), e = 1 - (1 - k) ** 3;
      shown = k < 1 ? Math.round((from + (to - from) * e) / 50) * 50 : to;
      $('live').textContent = peso(shown);
      if (k < 1) tick = requestAnimationFrame(run);
    };
    run(t0);
  }

  function draw() {
    $('month').textContent = view.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' });
    $('prev').disabled = view <= first;
    $('nextm').disabled = new Date(view.getFullYear(), view.getMonth() + 1, 1) > last;
    grid.replaceChildren();
    const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    for (let n = 1; n <= days; n++) {
      const d = new Date(view.getFullYear(), view.getMonth(), n), o = open(d), b = document.createElement('button');
      b.type = 'button'; b.className = 'd'; b.dataset.date = iso(d); b.style.setProperty('--i', n);
      if (n === 1) b.style.gridColumnStart = d.getDay() + 1;
      b.append(n);
      if (d < first) { b.disabled = true; b.setAttribute('aria-label', `${long(d)}, past`); }
      else {
        const state = o.day && o.night ? 'day and overnight open' : o.day ? 'day open, overnight booked' : o.night ? 'day booked, overnight open' : 'fully booked';
        if (!o.day && !o.night) b.classList.add('full');
        b.setAttribute('aria-label', `${long(d)}, ${state}`);
        b.setAttribute('aria-pressed', String(sel === iso(d)));
        const p = document.createElement('span'); p.className = 'pips';
        [[o.day, 'D', 'dd'], [o.night, 'N', 'nn']].forEach(([v, t, c]) => { const i = document.createElement('i'); i.className = v ? `pip on ${c}` : 'pip'; if (v) i.textContent = t; p.append(i); });
        b.append(p);
      }
      grid.append(b);
    }
  }

  function showPicked() {
    const box = $('picked'), b = document.createElement('b'), t = document.createElement('span');
    form.querySelectorAll('[data-price]').forEach(e => { e.textContent = sel ? peso(RATES[e.dataset.price][+peak(parse(sel))]) : 'from ' + peso(RATES[e.dataset.price][0]); });
    form.querySelectorAll('[name=stay]').forEach(r => {
      r.disabled = !!sel && !can(open(parse(sel)), r.value);
      if (r.disabled) { r.checked = false; form.querySelector(`[data-price=${r.value}]`).textContent = 'Booked'; }
    });
    if (!sel) { b.textContent = 'No date yet'; t.textContent = 'Pick one on the calendar to see the exact rate.'; box.replaceChildren(b, t); return; }
    const d = parse(sel), o = open(d);
    b.textContent = long(d);
    if (o.day && o.night) t.textContent = 'Open for day swim and overnight.';
    else if (o.day) t.textContent = 'The day swim is open. Overnight is already booked.';
    else if (o.night) t.textContent = 'Overnight is open. The day swim is already booked.';
    else t.textContent = 'Fully booked, sorry.';
    box.replaceChildren(b, t);
    if (!o.day && !o.night) {
      let n = plus(d, 1);
      while (n <= last && !(open(n).day || open(n).night)) n = plus(n, 1);
      if (n <= last) {
        const go = document.createElement('button');
        go.type = 'button'; go.className = 'link'; go.style.justifySelf = 'start'; go.textContent = `Try ${short(n)} instead`;
        go.addEventListener('click', () => { pick(iso(n)); $('grid').querySelector('[aria-pressed=true]').focus(); });
        box.append(go);
      }
    }
  }

  function pick(date, choice) {
    sel = date;
    const d = parse(date);
    view = new Date(d.getFullYear(), d.getMonth(), 1);
    form.hidden = false; done.hidden = true; $('err').hidden = true;
    draw(); showPicked();
    grid.querySelector('[aria-pressed=true]').classList.add('new');
    move1($('picked'), [{ opacity: .2, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], 220);
    const o = open(d);
    if (choice && can(o, choice)) form.elements.stay.value = choice;
    else if (!stay() && o.day !== o.night) form.elements.stay.value = o.day ? 'day' : 'night';
    total();
  }

  const move = n => { view = new Date(view.getFullYear(), view.getMonth() + n, 1); draw(); move1(grid, [{ opacity: .35 }, { opacity: 1 }], 200); };
  $('prev').addEventListener('click', () => move(-1));
  $('nextm').addEventListener('click', () => move(1));
  grid.addEventListener('click', e => {
    const b = e.target.closest('.d');
    if (!b || b.disabled) return;
    pick(b.dataset.date);
    grid.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
  });
  grid.addEventListener('keydown', e => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], b = e.target.closest('.d');
    if (!step || !b) return;
    e.preventDefault();
    const d = plus(parse(b.dataset.date), step);
    if (d < first || d > last) return;
    if (d.getMonth() !== view.getMonth()) { view = new Date(d.getFullYear(), d.getMonth(), 1); draw(); }
    grid.querySelector(`[data-date="${iso(d)}"]`).focus();
  });

  // Above the calendar: the next three weekend dates with something open.
  for (let d = first, n = 0; n < 3 && d <= last; d = plus(d, 1)) {
    const o = open(d);
    if (![0, 6].includes(d.getDay()) || !(o.day || o.night)) continue;
    const li = document.createElement('li'), b = document.createElement('button'), t = document.createElement('b'), s = document.createElement('small'), date = iso(d);
    b.type = 'button'; t.textContent = short(d);
    s.textContent = o.day && o.night ? 'Day and overnight' : o.day ? 'Day swim only' : 'Overnight only';
    b.append(t, s); li.append(b); $('next').append(li);
    b.addEventListener('click', () => { pick(date); $('picked').scrollIntoView({ block: 'nearest' }); });
    n++;
  }

  // "This Saturday" answer.
  const sat = plus(first, (6 - first.getDay() + 7) % 7), so = open(sat);
  $('sat').textContent = `${long(sat)} is ${so.day && so.night ? 'open for both day swim and overnight' : so.day ? 'open for a day swim, but overnight is booked' : so.night ? 'open for overnight, but the day swim is booked' : 'fully booked'}. For other dates, use the calendar on this page.`;

  const choose = s => {
    form.hidden = false; done.hidden = true;
    if (sel && !can(open(parse(sel)), s)) { sel = null; draw(); }
    showPicked();
    form.elements.stay.value = s; total();
    $('dates').scrollIntoView();
  };
  document.querySelectorAll('[data-stay]').forEach(b => b.addEventListener('click', () => choose(b.dataset.stay)));
  // The hero button carries over whichever stay the visitor was looking at.
  $('hero-go').addEventListener('click', e => { e.preventDefault(); choose($('t-night').checked ? 'night' : 'day'); });

  // Photo walk: arrows go one photo at a time. Swipe, trackpad and arrow keys work without this.
  const strip = $('strip'), figs = [...strip.children], pad0 = () => parseFloat(getComputedStyle(strip).scrollPaddingLeft) || 0;
  const step = n => {
    const x = strip.scrollLeft + pad0(), at = figs.map(f => f.offsetLeft - strip.offsetLeft);
    const to = n > 0 ? at.find(a => a > x + 8) : at.filter(a => a < x - 8).pop();
    if (to !== undefined) strip.scrollTo({ left: to - pad0(), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const ends = () => { $('wprev').disabled = strip.scrollLeft < 8; $('wnext').disabled = strip.scrollLeft > strip.scrollWidth - strip.clientWidth - 8; };
  $('arrows').hidden = false;
  $('wprev').addEventListener('click', () => step(-1));
  $('wnext').addEventListener('click', () => step(1));
  strip.addEventListener('scroll', ends, { passive: true });
  addEventListener('resize', ends);
  ends();

  form.addEventListener('input', total);

  let text = '';
  form.addEventListener('submit', e => {
    e.preventDefault();
    const f = form.elements, guests = Number(f.guests.value), mobile = f.mobile.value.replace(/[\s()-]/g, '');
    let bad, msg;
    [f.guests, f.name, f.mobile].forEach(i => i.removeAttribute('aria-invalid'));
    if (!sel) { bad = grid.querySelector('.d:not(:disabled)'); msg = 'Pick a date on the calendar first.'; }
    else if (!stay()) { bad = form.querySelector('[name=stay]:not(:disabled)') || grid.querySelector('[aria-pressed=true]'); msg = bad.name ? 'Choose day swim, overnight, or both.' : 'That date is fully booked. Pick another one.'; }
    else if (!Number.isInteger(guests) || guests < 1 || guests > MAX) { bad = f.guests; msg = `We can take 1 to ${MAX} guests.`; }
    else if (!f.name.value.trim()) { bad = f.name; msg = 'Tell us your name.'; }
    else if (!/^(09|\+?639)\d{9}$/.test(mobile)) { bad = f.mobile; msg = 'Enter an 11-digit mobile number that starts with 09.'; }
    $('err').hidden = !bad;
    if (bad) { $('err').textContent = msg; if (bad.form && bad.type !== 'radio') bad.setAttribute('aria-invalid', 'true'); bad.focus(); return; }

    const d = parse(sel), base = RATES[stay()][+peak(d)], over = Math.max(0, guests - INCLUDED), total = base + over * EXTRA;
    const rows = [['Date', long(d)], ['Stay', STAY[stay()]], ['Guests', String(guests)], ['Occasion', f.occasion.value], ['Name', f.name.value.trim()], ['Mobile', f.mobile.value.trim()]];
    if (f.note.value.trim()) rows.push(['Note', f.note.value.trim()]);
    if (over) rows.push(['Extra guests', `${over} at ${peso(EXTRA)} each`]);
    rows.push(['Sample total', peso(total)]);
    $('sum').replaceChildren(...rows.map(([k, v]) => {
      const r = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = k; dd.textContent = v; r.append(dt, dd);
      if (k === 'Sample total') r.className = 'total';
      return r;
    }));
    text = 'Hello po, I would like to ask about this date:\n' + rows.map(r => r.join(': ')).join('\n');
    $('copied').textContent = '';
    form.hidden = true; done.hidden = false; done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'nearest' });
    move1(done, [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }], 420);
  });
  $('edit').addEventListener('click', () => { done.hidden = true; form.hidden = false; form.elements.guests.focus(); });
  $('copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(text); $('copied').textContent = 'Copied. You can paste it in a chat.'; }
    catch { $('copied').textContent = 'Copying is blocked here. Select the text above instead.'; }
  });

  draw(); showPicked(); total();

  /* ---- Motion. Everything below is extra: the page is complete without it. ---- */

  // Roll the digits of a price from one value to another, then put plain text back.
  function roll(el, from, ms = 1000, delay = 0) {
    const to = el.dataset.full || el.textContent;
    if (calm.matches || !el.animate) return;
    el.dataset.full = to;
    const old = from.padStart(to.length, '0').slice(-to.length), live = document.createElement('span'), show = document.createElement('span');
    live.className = 'vh'; live.textContent = to; show.setAttribute('aria-hidden', 'true');
    const runs = [];
    [...to].forEach((ch, i) => {
      const a = /\d/.test(old[i]) ? +old[i] : 0;
      if (!/\d/.test(ch) || a === +ch) { show.append(ch); return; }
      const b = +ch, box = document.createElement('span'), col = document.createElement('span'), list = [];
      for (let n = a; n !== b; n += Math.sign(b - a)) list.push(n);
      list.push(b);
      if (b < a) list.reverse();
      box.className = 'roll'; list.forEach(n => { const x = document.createElement('i'); x.textContent = n; col.append(x); });
      const hold = document.createElement('b'); hold.textContent = ch; box.append(hold, col); show.append(box);
      const end = `translateY(${-(list.length - 1) / list.length * 100}%)`, frames = [{ transform: 'translateY(0)' }, { transform: end }];
      if (b < a) frames.reverse();
      runs.push(col.animate(frames, { duration: ms, delay: delay + i * 45, easing: EASE, fill: 'both' }));
    });
    el.replaceChildren(live, show);
    const token = el.dataset.run = String(Math.random());
    Promise.all(runs.map(r => r.finished)).then(() => { if (el.dataset.run === token) el.textContent = to; }, () => {});
  }

  // Day to overnight: the price rolls while the light changes (the light itself is in water.js).
  const dayB = document.querySelector('.if-day b'), nightB = document.querySelector('.if-night b'), DAY = dayB.textContent, NIGHT = nightB.textContent;
  document.querySelector('.choose').addEventListener('change', () => $('t-night').checked ? roll(nightB, DAY, 1100) : roll(dayB, NIGHT, 900));

  // The photo walk has depth: each picture sits a little behind its frame and drifts as the row, or the page, moves.
  const frames = figs.map(f => f.firstElementChild), hero = document.querySelector('.hero');
  let queued = 0;
  const depth = () => {
    queued = 0;
    if (calm.matches) return;
    const H = innerHeight, W = innerWidth, y = scrollY;
    if (y < hero.offsetHeight + 60) hero.style.setProperty('--drift', `${Math.round(y * .22)}px`);
    const box = strip.getBoundingClientRect();
    if (box.top > H || box.bottom < 0) return;
    const v = ((box.top + box.height / 2) / H - .5) * .35;
    frames.forEach(f => {
      const r = f.getBoundingClientRect();
      if (r.right < -80 || r.left > W + 80) return;
      const p = Math.max(-1, Math.min(1, ((r.left + r.width / 2) / W - .5) * 1.1 + v));
      f.firstElementChild.style.transform = `translate3d(${(-p * 6.4).toFixed(2)}%,0,0) scale(1.14)`;
    });
  };
  const queue = () => { queued ||= requestAnimationFrame(depth); };
  addEventListener('scroll', queue, { passive: true }); strip.addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue);
  depth();

  // One-time moments as sections arrive: the frames open like shutters, the calendar marks light up in date order, the rates roll in.
  if ('IntersectionObserver' in window && !calm.matches) {
    const once = (el, margin, run) => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); run(); } }, { rootMargin: margin }); io.observe(el); };
    if (strip.getBoundingClientRect().top > innerHeight) {
      strip.classList.add('shut');
      once(strip, '0px 0px -12% 0px', () => { strip.classList.add('opening'); strip.classList.remove('shut'); });
    }
    once(grid, '0px 0px -25% 0px', () => { grid.classList.add('sweep'); setTimeout(() => grid.classList.remove('sweep'), 1100); });
    document.querySelectorAll('.rates tbody tr').forEach(tr => once(tr, '0px 0px -4% 0px', () => tr.querySelectorAll('td[data-l]').forEach((td, i) => roll(td, '', 800, i * 80))));
  }

  // Questions open and close smoothly.
  document.querySelectorAll('.faq details').forEach(d => {
    const s = d.querySelector('summary'), p = d.querySelector('p');
    let run, wantOpen = d.open;
    s.addEventListener('click', e => {
      if (calm.matches || !d.animate) { wantOpen = !d.open; return; }
      e.preventDefault();
      const from = d.offsetHeight; run?.cancel();
      wantOpen = !wantOpen; d.open = true; d.classList.toggle('closing', !wantOpen);
      const shut = s.offsetHeight + d.offsetHeight - d.clientHeight, to = wantOpen ? d.offsetHeight : shut;
      d.style.overflow = 'hidden';
      run = d.animate({ height: [`${from}px`, `${to}px`] }, { duration: wantOpen ? 280 : 210, easing: EASE });
      if (wantOpen) move1(p, [{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], 280);
      run.onfinish = () => { d.open = wantOpen; d.style.overflow = ''; d.classList.remove('closing'); };
    });
  });
})();
