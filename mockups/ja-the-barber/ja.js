// JA The Barber sample site. Motion (motion.dev) for interaction, canvas for the two-ink halftone prints.
import * as M from "https://cdn.jsdelivr.net/npm/motion@14.14.0/+esm";
const { animate, scroll, inView, press, hover, stagger } = M;

const EASE = [0.22, 1, 0.36, 1];
const SPRING = { type: "spring", visualDuration: 0.35, bounce: 0.2 };
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wide = matchMedia("(min-width: 861px)");
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const peso = n => "₱" + n.toLocaleString("en-PH");

/* ---------------- data (from his Facebook page and both Setmore pages) ---------------- */
const SHOPS = {
  magalang: {
    name: "Magalang", short: "Magalang", url: "https://magalangbranch.setmore.com/", days: [2, 4, 6],
    services: [
      { id: "classic", name: "Classic cut", desc: "Wash and style", min: 30, price: 300 },
      { id: "shave", name: "Classic cut + shave", desc: "Wash, style and shave", min: 30, price: 350 },
      { id: "premium", name: "Premium cut", desc: "Wash, style, hot towel, massage and shave", min: 60, price: 600 },
    ],
  },
  mexico: {
    name: "Mexico · Cawayan", short: "Mexico", url: "https://jacawayanbranch.setmore.com/", days: [3, 5, 0],
    services: [
      { id: "classic", name: "Classic cut", desc: "Haircut only", min: 30, price: 250 },
      { id: "shave", name: "Classic cut + shave", desc: "Cut and shave", min: 30, price: 300 },
      { id: "premium", name: "Premium cut", desc: "Hot towel and massage", min: 60, price: null },
    ],
  },
};
const CUTS = [
  { img: "img/cut-kid-fade.jpg", name: "Kids low fade", note: "Textured fringe, low fade. Little ones sit in the same chair.", alt: "A boy with a low fade and a textured fringe, seen from the side" },
  { img: "img/cut-skin-fade.jpg", name: "Skin fade", note: "Bald at the sides, sharp line-up at the front.", alt: "Ja fading a client's hair down to the skin with clippers" },
  { img: "img/cut-textured.jpg", name: "Textured crop", note: "Messy top, low taper. The most-asked cut.", alt: "A young man with a textured crop and a low taper" },
  { img: "img/cut-ash-texture.jpg", name: "Grown-out texture", note: "Longer layers with a soft taper at the nape.", alt: "The back of a head with longer textured layers tapering at the nape" },
  { img: "img/cut-duo.jpg", name: "Short crop", note: "Neat and low-maintenance. Shown on two clients.", alt: "Two men side by side with neat short crops" },
];
const REELS = [
  { src: "vid/transform", views: "52K", title: "Shoulder length to a clean cut", alt: "A client with long curly hair having it cut short" },
  { src: "vid/scissor", views: "12K", title: "Sectioned and cut with scissors", alt: "Ja clipping hair into sections and cutting with scissors" },
  { src: "vid/style", views: "10K", title: "Blow-dry and finish", alt: "A client in a white shirt with freshly blow-dried, styled hair" },
  { src: "vid/crop", views: "2.8K", title: "Flat to a textured crop", alt: "A client's straight hair turned into a textured crop" },
];

/* ---------------- Manila time ---------------- */
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAYNAME = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const now = (() => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Manila", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", hourCycle: "h23", weekday: "short" })
    .formatToParts(new Date()).map(x => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, dow: DOW.indexOf(p.weekday) };
})();
const OPEN = 9, CLOSE = 19;
const dateAt = off => new Date(Date.UTC(now.y, now.m - 1, now.d + off));
const fmt = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const shortDate = off => fmt.format(dateAt(off)).replace(",", "");
const dowAt = off => (now.dow + off) % 7;
const shopOn = dow => Object.keys(SHOPS).find(k => SHOPS[k].days.includes(dow)) || null;
const nextOff = key => { for (let o = 0; o < 8; o++) if (SHOPS[key].days.includes(dowAt(o)) && (o > 0 || now.h < CLOSE)) return o; return 0; };
const dayLabel = off => (off === 0 ? "Today, " : off === 1 ? "Tomorrow, " : "") + shortDate(off);

/* ---------------- state ---------------- */
const todayShop = shopOn(now.dow);
const startShop = todayShop && now.h < CLOSE ? todayShop : shopOn(dowAt(1)) || "magalang";
const state = { shop: startShop, svc: "classic", off: nextOff(startShop), cut: null };

/* ---------------- small motion helpers ---------------- */
function swap(el, text) {
  if (!el || el.dataset.want === text || (!el.dataset.want && el.textContent === text)) return;
  el.dataset.want = text;
  if (reduce) { el.textContent = text; return; }
  animate(el, { opacity: 0, y: -12 }, { duration: 0.16, ease: "easeIn" }).then(() => {
    el.textContent = el.dataset.want;
    animate(el, { opacity: [0, 1], y: [12, 0] }, { duration: 0.16, ease: "easeOut" });
  });
}
function odometer(el, value) {
  // Rolling digits: one column of 0-9 per digit, moved with a spring.
  const s = String(value), cols = $$(".col", el);
  if (cols.length !== s.length) {
    el.innerHTML = "";
    el.className = "odo";
    el.append("₱");
    for (const ch of s) {
      const c = document.createElement("span"); c.className = "col";
      c.innerHTML = Array.from({ length: 10 }, (_, i) => `<span>${i}</span>`).join("");
      c.style.transform = `translateY(-${ch}em)`;
      el.append(c);
    }
    el.setAttribute("aria-label", peso(value));
    return;
  }
  el.setAttribute("aria-label", peso(value));
  [...s].forEach((ch, i) => reduce ? (cols[i].style.transform = `translateY(-${ch}em)`)
    : animate(cols[i], { y: `-${ch}em` }, { type: "spring", visualDuration: 0.6, bounce: 0.15, delay: i * 0.05 }));
}
const pulse = el => !reduce && animate(el, { scale: [1, 1.03, 1] }, { duration: 0.35, ease: EASE });

/* ---------------- halftone prints (two misregistered inks = the barber pole) ---------------- */
const INKS = [
  { cls: "ink-b", color: "#2331d8", angle: 15, tone: (r, g, b, d) => Math.pow(d, 0.9) },
  { cls: "ink-r", color: "#e0302f", angle: 75, tone: (r, g, b, d) => Math.min(1, d * 0.5 + Math.max(0, (r - b) / 255 - 0.04) * 1.3) },
];
function renderHalftone(wrap, img) {
  const w = wrap.clientWidth, h = wrap.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const pitch = +(wrap.dataset.pitch || 7) * (w < 260 ? 0.8 : 1);
  // sample the photo, cover-fit, at half resolution
  const sw = Math.ceil(w / 2), sh = Math.ceil(h / 2);
  const off = document.createElement("canvas"); off.width = sw; off.height = sh;
  const o = off.getContext("2d", { willReadFrequently: true });
  const k = Math.max(sw / img.naturalWidth, sh / img.naturalHeight);
  const dw = img.naturalWidth * k, dh = img.naturalHeight * k;
  o.drawImage(img, (sw - dw) / 2, (sh - dh) / 2, dw, dh);
  const px = o.getImageData(0, 0, sw, sh).data;
  for (const ink of INKS) {
    const cv = $("." + ink.cls, wrap); if (!cv) continue;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    c.fillStyle = ink.color; c.beginPath();
    const a = ink.angle * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a);
    const R = Math.hypot(w, h) / 2 + pitch, cx = w / 2, cy = h / 2;
    for (let i = -R; i <= R; i += pitch) for (let j = -R; j <= R; j += pitch) {
      const x = cx + i * cos - j * sin, y = cy + i * sin + j * cos;
      if (x < -pitch || y < -pitch || x > w + pitch || y > h + pitch) continue;
      const sx = Math.min(sw - 1, Math.max(0, x / 2 | 0)), sy = Math.min(sh - 1, Math.max(0, y / 2 | 0));
      const q = (sy * sw + sx) * 4, r = px[q], g = px[q + 1], b = px[q + 2];
      const d = Math.min(1, Math.max(0, (1 - (0.299 * r + 0.587 * g + 0.114 * b) / 255 - 0.06) * 1.22));
      const t = ink.tone(r, g, b, d); if (t < 0.03) continue;
      const rad = pitch * 0.5 * Math.sqrt(t) * 1.18;
      c.moveTo(x + rad, y); c.arc(x, y, rad, 0, Math.PI * 2);
    }
    c.fill();
  }
}
function halftone(wrap) {
  const img = new Image(); img.src = wrap.dataset.halftone;
  return img.decode().then(() => {
    renderHalftone(wrap, img);
    let t; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => renderHalftone(wrap, img), 120); }).observe(wrap);
  }).catch(() => {});
}

/* ---------------- hero: today line ---------------- */
function renderToday() {
  const dot = $("#today-dot"), dayEl = $("#today-day"), line = $("#today-line");
  dayEl.textContent = `Today · ${DAYNAME[now.dow]}`;
  let text, on = true;
  if (!todayShop) { text = "No set shop today. Message first."; on = false; }
  else if (now.h < OPEN) text = `Ja opens ${SHOPS[todayShop].short} at 9 AM`;
  else if (now.h < CLOSE) text = `Ja is in ${SHOPS[todayShop].short} until 7 PM`;
  else { const nk = shopOn(dowAt(1)); text = nk ? `Closed for today. Tomorrow: ${SHOPS[nk].short}` : "Closed for today. Tomorrow: message first"; on = false; }
  line.textContent = text; dot.classList.toggle("off", !on);
  $("#hero-cta-text").textContent = `Book ${SHOPS[startShop].short}` + (state.off === 0 ? " today" : state.off === 1 ? " tomorrow" : "");
}

/* ---------------- week strip ---------------- */
const strip = $("#week-strip"), marker = $(".marker", strip);
function buildWeek() {
  for (let o = 0; o < 7; o++) {
    const dw = dowAt(o), k = shopOn(dw);
    const b = document.createElement("button");
    b.type = "button"; b.className = "day" + (o === 0 ? " is-today" : ""); b.dataset.off = o; b.dataset.branch = k || "none";
    if (!k) b.setAttribute("aria-disabled", "true");
    b.innerHTML = `${o === 0 ? '<span class="now">Today</span>' : ""}<span class="dn">${DOW[dw]}</span><span class="dd">${shortDate(o).split(" ").slice(1).join(" ")}</span>
      <span class="br">${k ? SHOPS[k].short : "Message first"}</span><span class="hr">${k ? "9 AM–7 PM" : "Varies"}</span>`;
    b.setAttribute("aria-label", `${dayLabel(o)}: ${k ? "Ja is in " + SHOPS[k].name + ", 9 AM to 7 PM" : "no set shop, message first"}`);
    b.addEventListener("click", () => { if (!k) return; set({ shop: k, off: o }); });
    strip.append(b);
  }
}
function placeMarker(animateIt) {
  const cell = $(`.day[data-off="${state.off}"]`, strip); if (!cell) return;
  $$(".day", strip).forEach(d => d.setAttribute("aria-pressed", d === cell ? "true" : "false"));
  const x = cell.offsetLeft - 2;
  if (animateIt && !reduce) animate(marker, { x }, SPRING); else marker.style.transform = `translateX(${x}px)`;
}

/* ---------------- prices menu ---------------- */
const menu = $("#menu");
function renderMenu() {
  const shop = SHOPS[state.shop];
  $$("[data-branch-btn]").forEach(b => b.setAttribute("aria-pressed", b.dataset.branchBtn === state.shop ? "true" : "false"));
  if (!menu.children.length) menu.innerHTML = shop.services.map(s => `<li data-svc="${s.id}"><span class="nm"></span><span class="ds"></span><span class="pr num"></span></li>`).join("");
  for (const s of shop.services) {
    const li = $(`[data-svc="${s.id}"]`, menu);
    swap($(".nm", li), s.name);
    swap($(".ds", li), s.price ? `${s.desc} · ${s.min === 60 ? "1 hour" : "30 min"}` : s.desc);
    const pr = $(".pr", li);
    if (s.price == null) { pr.className = "pr na"; pr.textContent = "Magalang only"; pr.removeAttribute("aria-label"); }
    else { if (pr.classList.contains("na")) { pr.className = "pr num"; pr.textContent = ""; } let o = $(".odo", pr); if (!o) { o = document.createElement("span"); pr.append(o); } odometer(o, s.price); }
  }
}

/* ---------------- booking form ---------------- */
const svcBox = $("#svc-choices");
function renderBooker() {
  const shop = SHOPS[state.shop];
  $$('input[name="shop"]').forEach(i => (i.checked = i.value === state.shop));
  if (!shop.services.find(s => s.id === state.svc)?.price) state.svc = "classic";
  svcBox.innerHTML = shop.services.map(s => `<label class="choice"><input type="radio" name="svc" value="${s.id}" ${s.id === state.svc ? "checked" : ""} ${s.price ? "" : "disabled"}>
    <b>${s.name}</b><small>${s.price ? s.desc : "Magalang only"}</small><span class="p num">${s.price ? peso(s.price) : "—"}</span></label>`).join("");
  const svc = shop.services.find(s => s.id === state.svc);
  swap($("#sum-title"), `${svc.name} in ${shop.short}`);
  swap($("#sum-shop"), shop.name);
  swap($("#sum-day"), dayLabel(state.off));
  swap($("#sum-cut"), state.cut || "Your choice");
  swap($("#sum-dur"), svc.min === 60 ? "1 hour" : "30 min");
  $("#sum-price").textContent = peso(svc.price);
  $("#go").href = shop.url;
  swap($("#week-cta-text"), `${shortDate(state.off)} in ${shop.short}`);
  $("#go span").textContent = `Choose a time on Setmore`;
}
svcBox.addEventListener("change", e => set({ svc: e.target.value }));
$("#shop-choices").addEventListener("change", e => set({ shop: e.target.value, off: nextOff(e.target.value) }));
$$("[data-branch-btn]").forEach(b => b.addEventListener("click", () => set({ shop: b.dataset.branchBtn, off: nextOff(b.dataset.branchBtn) })));

function set(patch) {
  const prevShop = state.shop, prevOff = state.off;
  Object.assign(state, patch);
  renderMenu(); renderBooker();
  if (prevOff !== state.off || prevShop !== state.shop) placeMarker(true);
}

/* ---------------- lookbook deck ---------------- */
const deck = $("#deck");
function buildDeck() {
  CUTS.forEach((c, i) => {
    const el = document.createElement("article");
    el.className = "card"; el.dataset.i = i;
    el.innerHTML = `<div class="shot"><img src="${c.img}" alt="${c.alt}" loading="lazy" draggable="false">
        <div class="ht-wrap" data-halftone="${c.img}" data-pitch="6" aria-hidden="true"><canvas class="ink ink-b"></canvas><canvas class="ink ink-r"></canvas></div></div>
      <div class="cap"><b>${c.name}</b><span>${c.note}</span><button type="button" class="pick">Book this cut</button></div>`;
    $(".pick", el).addEventListener("click", () => {
      state.cut = c.name; renderBooker();
      $("#book").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
      setTimeout(() => pulse($(".ticket")), reduce ? 0 : 450);
    });
    deck.append(el);
  });
}
function fan() {
  const cards = $$(".card", deck), mid = (cards.length - 1) / 2;
  cards.forEach((card, i) => {
    const rot = wide.matches ? (i - mid) * 7 : 0, y = wide.matches ? Math.abs(i - mid) * 14 : 0;
    card.dataset.rot = rot;
    card.style.marginTop = y + "px"; // fan offset lives in layout, so drag owns x/y
    card.style.zIndex = wide.matches ? String(10 - Math.round(Math.abs(i - mid))) : "";
    if (reduce) card.style.transform = `rotate(${rot}deg)`;
    else animate(card, { rotate: rot, y: 0, x: 0, scale: 1 }, { duration: 0 });
  });
}

/* ---------------- reels ---------------- */
function buildReels() {
  const s = $("#strip");
  s.innerHTML = REELS.map(r => `<figure class="reel"><div class="frame">
      <video src="${r.src}.mp4" poster="${r.src}.jpg" muted loop playsinline preload="none" aria-label="${r.alt}"></video>
      <span class="views num">${r.views} views</span>
      <button class="play" type="button" aria-label="Play clip"><svg><use href="#i-play"/></svg></button></div>
      <figcaption><b>${r.title}</b>Facebook reel</figcaption></figure>`).join("");
  $$(".play", s).forEach(b => b.addEventListener("click", () => { const v = b.previousElementSibling.previousElementSibling; v.paused ? (v.play(), b.style.opacity = 0) : (v.pause(), b.style.opacity = 1); }));
}

/* ---------------- boot ---------------- */
buildWeek(); buildDeck(); buildReels();
renderToday(); renderMenu(); renderBooker();
requestAnimationFrame(() => placeMarker(false));
addEventListener("resize", () => placeMarker(false));
const hint = () => { $("#deck-hint").textContent = wide.matches && !reduce ? 'Drag a card. Tap "Book this cut" to carry it to the booking form.' : 'Swipe the prints. Each one turns into the photo when it stops in the middle.'; };
fan(); hint(); wide.addEventListener("change", () => { fan(); hint(); });
const heroWrap = $("#hero-print .ht-wrap");
const heroReady = halftone(heroWrap);
$$("[data-halftone]").forEach(w => w !== heroWrap && halftone(w));

// Mobile and reduced motion: show the photo when a card is centred (no drag there).
inView(".card", card => { if (!wide.matches || reduce) card.classList.add("reveal"); return () => { if (!wide.matches) card.classList.remove("reveal"); }; }, { root: deck, amount: 0.7 });

if (reduce) {
  // Frozen but designed: inks in register, prices set, videos paused with a play button.
  $$("#hero-print .ink-r").forEach(c => (c.style.transform = "translate(3px,2px)"));
} else {
  // Barber-pole progress bar
  scroll(animate(".pole", { scaleX: [0, 1] }, { ease: "linear" }));
  scroll(animate("#strip-bar", { scaleX: [0, 1] }, { ease: "linear" }), { container: $("#strip"), axis: "x" });

  // Hero: copy rises in, then the two inks slide into register like a press run
  animate("[data-hero]", { opacity: [0, 1], y: [18, 0] }, { duration: 0.55, ease: EASE, delay: stagger(0.07) });
  const print = $("#hero-print"), inkR = $("#hero-print .ink-r"), inkB = $("#hero-print .ink-b");
  animate(print, { opacity: [0, 1], rotate: [6, 1.5], y: [30, 0] }, { duration: 0.7, ease: EASE, delay: 0.15 });
  inkR.style.transform = "translate(26px,16px)"; inkB.style.transform = "translate(-12px,-8px)";
  heroReady.then(() => {
    animate(inkR, { x: [26, 3], y: [16, 2] }, { type: "spring", visualDuration: 0.9, bounce: 0.25, delay: 0.35 });
    animate(inkB, { x: [-12, 0], y: [-8, 0] }, { type: "spring", visualDuration: 0.9, bounce: 0.25, delay: 0.35 });
  });
  // Print shift on hover: the red plate slips a few px
  hover(print, () => { animate(inkR, { x: 9, y: 5 }, SPRING); return () => animate(inkR, { x: 3, y: 2 }, SPRING); });

  // Section reveals: heading first, details settle 50 ms later
  $$("[data-reveal]").forEach(el => (el.style.opacity = 0));
  inView("[data-reveal]", el => { animate(el, { opacity: [0, 1], y: [18, 0] }, { duration: 0.5, ease: EASE }); }, { amount: 0.25 });
  inView("#week-strip", el => { animate($$(".day", el), { opacity: [0, 1], y: [10, 0] }, { duration: 0.3, ease: EASE, delay: stagger(0.03) }); }, { amount: 0.3 });
  inView("#quotes", el => { animate($$(".quote", el), { opacity: [0, 1], y: [24, 0] }, { duration: 0.45, ease: EASE, delay: stagger(0.06) }); }, { amount: 0.3 });
  inView("#menu", el => { $$(".odo", el).forEach(o => { const cols = $$(".col", o); cols.forEach((c, i) => animate(c, { y: ["0em", c.style.transform.match(/-?\d+em/)[0]] }, { type: "spring", visualDuration: 0.9, bounce: 0.1, delay: 0.1 + i * 0.06 })); }); }, { amount: 0.5 });

  // Videos play only while on screen
  inView("video", v => { v.play().catch(() => {}); return () => v.pause(); }, { amount: 0.4 });

  // Press feedback everywhere you can tap
  press(".btn, .seg button, .day, .pick, .choice", el => { animate(el, { scale: 0.97 }, { duration: 0.12 }); return () => animate(el, { scale: 1 }, SPRING); });

  // Lookbook: fanned prints you can pick up (desktop). Lifting a print reveals the photo under the ink.
  const cards = $$(".card", deck);
  cards.forEach(card => {
    hover(card, () => {
      if (!wide.matches) return;
      card.classList.add("reveal"); card.style.zIndex = 30;
      animate(card, { rotate: 0, y: -18, scale: 1.04 }, SPRING);
      return () => { if (card.dataset.dragging) return; card.classList.remove("reveal"); card.style.zIndex = String(10 - Math.round(Math.abs(card.dataset.i - 2))); animate(card, { rotate: +card.dataset.rot, y: 0, scale: 1 }, SPRING); };
    });
  });
  if (typeof M.drag === "function") {
    let stops = [];
    const arm = () => {
      stops.forEach(s => s && s()); stops = [];
      if (!wide.matches) return;
      cards.forEach(card => stops.push(M.drag(card, {
        snapToOrigin: true, elastic: 0.6,
        onStart: () => { card.dataset.dragging = 1; card.classList.add("reveal"); card.style.zIndex = 40; animate(card, { scale: 1.12, rotate: 0 }, SPRING); },
        onEnd: () => { delete card.dataset.dragging; animate(card, { scale: 1, rotate: +card.dataset.rot }, { type: "spring", visualDuration: 0.4, bounce: 0.3 }); setTimeout(() => card.classList.remove("reveal"), 300); },
      })));
    };
    arm(); wide.addEventListener("change", arm);
  } else {
    $("#deck-hint").textContent = 'Hover a card to see the photo. Tap "Book this cut" to carry it to the booking form.';
  }
}
