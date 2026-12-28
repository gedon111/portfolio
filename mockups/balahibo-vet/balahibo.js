// Balahibo Vet & Grooming (sample): open-now note, holiday hours, and a four-step appointment request. Nothing is sent anywhere.
(() => {
  const $ = id => document.getElementById(id);
  const make = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const say = (d, o) => d.toLocaleDateString('en-PH', o);
  const hour = h => h === 12 ? '12 noon' : `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
  const clock = m => `${Math.floor(m / 60) % 12 || 12}:${pad(m % 60)} ${m < 720 ? 'AM' : 'PM'}`;
  const peso = n => '₱' + n.toLocaleString('en-PH');
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  // Philippine date and time, whatever the visitor's clock is set to.
  const part = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map(p => [p.type, Number(p.value)]));
  const today = new Date(part.year, part.month - 1, part.day), minutes = part.hour * 60 + part.minute;

  // Hours: [open, close] or null for closed.
  const WEEK = [[9, 12], [8, 18], [8, 18], [8, 18], [8, 18], [8, 18], [8, 18]];
  const HALF = [8, 12];
  const easter = y => {
    const a = y % 19, b = y / 100 | 0, c = y % 100, h = (19 * a + b - (b >> 2) - ((b - ((b + 8) / 25 | 0) + 1) / 3 | 0) + 15) % 30;
    const l = (32 + 2 * (b % 4) + 2 * (c >> 2) - h - c % 4) % 7, m = (a + 11 * h + 22 * l) / 451 | 0, n = h + l - 7 * m + 114;
    return new Date(y, (n / 31 | 0) - 1, n % 31 + 1);
  };
  const holidays = y => [
    [new Date(y, 0, 1), "New Year's Day", null],
    [plus(easter(y), -3), 'Maundy Thursday', null],
    [plus(easter(y), -2), 'Good Friday', null],
    [new Date(y, 3, 9), 'Araw ng Kagitingan', HALF],
    [new Date(y, 4, 1), 'Labor Day', null],
    [new Date(y, 5, 12), 'Independence Day', HALF],
    [new Date(y, 10, 1), "All Saints' Day", null],
    [new Date(y, 10, 30), 'Bonifacio Day', HALF],
    [new Date(y, 11, 24), 'Christmas Eve', HALF],
    [new Date(y, 11, 25), 'Christmas Day', null],
    [new Date(y, 11, 30), 'Rizal Day', HALF],
    [new Date(y, 11, 31), "New Year's Eve", HALF]
  ].sort((a, b) => a[0] - b[0]);
  const holiday = d => holidays(d.getFullYear()).find(h => iso(h[0]) === iso(d));
  const hoursOn = d => { const h = holiday(d); return h ? h[2] : WEEK[d.getDay()]; };
  const range = h => h ? `${hour(h[0])} to ${hour(h[1])}` : 'Closed';

  // Open now?
  const h = hoursOn(today);
  let msg;
  if (h && minutes >= h[0] * 60 && minutes < h[1] * 60) msg = ['Open now', `until ${hour(h[1])} today.`];
  else {
    let n = h && minutes < h[0] * 60 ? 0 : 1;
    while (!hoursOn(plus(today, n))) n++;
    const d = plus(today, n);
    msg = ['Closed now.', `We open ${n === 0 ? 'today' : n === 1 ? 'tomorrow' : 'on ' + DAYS[d.getDay()]} at ${hour(hoursOn(d)[0])}.`];
  }
  $('now').replaceChildren(make('b', msg[0]), ' ' + msg[1]);

  const line = (dt, dd, small, cls) => { const r = make('div', '', cls), t = make('dt', dt); if (small) t.append(make('small', small)); r.append(t, make('dd', dd)); return r; };
  $('week').append(line('Monday to Saturday', range(WEEK[1]), '', today.getDay() && !holiday(today) ? 'today' : ''), line('Sunday', range(WEEK[0]), '', !today.getDay() && !holiday(today) ? 'today' : ''));
  $('hols').append(...[...holidays(today.getFullYear()), ...holidays(today.getFullYear() + 1)].filter(x => x[0] >= today).slice(0, 6)
    .map(([d, name, hrs]) => line(name, range(hrs), say(d, { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' }), iso(d) === iso(today) ? 'today' : '')));

  // Services and sample prices.
  const SIZES = { cat: ['Cat', 350, 600], small: ['Small dog', 350, 650], medium: ['Medium dog', 500, 850], large: ['Large dog', 700, 1200] };
  const SERVICES = {
    check: ['Check-up', 'Nose to tail, with time for your questions.', () => 400],
    shots: ['Vaccines', 'Yearly shots and anti-rabies. Bring the vaccine card if you have one.', () => 450],
    worms: ['Deworming', 'Dose is based on weight, so we weigh them first.', () => 250],
    teeth: ['Dental check', 'For bad breath, broken teeth or trouble eating.', () => 400],
    fix: ['Kapon consult', 'We check if your pet is ready, then plan the surgery day.', () => 400],
    bath: ['Bath and dry', 'With a nail trim. Good between full grooms.', s => SIZES[s][1]],
    groom: ['Full groom', 'Bath, haircut, nail trim and ear cleaning.', s => SIZES[s][2]],
    board: ['Overnight boarding', 'Clean kennel, two walks a day and evening photos.', s => s === 'medium' || s === 'large' ? 600 : 450]
  };
  const form = $('form'), f = form.elements, done = $('done');
  const size = () => f.kind.value === 'Cat' ? 'cat' : f.size.value;
  const cost = k => peso(SERVICES[k][2](size())) + (k === 'board' ? ' a night' : '');
  const start = k => { f.service.value = k; if (!done.hidden || step > 2) show(1, false); $('book').scrollIntoView(); };

  const VET = ['check', 'shots', 'worms', 'teeth', 'fix']; // listed in the vet care section; grooming and boarding have their own
  for (const [k, [name, about, price]] of Object.entries(SERVICES)) {
    if (VET.includes(k)) {
      const li = make('li'), b = make('button');
      b.type = 'button'; b.append(make('b', name), make('span', peso(price('small')), 'p'), make('small', about));
      b.setAttribute('aria-label', `${name}, from ${peso(price('small'))}. ${about} Ask for this service.`);
      b.addEventListener('click', () => start(k)); li.append(b); $('menu').append(li);
    }
    const l = make('label', '', 'opt'), i = make('input');
    i.type = 'radio'; i.name = 'service'; i.value = k; l.append(i, make('span', name), make('em')); $('svc').append(l);
  }
  $('sizes').append(...Object.values(SIZES).map(([name, bath, full]) => { const r = make('tr'), t = make('th', name); t.scope = 'row'; r.append(t, make('td', peso(bath)), make('td', peso(full))); return r; }));
  document.querySelectorAll('[data-service]').forEach(b => b.addEventListener('click', () => start(b.dataset.service)));

  // Day and time. "Taken" times are made up from the date so they stay the same between visits.
  let step = 1, day = '', time = '';
  const taken = (d, m) => { let x = 7; for (const c of iso(d) + m) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x % 10 < 3; };
  const slots = d => {
    const hrs = hoursOn(d), out = [];
    if (hrs) for (let m = hrs[0] * 60; m <= (hrs[1] - 1) * 60; m += 60) out.push([m, taken(d, m) || (iso(d) === iso(today) && m < minutes + 60)]);
    return out;
  };
  function drawDays() {
    $('days').replaceChildren(...Array.from({ length: 14 }, (_, n) => {
      const d = plus(today, n), free = slots(d).some(s => !s[1]), b = make('button', '', 'chip');
      b.type = 'button'; b.dataset.day = iso(d); b.disabled = !free;
      b.append(make('small', say(d, { weekday: 'short' })), say(d, { month: 'short', day: 'numeric' }));
      if (!free) b.append(make('small', hoursOn(d) ? 'None left' : 'Closed'));
      b.setAttribute('aria-pressed', String(day === iso(d)));
      b.addEventListener('click', () => { day = iso(d); time = ''; drawDays(); drawTimes(); $('days').querySelector('[aria-pressed=true]').focus(); });
      return b;
    }));
  }
  function drawTimes() {
    if (!day) { $('times').replaceChildren(make('p', 'Pick a day to see its times.')); $('times').firstChild.style.gridColumn = '1/-1'; return; }
    $('times').replaceChildren(...slots(parse(day)).map(([m, off]) => {
      const b = make('button', clock(m), 'chip');
      b.type = 'button'; b.disabled = off; if (off) b.setAttribute('aria-label', `${clock(m)}, not available`);
      b.setAttribute('aria-pressed', String(time === clock(m)));
      b.addEventListener('click', () => { time = clock(m); drawTimes(); $('times').querySelector('[aria-pressed=true]').focus(); });
      return b;
    }));
  }

  const moved = (el, dir) => dispatchEvent(new CustomEvent('formstep', { detail: { el, dir } })); // motion.js slides the new step in
  function show(n, focus = true) {
    const dir = done.hidden && n >= step ? 1 : -1, first = n === step && done.hidden;
    step = n;
    form.hidden = false; done.hidden = true; $('err').hidden = true;
    form.querySelectorAll('.step').forEach(s => { s.hidden = Number(s.dataset.step) !== n; });
    $('count').textContent = `Step ${n} of 4`;
    form.dataset.at = n;
    $('back').hidden = n === 1;
    $('go').textContent = n === 4 ? 'See my request' : 'Next';
    if (n === 2) form.querySelectorAll('#svc .opt').forEach(l => { l.querySelector('em').textContent = cost(l.querySelector('input').value); });
    if (n === 3) { drawDays(); drawTimes(); }
    if (!first) moved(form.querySelector(`[data-step="${n}"]`), dir);
    if (focus) {
      form.querySelector(`[data-step="${n}"] legend`).focus({ preventScroll: true });
      if (form.getBoundingClientRect().top < 0) form.parentElement.scrollIntoView();
    }
  }
  const sizeBox = () => { $('sizebox').hidden = f.kind.value === 'Cat'; };
  form.querySelectorAll('[name=kind]').forEach(r => r.addEventListener('change', sizeBox));
  $('back').addEventListener('click', () => show(step - 1));

  let text = '';
  form.addEventListener('submit', e => {
    e.preventDefault();
    let bad, m;
    [f.pet, f.owner, f.mobile].forEach(i => i.removeAttribute('aria-invalid'));
    if (step === 1) {
      if (!f.kind.value) { bad = form.querySelector('[name=kind]'); m = 'Choose dog or cat.'; }
      else if (!f.pet.value.trim()) { bad = f.pet; m = "Tell us your pet's name."; }
    } else if (step === 2 && !f.service.value) { bad = form.querySelector('[name=service]'); m = 'Choose what they need.'; }
    else if (step === 3 && !(day && time)) { bad = (day ? $('times') : $('days')).querySelector('.chip:not(:disabled)'); m = day ? 'Pick a time.' : 'Pick a day, then a time.'; }
    else if (step === 4) {
      if (!f.owner.value.trim()) { bad = f.owner; m = 'Tell us your name.'; }
      else if (!/^(09|\+?639)\d{9}$/.test(f.mobile.value.replace(/[\s()-]/g, ''))) { bad = f.mobile; m = 'Enter an 11-digit mobile number that starts with 09.'; }
    }
    $('err').hidden = !bad;
    if (bad) { $('err').textContent = m; if (bad.type !== 'radio' && bad.tagName === 'INPUT') bad.setAttribute('aria-invalid', 'true'); bad.focus(); return; }
    if (step < 4) { show(step + 1); return; }

    const pet = f.pet.value.trim(), cat = f.kind.value === 'Cat';
    const rows = [['Pet', `${pet}, ${cat ? 'cat' : f.size.value + ' dog'}`], ['Service', SERVICES[f.service.value][0]], ['Day', say(parse(day), { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })], ['Time', time], ['Your name', f.owner.value.trim()], ['Mobile', f.mobile.value.trim()]];
    if (f.note.value.trim()) rows.push(['Note', f.note.value.trim()]);
    rows.push(['Sample price', 'From ' + cost(f.service.value)]);
    $('donehead').textContent = `Appointment request for ${pet}`;
    $('sum').replaceChildren(...rows.map(r => line(r[0], r[1])));
    text = 'Appointment request\n' + rows.map(r => r.join(': ')).join('\n');
    $('copied').textContent = '';
    form.hidden = true; done.hidden = false; moved(done, 1); done.focus({ preventScroll: true });
    if (done.getBoundingClientRect().top < 0) done.parentElement.scrollIntoView();
  });
  $('edit').addEventListener('click', () => show(1));
  $('copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(text); $('copied').textContent = 'Copied. You can paste it in a chat.'; }
    catch { $('copied').textContent = 'Copying is blocked here. Select the text above instead.'; }
  });
  show(1, false);
})();
