/* Every price on the page comes from RATES. The table in index.html shows the same numbers. */
const RATES = {
  car: {
    sedan: { name: "Sedan", a: "a", day: 1850 },
    mpv: { name: "MPV", a: "an", day: 2750 },
    van: { name: "Van", a: "a", day: 3950 }
  },
  // fee: one charge per trip for the distance, however many days you stay
  place: {
    pampanga: { name: "Pampanga", prep: "around", fee: 0 },
    subic: { name: "Subic", prep: "to", fee: 650 },
    manila: { name: "Manila", prep: "to", fee: 750 },
    tagaytay: { name: "Tagaytay", prep: "to", fee: 1350 },
    baler: { name: "Baler", prep: "to", fee: 1550 },
    baguio: { name: "Baguio", prep: "to", fee: 1650 },
    launion: { name: "La Union", prep: "to", fee: 1750 },
    vigan: { name: "Vigan", prep: "to", fee: 2950 }
  },
  driverDay: 1250,
  deposit: { self: 5000, driver: 2000 }
};

const T = "https://thumb.wikimedia.org/wikipedia/commons/thumb/";
// r: width divided by height, y: vertical crop, z: zoom to hide a scan border
const PHOTOS = {
  pampanga: {"f":"f/fc/JfMountArayat0867MexicoPampangafvf_01.JPG/*px-JfMountArayat0867MexicoPampangafvf_01.JPG","r":1.56,"w":[960,1280,1920,3840],"y":56,"cap":"Mount Arayat, Pampanga","alt":"Mount Arayat under a blue sky, seen across dry harvested fields and tall grass","by":"Judgefloro","lic":"CC BY-SA 4.0"},
  subic: {"f":"6/68/Subic_Bay_Landscape.jpg/*px-Subic_Bay_Landscape.jpg","r":1.5,"w":[960,1280,1920],"y":45,"cap":"Subic Bay","alt":"Blue water at Subic Bay with green hills and mountains behind it","by":"Vernongstamm","lic":"CC BY-SA 4.0"},
  manila: {"f":"3/30/Manila_Bay_-_The_natural_harbor_2019.jpg/*px-Manila_Bay_-_The_natural_harbor_2019.jpg","r":1.78,"w":[960,1280,1920,3840],"y":62,"cap":"Manila Bay, from the harbor","alt":"High-rise buildings and moored boats reflected in the still water of Manila Bay","by":"Diolinacuracho","lic":"CC BY-SA 4.0"},
  tagaytay: {"f":"a/a4/Panorama_of_Lake_Taal_%26_Volcano%2C_Philippines.jpg/*px-Panorama_of_Lake_Taal_%26_Volcano%2C_Philippines.jpg","r":2.97,"w":[960,1280,1920,3840],"y":45,"cap":"Taal Lake, from Tagaytay","alt":"Taal Lake with the volcano island in the middle, seen from a grassy ridge in Tagaytay","by":"Ray in Manila","lic":"CC BY 2.0"},
  baler: {"f":"7/70/Diguisit_Beachfront_Panoramic%2C_Baler_Aurora_Philippines.jpg/*px-Diguisit_Beachfront_Panoramic%2C_Baler_Aurora_Philippines.jpg","r":7.07,"w":[960,1280,1920,3840],"y":50,"cap":"Diguisit Beach, Baler","alt":"Clear shallow sea at Diguisit Beach in Baler, with rock islands on the horizon","by":"blackwingresearchgroup","lic":"CC BY-SA 4.0"},
  baguio: {"f":"e/e4/Baguio_City_%28day%29.jpg/*px-Baguio_City_%28day%29.jpg","r":4.66,"w":[960,1280,1920,3840],"y":50,"z":1.05,"cap":"Baguio, seen from SM Baguio","alt":"Baguio City buildings in low golden light, with houses covering the hills behind","by":"Haveblue","lic":"CC BY-SA 3.0"},
  launion: {"f":"0/01/Surf%E2%80%99s_up.jpg/*px-Surf%E2%80%99s_up.jpg","r":1.5,"w":[960,1280,1920,3840],"y":42,"cap":"Surf at San Juan, La Union","alt":"A surfer carrying a yellow longboard past breaking waves in San Juan, La Union","by":"Psalm91st","lic":"CC BY-SA 4.0"},
  vigan: {"f":"a/a4/Allan_Jay_Quesada_-_Vigan_Calle_Crisologo_DSC_1917.jpg/*px-Allan_Jay_Quesada_-_Vigan_Calle_Crisologo_DSC_1917.jpg","r":1.43,"w":[960,1280,1920,3840],"y":70,"cap":"Calle Crisologo, Vigan","alt":"A horse-drawn kalesa passing old stone houses on Calle Crisologo in Vigan","by":"Allan Jay Quesada","lic":"CC BY-SA 4.0"}
};

const $ = id => document.getElementById(id);
const peso = n => "₱" + n.toLocaleString("en-PH");
const plural = n => n + (n === 1 ? " day" : " days");
const wait = ms => new Promise(r => setTimeout(r, ms));
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const pick = { car: $("car"), place: $("place"), days: $("days"), mode: $("mode") };
const say = document.querySelector(".say"), pano = $("pano");

/* ---------- The sum ---------- */
function quote() {
  const car = RATES.car[pick.car.value], place = RATES.place[pick.place.value];
  const days = Number(pick.days.value), driver = pick.mode.value === "driver";
  const lines = [
    [`${car.name}, ${plural(days)} × ${peso(car.day)}`, car.day * days, peso(car.day * days)],
    [place.fee ? `Distance to ${place.name}, charged once` : "Distance within Pampanga", place.fee, place.fee ? peso(place.fee) : "Included"],
    driver ? [`Driver, ${plural(days)} × ${peso(RATES.driverDay)}`, RATES.driverDay * days, peso(RATES.driverDay * days)] : ["Self-drive, no driver", 0, peso(0)]
  ];
  return { car, place, days, driver, lines, total: lines.reduce((s, l) => s + l[1], 0), deposit: RATES.deposit[driver ? "driver" : "self"] };
}

/* Shows the new amount at once and flips in only the digits that changed, so no made-up number is ever on screen. */
function digits(el, text) {
  if (el.dataset.now === text) return;
  const old = el.dataset.now ?? el.textContent, first = !("now" in el.dataset);
  el.dataset.now = text;
  const spoken = document.createElement("span"), shown = document.createElement("span");
  spoken.className = "vh"; spoken.textContent = text;
  shown.setAttribute("aria-hidden", "true");
  [...text].forEach((ch, i) => {
    const s = document.createElement("span");
    s.className = "d"; s.textContent = ch;
    shown.append(s);
    if (!first && !calm.matches && old[old.length - text.length + i] !== ch) flapIn(s);
  });
  el.replaceChildren(spoken, shown);
}
const flapIn = (el, delay = 0) => el.animate([{ transform: "perspective(500px) rotateX(88deg)" }, { transform: "perspective(500px) rotateX(-12deg)", offset: .7 }, { transform: "none" }], { duration: 240, delay, easing: "ease-out", fill: "backwards" });

const rows = [...$("lines").children];
function render() {
  const q = quote();
  $("art").textContent = q.car.a;
  $("prep").textContent = q.place.prep;
  digits($("price"), peso(q.total));
  q.lines.forEach((l, i) => { rows[i].children[0].textContent = l[0]; digits(rows[i].children[1], l[2]); });
  digits(rows[3].children[1], peso(q.total));
  $("deposit").textContent = `Plus a ${peso(q.deposit)} deposit, returned after the trip. Fuel, tolls and parking are yours to pay.`;
  $("said").textContent = "";
  $("manual").hidden = true;
  fit(say);
}

/* Browsers without field-sizing give a select the width of its longest option. Measure the chosen one instead. */
const ruler = document.createElement("canvas").getContext("2d");
function fit(root) {
  if (CSS.supports("field-sizing", "content")) return;
  for (const s of root.querySelectorAll("select")) {
    const c = getComputedStyle(s), size = parseFloat(c.fontSize), text = s.selectedOptions[0].text;
    ruler.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;
    s.style.width = Math.ceil(ruler.measureText(text).width + text.length * (parseFloat(c.letterSpacing) || 0) + size * .44) + "px";
  }
}

/* ---------- The window: one long strip of country that drifts, can be dragged, and travels to the next place ---------- */
const FADE = .07, ROOM = .16;       // soft joint between two places, and spare width to drift in (share of the window)
const DRIFT = 20;                    // pixels a second
let W = 1, H = 1, view = null, next = null, trip = 0, tripTime = 0, tripDone = null;
let speed = 0, way = 1, held = null, paused = false, inView = true, last = 0, loop = 0;

function size(v) {
  const p = v.p, z = p.z || 1;
  v.w = Math.max(W * (1 + ROOM + 2 * FADE), H * z * p.r);
  v.h = v.w / p.r;
  v.top = z > 1 ? (H - v.h) / 2 : (H - v.h) * p.y / 100;
  v.min = W * FADE; v.max = v.w - W * (1 + FADE);
  v.x = Math.min(v.max, Math.max(v.min, v.x ?? v.min));
  v.img.style.width = v.w + "px"; v.img.style.height = v.h + "px";
}
const put = (v, shift) => { v.img.style.transform = `translate3d(${(shift - v.x).toFixed(2)}px,${v.top.toFixed(1)}px,0)`; };

function measure() {
  if (!pano.classList.contains("moving")) return;
  W = pano.clientWidth; H = pano.clientHeight;
  for (const v of [view, next]) if (v) size(v);
  draw();
}
function draw() {
  const e = trip < .5 ? 4 * trip ** 3 : 1 - (2 - 2 * trip) ** 3 / 2;   // pull away, cruise, slow down
  const gone = e * W * (1 + FADE);
  if (view) put(view, next ? -gone : 0);
  if (next) put(next, next.min + W - gone);
}
function frame(now) {
  loop = requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  if (next) {
    trip = Math.min(1, trip + dt / tripTime);
    if (trip >= .5 && !next.named) { next.named = true; name(next.p); }
    if (trip === 1) land();
  } else if (view && !held && !paused) {
    speed += (DRIFT * way - speed) * Math.min(1, dt * 1.6);
    view.x += speed * dt;
    if (view.x > view.max - 30) way = -1; else if (view.x < view.min + 30 && way < 0) way = 1;
    view.x = Math.min(view.max, Math.max(view.min, view.x));
  }
  draw();
  demoTick(dt);
}
function run() {
  const on = inView && !document.hidden && !calm.matches;
  if (on && !loop) { last = performance.now(); loop = requestAnimationFrame(frame); }
  if (!on && loop) { cancelAnimationFrame(loop); loop = 0; if (next) land(); }
}
function land() {
  if (!next) return;
  if (!next.named) name(next.p);
  view.img.remove(); view = next; next = null; trip = 0; way = 1; speed = DRIFT * 3;
  tripDone?.(); tripDone = null;
}
function travel(img, p) {
  land();
  const v = { img, p };
  size(v);
  img.classList.add("next");
  next = v; trip = 0; tripTime = 1.7; speed = 0;
  put(v, v.min + W);
  pano.append(img);
  return new Promise(r => { tripDone = r; if (!loop) land(); });
}
function name(p) { $("where").textContent = p.cap; $("by").textContent = `Photo: ${p.by}, ${p.lic}`; }

const loaded = {};
function photo(key) {
  return loaded[key] ||= (async () => {
    const p = PHOTOS[key], img = new Image();
    img.alt = p.alt; img.draggable = false;
    img.sizes = Math.round(Math.max(pano.clientWidth * (calm.matches ? 1 : 1.3), pano.clientHeight * p.r)) + "px";
    img.srcset = p.w.map(w => `${T}${p.f.replace("*", w)} ${w}w`).join(", ");
    img.src = T + p.f.replace("*", 1920);
    try { await img.decode(); } catch { delete loaded[key]; return null; }
    return img;
  })();
}

let turn = 0;
async function showPlace() {
  const key = pick.place.value, p = PHOTOS[key], mine = ++turn;
  if ((next || view)?.p === p) return;
  // The old photo must never sit above the new place's name, so say it is loading and dim it.
  const slow = setTimeout(() => {
    land();
    $("where").textContent = `Loading the ${RATES.place[key].name} photo`;
    $("by").textContent = "";
    pano.classList.add("wait");
  }, 60);
  const got = await photo(key);
  clearTimeout(slow);
  if (mine !== turn) return;               // a later choice has already replaced this one
  pano.classList.remove("wait");
  if (!got) { land(); pano.replaceChildren(); view = null; $("where").textContent = `The ${RATES.place[key].name} photo did not load`; $("by").textContent = ""; return; }
  const img = got.cloneNode(); img.className = "";
  if (pano.classList.contains("moving") && view) return travel(img, p);
  if (pano.classList.contains("moving")) { pano.replaceChildren(img); view = { img, p }; size(view); draw(); }
  else {
    img.style.setProperty("--y", p.y + "%"); img.style.setProperty("--z", p.z || 1);
    const old = [...pano.children];
    img.className = "in"; pano.append(img); view = { img, p };
    setTimeout(() => old.forEach(o => o.remove()), 260);
  }
  name(p);
}

pano.addEventListener("pointerdown", e => {
  if (!pano.classList.contains("moving") || !view || next || e.button) return;
  stopDemo();
  held = { x: e.clientX, at: view.x, t: e.timeStamp, v: 0 };
  pano.setPointerCapture(e.pointerId); pano.classList.add("held");
});
pano.addEventListener("pointermove", e => {
  if (!held || !view) return;
  const x = Math.min(view.max, Math.max(view.min, held.at - (e.clientX - held.x))), dt = (e.timeStamp - held.t) / 1000;
  if (dt > 0) held.v = held.v * .6 + (x - view.x) / dt * .4;
  held.t = e.timeStamp; view.x = x;
});
for (const type of ["pointerup", "pointercancel"]) pano.addEventListener(type, () => {
  if (!held) return;
  speed = Math.max(-900, Math.min(900, held.v)); way = speed < 0 ? -1 : 1;  // let go and it coasts
  held = null; pano.classList.remove("held");
});

/* ---------- The demo: the sentence plans trips by itself until someone touches it ---------- */
let demo = false, busy = false, hover = false, due = 2.4, plan = null, stops = 0;
const units = () => [...say.querySelectorAll(":scope > .u, :scope > .blank, :scope > .keep")];

/* Change one control. The word, its article and every amount change in the same instant, while the flap is edge-on. */
async function flip(key, value) {
  const s = pick[key], box = s.parentNode;
  if (s.value === value) return;
  const out = s.animate([{ transform: "none" }, { transform: "perspective(700px) rotateX(-90deg)" }], { duration: 130, easing: "ease-in", fill: "forwards" });
  await wait(130);
  if (!demo) { out.cancel(); return; }
  set({ [key]: value });
  out.cancel();
  s.animate([{ transform: "perspective(700px) rotateX(90deg)" }, { transform: "perspective(700px) rotateX(-14deg)", offset: .7 }, { transform: "none" }], { duration: 260, easing: "ease-out" });
}

/* Set values, then slide the words that moved from where they were. */
function set(values) {
  const all = units(), boxes = Object.keys(values).map(k => pick[k].parentNode);
  const at = all.map(u => u.getBoundingClientRect()), wide = boxes.map(b => b.offsetWidth);
  for (const k in values) pick[k].value = values[k];
  render();
  if (calm.matches) return;
  const glide = { duration: 240, easing: "cubic-bezier(.22,1,.36,1)" };
  all.forEach((u, i) => {
    const now = u.getBoundingClientRect(), dx = at[i].left - now.left;
    if (Math.abs(at[i].top - now.top) > 4) u.animate([{ opacity: 0 }, { opacity: 1 }], glide);
    else if (Math.abs(dx) > 1) u.animate([{ transform: `translateX(${dx}px)` }, { transform: "none" }], glide);
  });
  boxes.forEach((b, i) => {
    if (b.offsetWidth === wide[i]) return;
    b.animate([{ transform: `scaleX(${wide[i] / b.offsetWidth})` }, { transform: "none" }], { ...glide, pseudoElement: "::before" });
  });
}

/* Only show trips whose sentence keeps its number of lines at every step, so nothing below it moves. */
const ORDER = ["place", "car", "days", "mode"];
const ROUTE = ["subic", "vigan", "baler", "manila", "baguio", "launion", "tagaytay"];
const IDEAS = [["sedan", 2, "self"], ["mpv", 4, "driver"], ["van", 2, "driver"], ["sedan", 5, "driver"], ["mpv", 3, "self"], ["van", 4, "self"], ["sedan", 1, "self"]];
function nextTrip() {
  const twin = say.cloneNode(true), get = k => twin.querySelector("#" + k);
  const sel = Object.fromEntries(ORDER.map(k => [k, get(k)]));
  twin.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;width:${say.offsetWidth}px`;
  twin.setAttribute("aria-hidden", "true"); twin.inert = true;
  say.after(twin);
  const height = say.offsetHeight, from = Object.fromEntries(ORDER.map(k => [k, pick[k].value]));
  let found = null;
  search: for (let i = 0; i < ROUTE.length; i++) {
    const place = ROUTE[(stops + i) % ROUTE.length];
    if (place === from.place) continue;
    for (let j = 0; j < IDEAS.length; j++) {
      const [car, days, mode] = IDEAS[(stops + j) % IDEAS.length], to = { place, car, days: String(days), mode };
      if (car === from.car || to.days === from.days) continue;
      for (const k in from) sel[k].value = from[k];
      let ok = true;
      for (const k of ORDER) {
        sel[k].value = to[k];
        get("art").textContent = RATES.car[sel.car.value].a;
        fit(twin);
        // widest total there is, so the real one always fits
        get("price").textContent = "₱88,888";
        if (twin.offsetHeight !== height) { ok = false; break; }
      }
      if (ok) { found = to; stops += i + 1; break search; }
    }
  }
  twin.remove();
  return found;
}

function demoTick(dt) {
  if (!demo || busy || hover || paused || next) return;
  due -= dt;
  if (due > 0) return;
  if (!plan) {
    const to = nextTrip();
    if (!to) { due = 8; return; }
    plan = { to, img: null };
    const mine = plan;
    photo(to.place).then(img => { if (img) mine.img = img; else if (plan === mine) { plan = null; due = 4; } });
  }
  if (plan.img) go(plan);                  // a slow photo just means staying here a little longer
}
async function go({ to, img }) {
  busy = true;
  const s = img.cloneNode();
  await flip("place", to.place);
  if (demo) {
    const there = travel(s, PHOTOS[to.place]);
    for (const k of ORDER.slice(1)) { if (!demo) break; await wait(110); if (demo) await flip(k, to[k]); }
    await there;
  }
  plan = null; busy = false; due = 4.6;
}
function stopDemo() {
  if (!demo) return;
  demo = false; plan = null;
  $("price").setAttribute("aria-live", "polite");
  say.getAnimations({ subtree: true }).forEach(a => a.cancel());   // hold still under the visitor's finger
}
for (const type of ["pointerdown", "focusin", "keydown", "change"]) say.addEventListener(type, stopDemo, true);
say.addEventListener("pointerenter", e => { hover = e.pointerType === "mouse"; });
say.addEventListener("pointerleave", () => { hover = false; });

$("pause").addEventListener("click", () => {
  paused = !paused;
  $("pause").textContent = paused ? "Play" : "Pause";
  $("pause").setAttribute("aria-label", paused ? "Play the moving view" : "Pause the moving view");
});

/* ---------- Controls ---------- */
function summary() {
  const q = quote();
  return [
    "Trip summary (sample website, made-up prices)",
    `Vehicle: ${q.car.name}`,
    `Going: ${q.place.prep} ${q.place.name}`,
    `Length: ${plural(q.days)}`,
    `Driving: ${q.driver ? "with a driver" : "self-drive"}`,
    ...q.lines.map(l => `${l[0]}: ${l[2]}`),
    `Total: ${peso(q.total)}`,
    `Deposit, returned after the trip: ${peso(q.deposit)}`,
    "Pick-up date and time: "
  ].join("\n");
}

for (const s of Object.values(pick)) s.addEventListener("change", render);
pick.place.addEventListener("change", showPlace);

let ticked;
$("copy").addEventListener("click", async () => {
  stopDemo();
  const text = summary(), box = $("manual"), b = $("copy");
  try {
    await navigator.clipboard.writeText(text);
    $("said").textContent = "Copied. Nothing was sent to anyone.";
    b.classList.remove("done"); void b.offsetWidth; b.classList.add("done");
    $("label").textContent = "Copied";
    clearTimeout(ticked);
    ticked = setTimeout(() => { b.classList.remove("done"); $("label").textContent = "Copy trip summary"; }, 2200);
  } catch {
    box.value = text; box.hidden = false; box.focus(); box.select();
    $("said").textContent = "Your browser blocked copying, so here is the text. Nothing was sent to anyone.";
  }
});
$("copy").addEventListener("pointerdown", stopDemo);

/* "Price a trip in this", places and prices in the table all fill in the sentence. */
document.addEventListener("click", e => {
  const b = e.target.closest("[data-set]");
  if (!b) return;
  stopDemo();
  const values = Object.fromEntries(b.dataset.set.split(" ").map(s => s.split(":")));
  const from = b.getBoundingClientRect();
  set(values);
  if (values.place) showPlace();
  pick[Object.keys(values)[0]].focus({ preventScroll: true });
  if (b.classList.contains("cell") && !calm.matches) fly(b, from);
  $("trip").scrollIntoView();
});
/* The pressed price travels up to the price in the sentence while the page scrolls there. */
function fly(cell, from) {
  const goal = $("price").getBoundingClientRect(), trip = $("trip").getBoundingClientRect();
  const g = document.createElement("span"), size = parseFloat(getComputedStyle(cell).fontSize), big = parseFloat(getComputedStyle($("price")).fontSize);
  g.className = "ghost"; g.textContent = cell.textContent; g.style.fontSize = big + "px"; g.style.lineHeight = 1; g.setAttribute("aria-hidden", "true");
  document.body.append(g);
  const y = goal.top - trip.top + 16;
  g.animate([
    { transform: `translate(${from.left}px,${from.top + 8}px) scale(${size / big})`, opacity: 1 },
    { transform: `translate(${goal.left}px,${y}px) scale(1)`, opacity: 1, offset: .82 },
    { transform: `translate(${goal.left}px,${y}px) scale(1)`, opacity: 0 }
  ], { duration: 760, easing: "cubic-bezier(.45,0,.2,1)" }).finished.finally(() => g.remove());
}
/* Pointing at a price lights its row and column. */
const table = document.querySelector("table");
function light(cell) {
  table.querySelectorAll(".lit").forEach(c => c.classList.remove("lit"));
  if (!cell) return;
  const i = cell.cellIndex;
  for (const r of table.rows) if (i || r === cell.parentNode) r.cells[i].classList.add("lit");
  if (cell.parentNode.parentNode.tagName === "TBODY") for (const c of cell.parentNode.cells) c.classList.add("lit");
}
for (const type of ["pointerover", "focusin"]) table.addEventListener(type, e => light(e.target.closest("td,th")));
for (const type of ["pointerleave", "focusout"]) table.addEventListener(type, () => light(null));

/* ---------- Things that happen on the way down the page ---------- */
const once = (el, share, fn) => {
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); fn(); } }, { threshold: share });
  io.observe(el);
};

/* Each car drives in over streaked scenery and slows to a stop, then the real photo comes into focus. */
function driveIn(shot) {
  const still = shot.firstElementChild, photo = still.querySelector("img"), dir = shot.dataset.faces === "left" ? -1 : 1;
  if (shot.getBoundingClientRect().top < innerHeight) return;            // already on screen, leave it alone
  const make = cls => {
    const d = document.createElement("div"), inner = still.cloneNode(true);
    d.className = cls; d.setAttribute("aria-hidden", "true");
    inner.querySelector("img").alt = "";
    d.append(inner);
    return d;
  };
  const road = make("road"), ride = make("ride");
  road.querySelectorAll(".mask").forEach(m => m.remove());
  shot.append(road, ride);
  shot.classList.add("armed");
  ride.style.transform = `translateX(${-100 * dir}%)`;
  const reveal = () => { shot.classList.remove("armed"); road.remove(); ride.remove(); };
  once(shot, .4, async () => {
    const img = ride.querySelector("img");
    try { await Promise.race([Promise.all([img.decode(), photo.decode()]), wait(2500).then(() => Promise.reject())]); } catch { reveal(); return; }
    const t = { duration: 1700, fill: "both" };
    road.animate([{ transform: `translateX(${16 * dir}%) scaleX(1.4)` }, { transform: `translateX(${-2 * dir}%) scaleX(1.4)` }], { ...t, easing: "cubic-bezier(.2,.7,.3,1)" });
    ride.animate([{ transform: `translateX(${-100 * dir}%)` }, { transform: "none" }], { ...t, easing: "cubic-bezier(.16,.8,.28,1)" });
    await still.animate([{ opacity: 0 }, { opacity: 0, offset: .62 }, { opacity: 1 }], t).finished.catch(() => {});
    still.getAnimations().forEach(a => a.cancel());
    reveal();
  });
}

function scrollMoments() {
  document.querySelectorAll(".shot").forEach(driveIn);

  // the price table fills like a departure board, row after row
  const cells = [...table.tBodies[0].rows].map(r => [...r.querySelectorAll(".cell, .fee")]);
  if (table.getBoundingClientRect().top > innerHeight) once(table.tBodies[0].rows[1], .5, () => cells.forEach((r, i) => r.forEach((c, j) => c.animate([{ transform: "none" }, { transform: "perspective(500px) rotateX(-88deg)", offset: .4 }, { transform: "perspective(500px) rotateX(88deg)", offset: .41 }, { transform: "none" }], { duration: 420, delay: i * 80 + j * 50 }))));

  // the requirements get the green line of the blanks
  document.querySelectorAll(".fill").forEach(f => {
    if (f.getBoundingClientRect().top < innerHeight) return;
    f.classList.add("wait");
    once(f, 1, () => { f.classList.remove("wait"); f.classList.add("drawn"); });
  });

  // the phone number rolls up digit by digit
  const phone = document.querySelector(".phone"), text = phone.textContent;
  once(phone, .1, () => {
    const say = document.createElement("span"), show = document.createElement("span");
    say.className = "vh"; say.textContent = text; show.setAttribute("aria-hidden", "true");
    [...text].forEach((ch, i) => {
      if (ch === " ") { show.append(" "); return; }
      const d = document.createElement("span"), n = document.createElement("i");
      d.className = "d"; n.textContent = ch; d.append(n); show.append(d);
      n.animate([{ transform: "translateY(100%)" }, { transform: "none" }], { duration: 480, delay: i * 38, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" });
    });
    phone.replaceChildren(say, show);
  });
}

/* ---------- Start ---------- */
function startMotion() {
  const img = pano.querySelector("img"), p = PHOTOS[pick.place.value];
  pano.classList.add("moving");
  W = pano.clientWidth; H = pano.clientHeight;
  view = { img, p }; img.draggable = false; size(view); draw();
  speed = 170;                             // already rolling when the page opens, then easing to a cruise
  $("pause").style.visibility = "visible";
  $("pause").setAttribute("aria-label", "Pause the moving view");
  $("price").setAttribute("aria-live", "off");
  demo = true;
  new ResizeObserver(measure).observe(pano);
  new IntersectionObserver(es => { inView = es.at(-1).isIntersecting; run(); }).observe(pano);
  document.addEventListener("visibilitychange", run);
  [...Object.values(pick), $("price")].forEach((el, i) => flapIn(el === $("price") ? el.parentNode : el, 80 + i * 70));
  run();
  scrollMoments();
}

render();
view = { img: pano.querySelector("img"), p: PHOTOS.baguio };
if (!calm.matches && Element.prototype.animate) startMotion();
if (pick.place.value !== "baguio") { if (demo) view.p = PHOTOS.baguio, size(view); showPlace(); }  // the browser restored an earlier choice
calm.addEventListener("change", () => { if (calm.matches) { stopDemo(); run(); $("pause").style.visibility = "hidden"; } });
document.fonts?.ready.then(() => fit(say));
addEventListener("resize", () => { fit(say); plan = null; });
