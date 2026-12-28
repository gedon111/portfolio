/* ---------- data ---------- */
// f = focal point and zoom, so each car fills its small frame
const IMG = (id, w, [x, y, z] = [.5, .6, 1]) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&crop=focalpoint&fp-x=${x}&fp-y=${y}&fp-z=${z}&w=${w}&h=${Math.round(w / 1.5)}&q=70`;
const CLASSES = { city:'City', suv:'SUV', electric:'Electric', sports:'Sports', van:'Camper van' };
const FLEET = [
  { key:'fiat', cls:'city', name:'Fiat 500', id:'1536667842290-7602f6a43a2b', seats:4, gear:'Auto', energy:'Petrol', bags:1, price:38, alt:'White Fiat 500 in an open car park' },
  { key:'polo', cls:'city', name:'Volkswagen Polo', id:'1614152204322-e6ab7f040c1d', f:[.6,.62,1.7], seats:5, gear:'Auto', energy:'Petrol', bags:2, price:42, alt:'Red Volkswagen Polo in a grass field' },
  { key:'crv', cls:'suv', name:'Honda CR\u2011V', id:'1708148246994-b7b3c818090d', f:[.48,.62,1], seats:5, gear:'Auto', energy:'Hybrid', bags:4, price:68, alt:'White Honda CR-V in front of autumn trees' },
  { key:'expedition', cls:'suv', name:'Ford Expedition', id:'1653813893853-be3e6ecfe061', f:[.4,.6,1.3], seats:7, gear:'Auto', energy:'Petrol', bags:5, price:96, alt:'White Ford Expedition on a desert road' },
  { key:'rover', cls:'suv', name:'Range Rover Sport', id:'1604054094723-3a949e4a8993', f:[.5,.65,1.05], seats:5, gear:'Auto', energy:'Diesel', bags:4, price:148, alt:'Blue Range Rover Sport beside a brick building' },
  { key:'model3', cls:'electric', name:'Tesla Model 3', id:'1606016159991-dfe4f2746ad5', f:[.66,.55,1.25], seats:5, gear:'Auto', energy:'Electric, 491 km', bags:3, price:84, alt:'White Tesla Model 3 driving at dusk' },
  { key:'models', cls:'electric', name:'Tesla Model S', id:'1676856577533-1e8099932f7b', seats:5, gear:'Auto', energy:'Electric, 634 km', bags:4, price:118, alt:'Black Tesla Model S in a car park' },
  { key:'mustang', cls:'sports', name:'Ford Mustang GT', id:'1655628266959-12ec3f839a46', f:[.6,.55,1.5], seats:4, gear:'Manual', energy:'Petrol', bags:2, price:129, alt:'White Ford Mustang at sunset' },
  { key:'gtr', cls:'sports', name:'Nissan GT-R', id:'1609964729554-a02fb2a04830', f:[.5,.62,1.1], seats:4, gear:'Auto', energy:'Petrol', bags:1, price:189, alt:'Orange Nissan GT-R in front of a grey building' },
  { key:'camper', cls:'van', name:'Volkswagen camper', id:'1516394399858-ae258cf724cc', seats:4, gear:'Manual', energy:'Petrol', bags:6, price:135, note:'Pop-top roof, sleeps 4', alt:'Yellow Volkswagen camper with its roof raised' },
];
const BRANCHES = [
  { name:'Harbour Corner', d:'Waterfront, beside the ferry terminal', hrs:'06:00–23:00', x:150, y:300, lx:-40, ly:34, a:'middle' },
  { name:'North Corner', d:'Ring road, exit 4', hrs:'06:00–23:00', x:300, y:70, lx:8, ly:-18, a:'end' },
  { name:'Airport Corner', d:'Terminal 2, level 0 car park', hrs:'24 h', x:470, y:250, lx:-18, ly:6, a:'end' },
  { name:'Ridge Corner', d:'Mountain gate, end of route 9', hrs:'07:00–20:00', x:520, y:90, lx:8, ly:34, a:'end' },
];
const ROUTES = {
  coast:{ name:'Coast run', car:'camper', branch:'harbour', d:'M150 300C110 250 60 240 70 180S150 110 190 140S260 210 230 260S190 330 150 300' },
  ridge:{ name:'Ridge loop', car:'gtr', branch:'north', d:'M300 70C360 40 420 60 450 40S540 50 520 90S470 150 420 140S330 130 300 70' },
  valley:{ name:'Valley', car:'expedition', branch:'harbour', days:3, d:'M150 300C220 360 320 370 380 330S470 300 470 250S560 190 520 90' },
};
const AIRPORT_FEE = 12;

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const money = n => '$' + n.toLocaleString('en-US');
const press = (list, on) => list.forEach(b => b.setAttribute('aria-pressed', on(b)));

/* ---------- fleet table and car menu ---------- */
$('#cars').innerHTML = FLEET.map(c => `<tr role="row" data-cls="${c.cls}" data-car="${c.key}">
  <td role="cell" class="c-pic"><span class="pic"><img loading="lazy" src="${IMG(c.id, 330, c.f)}" width="150" height="100" alt="${c.alt}"></span></td>
  <td role="cell" class="c-name"><b>${c.name}</b><span>${c.note || 'or similar'}</span></td>
  <td role="cell" class="c-cls">${CLASSES[c.cls]}</td><td role="cell" class="c-seat num">${c.seats}</td><td role="cell" class="c-bag num">${c.bags}</td>
  <td role="cell" class="c-gear">${c.gear}</td><td role="cell" class="c-pow num">${c.energy}</td>
  <td role="cell" class="c-price num">${money(c.price)}</td>
  <td role="cell" class="c-line num">${CLASSES[c.cls]}, ${c.seats} seats, ${c.bags} ${c.bags === 1 ? 'bag' : 'bags'}, ${c.gear.toLowerCase()}, ${c.energy.toLowerCase()}</td>
  <td role="cell" class="c-pick"><button class="text-btn" type="button" aria-label="Quote the ${c.name}">Quote this</button></td></tr>`).join('');
$('#f-car').innerHTML = Object.entries(CLASSES).map(([k, l]) => `<optgroup label="${l}">${FLEET.filter(c => c.cls === k)
  .map(c => `<option value="${c.key}">${c.name}, ${money(c.price)}/day</option>`).join('')}</optgroup>`).join('');
$('#filters').innerHTML = [['all', 'All ten'], ...Object.entries(CLASSES)].map(([k, l], i) => `<button type="button" data-f="${k}" aria-pressed="${!i}">${l}</button>`).join('');
$('#filters').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  press($$('#filters button'), x => x === b);
  const stays = r => b.dataset.f === 'all' || r.dataset.cls === b.dataset.f;
  if (window.Motion) Motion.filter($$('#cars tr'), stays); else $$('#cars tr').forEach(r => { r.hidden = !stays(r); });
});

/* ---------- quote ---------- */
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;   // local date, not UTC
const addDays = (s, n) => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() + n); return iso(d); };
const today = iso(new Date()), from = $('#f-from'), to = $('#f-to'), car = $('#f-car'), branch = $('#f-branch');
from.min = today; to.min = addDays(today, 1);
from.value = addDays(today, 1); to.value = addDays(today, 4);
let total = null, shown = 0;
function quote(){
  $('#held').hidden = true; total = null;
  const c = FLEET.find(x => x.key === car.value);
  $$('#cars tr').forEach(r => r.classList.toggle('on', r.dataset.car === c.key));
  const err = m => { $('#sum').innerHTML = `<span class="err">${m}</span>`; $('#say').textContent = m; };
  if (!from.value || !to.value) return err('Choose a pickup and return date.');
  if (from.value < today) return err('That pickup date has passed.');
  const days = Math.round((Date.parse(to.value) - Date.parse(from.value)) / 864e5);
  if (days < 1) return err('Return date must be after pickup.');
  const fee = branch.value === 'airport' ? AIRPORT_FEE : 0;
  total = days * c.price + fee;
  $('#sum').innerHTML = `<b><span class="amount">${money(total)}</span> <small>total</small></b><span>${days} ${days === 1 ? 'day' : 'days'} × ${money(c.price)}${fee ? ` + ${money(fee)} airport` : ''}</span>`;
  $('#say').textContent = `Total ${money(total)}`;
  if (window.Motion && shown && shown !== total) Motion.roll($('#sum .amount'), money(shown), 450);
  shown = total;
}
[car, branch, from, to].forEach(el => el.addEventListener('change', quote));
$('#book').addEventListener('submit', e => {
  e.preventDefault(); quote(); if (total === null) return;
  const ref = 'CC-' + (4000 + Math.floor(Math.random() * 5999));
  $('#held').innerHTML = `Held for 15 minutes at <b>${branch.selectedOptions[0].text.split(',')[0]}</b>, reference <b class="num">${ref}</b>. You pay at the desk. This is a sample site, so nothing was sent.`;
  $('#held').hidden = false;
});
const toBook = () => { if (getComputedStyle($('#book')).position !== 'fixed') $('#book').scrollIntoView({ block:'center' }); car.focus({ preventScroll:true }); };
$('#cars').addEventListener('click', e => {
  if (!e.target.closest('button')) return;
  car.value = e.target.closest('tr').dataset.car; quote(); toBook();
});

/* ---------- roads: hover or focus opens a panel, a click chooses it ---------- */
const panels = $$('.road');
const open = p => { if (!p) return; panels.forEach(x => x.classList.toggle('open', x === p)); if (window.Motion) Motion.opened(p); };
const chosen = () => panels.find(p => p.getAttribute('aria-pressed') === 'true');
function choose(key){
  const r = ROUTES[key];
  press(panels, p => p.dataset.road === key); open(chosen());
  car.value = r.car; branch.value = r.branch;
  if (r.days && from.value) to.value = addDays(from.value, r.days);
  quote(); showMap(key);
  if (window.Motion) Motion.picked(chosen());
}
panels.forEach(p => {
  p.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') open(p); });
  p.addEventListener('focus', () => { if (p.matches(':focus-visible')) open(p); });
  p.addEventListener('click', () => choose(p.dataset.road));
});
$('#roads').addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') open(chosen()); });
$('#roads').addEventListener('focusout', e => { if (!$('#roads').contains(e.relatedTarget)) open(chosen()); });
$$('[data-jump]').forEach(b => b.addEventListener('click', () => { choose(b.dataset.road); toBook(); }));

/* ---------- branches and map ---------- */
$('#blist').innerHTML = BRANCHES.map(b => `<li><b>${b.name}</b><span class="hrs num">${b.hrs}</span><span class="d">${b.d}</span></li>`).join('');
$('#m-all').innerHTML = Object.values(ROUTES).map(r => `<path d="${r.d}"/>`).join('');
$('#m-pins').innerHTML = BRANCHES.map(b => `<rect x="${b.x - 8}" y="${b.y - 8}" width="16" height="16"/><text x="${b.x + b.lx}" y="${b.y + b.ly}" text-anchor="${b.a}">${b.name}</text>`).join('');
$('#map-pick').innerHTML = Object.entries(ROUTES).map(([k, r]) => `<button type="button" data-r="${k}">${r.name}</button>`).join('');
function showMap(key){
  press($$('#map-pick button'), b => b.dataset.r === key);
  $('#m-on').setAttribute('d', ROUTES[key].d);
  if (window.Motion) Motion.drive(); else $('#m-car').style.display = 'none';
}
$('#map-pick').addEventListener('click', e => { const b = e.target.closest('button'); if (b) showMap(b.dataset.r); });

car.value = 'camper'; quote(); showMap('coast');
