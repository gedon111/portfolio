// Sisilim Garden Resort (sample): availability calendar, price estimate and booking summary. Nothing is sent anywhere.
(() => {
  const $ = id => document.getElementById(id);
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

  function draw() {
    $('month').textContent = view.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' });
    $('prev').disabled = view <= first;
    $('nextm').disabled = new Date(view.getFullYear(), view.getMonth() + 1, 1) > last;
    grid.replaceChildren();
    const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    for (let n = 1; n <= days; n++) {
      const d = new Date(view.getFullYear(), view.getMonth(), n), o = open(d), b = document.createElement('button');
      b.type = 'button'; b.className = 'd'; b.dataset.date = iso(d);
      if (n === 1) b.style.gridColumnStart = d.getDay() + 1;
      b.append(n);
      if (d < first) { b.disabled = true; b.setAttribute('aria-label', `${long(d)}, past`); }
      else {
        const state = o.day && o.night ? 'day and overnight open' : o.day ? 'day open, overnight booked' : o.night ? 'day booked, overnight open' : 'fully booked';
        if (!o.day && !o.night) b.classList.add('full');
        b.setAttribute('aria-label', `${long(d)}, ${state}`);
        b.setAttribute('aria-pressed', String(sel === iso(d)));
        const p = document.createElement('span'); p.className = 'pips';
        [o.day, o.night].forEach(v => { const i = document.createElement('i'); i.className = v ? 'pip on' : 'pip'; p.append(i); });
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
    const o = open(d);
    if (choice && can(o, choice)) form.elements.stay.value = choice;
    else if (!stay() && o.day !== o.night) form.elements.stay.value = o.day ? 'day' : 'night';
  }

  const move = n => { view = new Date(view.getFullYear(), view.getMonth() + n, 1); draw(); };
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

  // Hero: the next three weekend dates with something open.
  for (let d = first, n = 0; n < 3 && d <= last; d = plus(d, 1)) {
    const o = open(d);
    if (![0, 6].includes(d.getDay()) || !(o.day || o.night)) continue;
    const li = document.createElement('li'), b = document.createElement('button'), t = document.createElement('b'), s = document.createElement('small'), date = iso(d);
    b.type = 'button'; t.textContent = short(d);
    s.textContent = o.day && o.night ? 'Day and overnight' : o.day ? 'Day swim only' : 'Overnight only';
    b.append(t, s); li.append(b); $('next').append(li);
    b.addEventListener('click', () => { pick(date); $('dates').scrollIntoView(); });
    n++;
  }

  // "This Saturday" answer.
  const sat = plus(first, (6 - first.getDay() + 7) % 7), so = open(sat);
  $('sat').textContent = `${long(sat)} is ${so.day && so.night ? 'open for both day swim and overnight' : so.day ? 'open for a day swim, but overnight is booked' : so.night ? 'open for overnight, but the day swim is booked' : 'fully booked'}. For other dates, use the calendar above.`;

  document.querySelectorAll('[data-stay]').forEach(b => b.addEventListener('click', () => {
    form.hidden = false; done.hidden = true;
    if (sel && !can(open(parse(sel)), b.dataset.stay)) { sel = null; draw(); }
    showPicked();
    form.elements.stay.value = b.dataset.stay;
    $('dates').scrollIntoView();
  }));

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
  });
  $('edit').addEventListener('click', () => { done.hidden = true; form.hidden = false; form.elements.guests.focus(); });
  $('copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(text); $('copied').textContent = 'Copied. You can paste it in a chat.'; }
    catch { $('copied').textContent = 'Copying is blocked here. Select the text above instead.'; }
  });

  draw(); showPicked();
})();
