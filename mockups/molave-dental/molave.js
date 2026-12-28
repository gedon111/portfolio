// Molave Dental Studio (sample): open-now labels, day-by-day hours, booking demo, motion.
(() => {
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const setLive = () => root.classList.toggle('live', !calm.matches);
  setLive();
  calm.addEventListener('change', setLive);
  const OUT = 'cubic-bezier(.22,1,.36,1)', WIPE = 'cubic-bezier(.7,0,.2,1)';

  // Swap text with a small roll: the old line leaves upwards, the new one comes from below.
  const roll = (el, change) => {
    if (calm.matches || document.hidden) return change();
    el.animate({ transform: ['none', 'translateY(-14px)'], opacity: [1, 0] }, { duration: 170, easing: 'ease-in' }).finished.catch(() => {}).then(() => {
      change();
      el.animate({ transform: ['translateY(14px)', 'none'], opacity: [0, 1] }, { duration: 300, easing: OUT });
    });
  };

  // Open or closed, in Philippine time whatever the visitor's clock is set to.
  const manila = () => new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila' }));
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const clock = h => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
  const showHours = () => {
    const now = manila(), today = now.getDay(), hour = now.getHours();
    document.querySelectorAll('.status').forEach(el => {
      const days = el.dataset.days.split(',').map(Number), open = +el.dataset.open, close = +el.dataset.close;
      const isOpen = days.includes(today) && hour >= open && hour < close;
      let when = `until ${clock(close)}`;
      if (!isOpen) {
        let add = days.includes(today) && hour < open ? 0 : 1;
        while (!days.includes((today + add) % 7)) add++;
        const day = add === 0 ? 'today' : add === 1 ? 'tomorrow' : names[(today + add) % 7];
        when = `opens ${day} at ${clock(open)}`;
      }
      // On the home page the status is part of a sentence: "Plaza branch is open now, until 6 PM."
      const inline = 'sentence' in el.dataset;
      const parts = inline ? ['is ', isOpen ? 'open now' : 'closed now', isOpen ? `, ${when}` : ` and ${when}`]
        : ['', isOpen ? 'Open now' : 'Closed now', `, ${when}`];
      const text = parts.join('');
      if (el.dataset.now === text) return;
      el.dataset.now = text;
      roll(el.closest('.line, .st'), () => {
        const b = document.createElement('b');
        b.textContent = parts[1];
        el.replaceChildren(parts[0], b, parts[2]);
      });
    });
    document.querySelectorAll('tr[data-day]').forEach(tr => {
      const on = +tr.dataset.day === today;
      tr.classList.toggle('today', on);
      if (on) tr.setAttribute('aria-current', 'date'); else tr.removeAttribute('aria-current');
    });
  };
  if (calm.matches) showHours(); else setTimeout(showHours, 650); // after the entrance, so the change is seen
  setInterval(showHours, 60000); // stays right if the page is left open

  const form = document.getElementById('book');
  if (form) {
    const q = new URLSearchParams(location.search);
    ['branch', 'service'].forEach(n => {
      const v = q.get(n), s = form.elements[n];
      if (v && [...s.options].some(o => o.value === v)) s.value = v;
    });
    const now = manila(), pad = n => String(n).padStart(2, '0');
    form.elements.day.min = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const err = form.querySelector('.err'), done = form.querySelector('.done');
    const openDays = { plaza: [1, 2, 3, 4, 5, 6], highway: [0, 2, 3, 4, 5, 6] };
    const closedThen = () => !openDays[form.elements.branch.value].includes(new Date(form.elements.day.value + 'T00:00').getDay());
    const goodMobile = () => /^(09|\+639)\d{9}$/.test(form.elements.mobile.value.replace(/[\s-]/g, ''));
    // A tick beside each answer that would pass, checked when you leave the field.
    const tick = () => form.querySelectorAll('[required]').forEach(f => {
      let good = !!f.value.trim();
      if (good && f.name === 'day') good = f.value >= f.min && !(form.elements.branch.value && closedThen());
      if (good && f.name === 'mobile') good = goodMobile();
      f.parentElement.classList.toggle('good', good);
    });
    form.querySelectorAll('[required]').forEach(f => {
      const mark = document.createElement('span');
      mark.className = 'ok';
      mark.setAttribute('aria-hidden', 'true');
      f.after(mark);
    });
    form.addEventListener('change', tick);
    form.addEventListener('submit', tick);
    tick();
    form.addEventListener('submit', e => {
      e.preventDefault();
      done.hidden = true;
      const fields = [...form.querySelectorAll('[required]')];
      const day = form.elements.day;
      let message = '';
      fields.forEach(f => f.setAttribute('aria-invalid', String(!f.value.trim())));
      let bad = fields.find(f => !f.value.trim());
      if (bad) message = 'Please fill in every field except the note.';
      else if (day.value < day.min) { bad = day; message = 'Pick today or a later day.'; }
      else {
        if (closedThen()) { bad = day; message = 'That branch is closed on that day. Pick another.'; }
        else if (!goodMobile()) { bad = form.elements.mobile; message = 'Enter a mobile number like 0917 123 4567.'; }
      }
      err.hidden = !bad;
      if (bad) { bad.setAttribute('aria-invalid', 'true'); err.textContent = message; bad.focus(); return; }
      done.textContent = 'This is a sample site, so nothing was sent. On a real one, the clinic would get your request and text you to confirm.';
      done.hidden = false;
      done.focus();
    });
  }

  /* ---------- Motion ---------- */
  const once = (el, fn, rootMargin = '0px 0px -18% 0px') => {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin });
    io.observe(el);
  };

  // One pause button per page, for the slow photo loops.
  const stage = document.querySelector('.hero, .wide, .menu > .ph, .pair .ph, .ask-us > .ph');
  if (stage && !calm.matches) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pause';
    const label = () => btn.setAttribute('aria-label', root.classList.contains('paused') ? 'Play the moving photos' : 'Pause the moving photos');
    btn.addEventListener('click', () => { root.classList.toggle('paused'); label(); });
    label();
    stage.append(btn);
  }

  // Home: one portrait at a time is wiped over by the next smiling person.
  const row = document.querySelector('.faces');
  if (row) {
    const people = [
      ['1773899337978-b8d83bd9b783', 0.52, 0.3, 1.5, 'A young woman with long dark hair smiling by a window'],
      ['1507003211169-0a1dd7228f2d', 0.5, 0.4, 1.2, 'A man in a white shirt with a wide smile'],
      ['1595986911771-3fe524c3e282', 0.5, 0.36, 1.7, 'An older woman with grey hair and gold earrings smiling at a market stall'],
      ['1650666908250-b0dcbf54e08b', 0.52, 0.68, 1.5, 'A woman smiling in the sun, with tin roofs and hills behind her'],
      ['1673426886320-4438bb7677fd', 0.5, 0.39, 1.8, 'A man in a black T-shirt smiling on a covered porch'],
      ['1719963530981-7f540c08364f', 0.42, 0.48, 1.2, 'An older person in a wide straw hat smiling in the sun'],
      ['1625262550495-1d3bfb5c1502', 0.53, 0.33, 1.7, 'A man with round glasses laughing'],
      ['1778174903051-0b15d54bb451', 0.5, 0.38, 1.8, 'A woman in a purple jacket smiling outdoors'],
      ['1655367335686-876118efdc7f', 0.55, 0.44, 1.9, 'A young man in a white shirt smiling beside an old wall'],
      ['1777125259057-67d1dae9caad', 0.5, 0.5, 1.4, 'A young person with tied-back hair smiling over one shoulder'],
    ];
    const cols = [...row.children];
    let shown = cols.map((c, i) => i), queue = people.map((p, i) => i).slice(cols.length), turn = 0, seen = true;
    new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; }).observe(row);
    const load = (person, col) => new Promise((ok, fail) => {
      const [id, x, y, z, alt] = person;
      const w = Math.ceil(col.clientWidth * Math.min(devicePixelRatio, 2) / 80) * 80, h = Math.round(w * col.clientHeight / col.clientWidth);
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = fail;
      img.alt = alt;
      img.className = 'next';
      img.src = `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&crop=focalpoint&fp-x=${x}&fp-y=${y}&fp-z=${z}&w=${w}&h=${h}&q=72`;
    });
    const swap = async () => {
      if (calm.matches || document.hidden || !seen || root.classList.contains('paused')) return;
      const order = [2, 0, 3, 1].filter(i => cols[i].clientWidth); // phones show three of the four
      const at = order[turn++ % order.length], col = cols[at], next = queue.shift();
      try {
        const img = await load(people[next], col), old = col.querySelector('img');
        col.append(img);
        old.animate({ transform: ['none', 'translateY(-9%)'] }, { duration: 1000, easing: WIPE });
        await img.animate({ clipPath: ['inset(100% 0 0 0)', 'inset(0)'] }, { duration: 1000, easing: WIPE }).finished;
        old.remove();
        img.className = '';
        queue.push(shown[at]);
        shown[at] = next;
      } catch { queue.push(next); } // photo did not load: keep the face that is there
    };
    const loop = () => swap().finally(() => setTimeout(loop, 1700));
    setTimeout(loop, 1900);
  }

  // Scroll-linked: column speeds, the photo pan, the choice in focus, the wire.
  const picks = [...document.querySelectorAll('.picks li')], steps = [...document.querySelectorAll('.visits li')];
  const speeds = [-.17, -.03, -.08, -.12], cols = row ? [...row.children] : [];
  const pan = document.querySelector('.first .ph'), pair = [...document.querySelectorAll('.pair .ph')];
  const clamp = v => Math.min(1, Math.max(0, v));
  let queued = false;
  const onScroll = () => {
    queued = false;
    const vh = innerHeight, live = !calm.matches;
    if (scrollY < vh * 1.6) cols.forEach((c, i) => { c.style.translate = live ? `0 ${(scrollY * speeds[i] * (innerWidth > 799 ? 1 : .4)).toFixed(1)}px` : ''; });
    pair.forEach((p, i) => { p.style.translate = live && innerWidth > 799 ? `0 ${(scrollY * (i ? -.1 : .03)).toFixed(1)}px` : ''; });
    if (pan) { const r = pan.getBoundingClientRect(); pan.style.setProperty('--p', clamp((vh - r.top) / (vh + r.height)).toFixed(3)); }
    if (picks.length) {
      const gap = picks.map(p => { const r = p.getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - vh / 2); });
      const near = gap.indexOf(Math.min(...gap));
      picks.forEach((p, i) => p.classList.toggle('on', i === near));
    }
    steps.forEach(s => {
      const r = s.getBoundingClientRect(), done = vh * .66 - (r.top + 38);
      s.style.setProperty('--p', live ? clamp(done / r.height).toFixed(3) : 1);
      s.classList.toggle('on', done > 0);
    });
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  onScroll();

  // Services: each group's rules draw as it arrives.
  document.querySelectorAll('.menu section').forEach(s => once(s, () => s.classList.add('seen')));

  // Hours: colour runs down (or up) the week and stops on today.
  const week = document.querySelector('.week tbody');
  if (week) once(week, () => {
    if (calm.matches) return;
    let rows = [...week.rows];
    const at = rows.findIndex(tr => tr.classList.contains('today'));
    if (at < 3) rows.reverse();
    rows = rows.slice(0, rows.indexOf(week.rows[at]) + 1);
    rows.forEach((tr, i) => {
      const last = i === rows.length - 1;
      tr.animate({ backgroundColor: last ? ['#f28b7d00', '#f28b7d'] : ['#f28b7d00', '#f28b7d', '#f28b7d00'] }, { duration: last ? 260 : 420, delay: i * 130, fill: 'backwards', easing: 'ease-out' });
    });
  }, '0px 0px -35% 0px');

  // The phone number is dialled in, digit by digit.
  const num = document.querySelector('.num a');
  if (num) {
    const text = num.textContent;
    num.setAttribute('aria-label', text);
    num.replaceChildren(...[...text].map(ch => { const s = document.createElement('span'); s.textContent = ch; s.setAttribute('aria-hidden', 'true'); return s; }));
    once(num, () => {
      if (calm.matches) return;
      [...num.children].forEach((s, i) => s.animate({ transform: ['translateY(.45em)', 'none'], opacity: [0, 1] }, { duration: 420, delay: i * 55, fill: 'backwards', easing: OUT }));
    });
  }
})();
