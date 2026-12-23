// Molave Dental Studio (sample): open-now labels, booking demo, hero tilt.
(() => {
  // Open or closed, in Philippine time whatever the visitor's clock is set to.
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila' }));
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const clock = h => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
  document.querySelectorAll('.status').forEach(el => {
    const days = el.dataset.days.split(',').map(Number), open = +el.dataset.open, close = +el.dataset.close;
    const today = now.getDay(), hour = now.getHours();
    let text;
    if (days.includes(today) && hour >= open && hour < close) text = ['Open now', `until ${clock(close)}`];
    else {
      let add = days.includes(today) && hour < open ? 0 : 1;
      while (!days.includes((today + add) % 7)) add++;
      const day = add === 0 ? 'today' : add === 1 ? 'tomorrow' : names[(today + add) % 7];
      text = ['Closed now', `opens ${day} at ${clock(open)}`];
    }
    const b = document.createElement('b');
    b.textContent = text[0];
    el.replaceChildren(b, `, ${text[1]}`);
  });

  const form = document.getElementById('book');
  if (form) {
    const q = new URLSearchParams(location.search);
    ['branch', 'service'].forEach(n => {
      const v = q.get(n), s = form.elements[n];
      if (v && [...s.options].some(o => o.value === v)) s.value = v;
    });
    const pad = n => String(n).padStart(2, '0');
    form.elements.day.min = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const err = form.querySelector('.err'), done = form.querySelector('.done');
    form.addEventListener('submit', e => {
      e.preventDefault();
      done.hidden = true;
      const fields = [...form.querySelectorAll('[required]')];
      const day = form.elements.day, branch = form.elements.branch;
      let message = '';
      fields.forEach(f => f.setAttribute('aria-invalid', String(!f.value.trim())));
      let bad = fields.find(f => !f.value.trim());
      if (bad) message = 'Please fill in every field except the note.';
      else if (day.value < day.min) { bad = day; message = 'Pick today or a later day.'; }
      else {
        const open = { plaza: [1, 2, 3, 4, 5, 6], highway: [0, 2, 3, 4, 5, 6] }[branch.value];
        if (!open.includes(new Date(day.value + 'T00:00').getDay())) { bad = day; message = 'That branch is closed on that day. Pick another.'; }
        else if (!/^(09|\+639)\d{9}$/.test(form.elements.mobile.value.replace(/[\s-]/g, ''))) { bad = form.elements.mobile; message = 'Enter a mobile number like 0917 123 4567.'; }
      }
      err.hidden = !bad;
      if (bad) { bad.setAttribute('aria-invalid', 'true'); err.textContent = message; bad.focus(); return; }
      done.textContent = 'This is a sample site, so nothing was sent. On a real one, the clinic would get your request and text you to confirm.';
      done.hidden = false;
      done.focus();
    });
  }

  const tilt = document.querySelector('.tilt');
  if (tilt && matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) {
    tilt.addEventListener('pointermove', e => {
      const r = tilt.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      tilt.style.transform = `perspective(900px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg)`;
    });
    tilt.addEventListener('pointerleave', () => { tilt.style.transform = ''; });
  }
})();
