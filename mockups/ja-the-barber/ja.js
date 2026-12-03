// JA The Barber sample site. Motion (motion.dev) for interaction, canvas for the two-ink halftone prints.
import * as M from "https://cdn.jsdelivr.net/npm/motion@14.14.0/+esm";
const { animate, scroll, inView, press, hover, stagger } = M;

const EASE = [0.22, 1, 0.36, 1];
const SPRING = { type: "spring", visualDuration: 0.35, bounce: 0.2 };
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
// The fanned, draggable lookbook is only for a mouse on a wide screen. Phones and tablets get a plain grid.
const wide = matchMedia("(min-width: 1024px) and (hover: hover)");
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const peso = n => "₱" + n.toLocaleString("en-PH");
const NEWTAB = '<span class="sr"> (opens in a new tab)</span>';
const MESSENGER = "https://m.me/jadlssnts";

/* ---------------- data (from his Facebook page, both Setmore pages and Google Maps) ---------------- */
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
  { img: "img/cut-kid-fade.jpg", name: "Kids low fade", note: "Textured fringe, low fade. Kids sit in the same chair.", alt: "A boy with a low fade and a textured fringe, seen from the side" },
  { img: "img/cut-skin-fade.jpg", name: "Skin fade", note: "Bald at the sides, sharp line-up at the front.", alt: "Ja fading a client's hair down to the skin with clippers" },
  { img: "img/cut-textured.jpg", name: "Textured crop", note: "Messy top, low taper. The most-asked cut.", alt: "A young man with a textured crop and a low taper" },
  { img: "img/cut-ash-texture.jpg", name: "Grown-out texture", note: "Longer layers with a soft taper at the nape.", alt: "The back of a head with longer textured layers tapering at the nape" },
  { img: "img/cut-duo.jpg", name: "Short crop", note: "Neat and easy to keep. Shown on two clients.", alt: "Two men side by side with neat short crops" },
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
const longFmt = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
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
  // Rolling digits: one column of 0-9 per digit, moved with a spring. Hidden from screen readers;
  // the price is read from the plain text next to it.
  const s = String(value), cols = $$(".col", el);
  el.setAttribute("aria-hidden", "true");
  if (cols.length !== s.length) {
    el.innerHTML = ""; el.className = "odo"; el.append("₱");
    for (const ch of s) {
      const c = document.createElement("span"); c.className = "col";
      c.innerHTML = Array.from({ length: 10 }, (_, i) => `<span>${i}</span>`).join("");
      c.style.transform = `translateY(-${ch}em)`;
      el.append(c);
    }
    return;
  }
  [...s].forEach((ch, i) => reduce ? (cols[i].style.transform = `translateY(-${ch}em)`)
    : animate(cols[i], { y: `-${ch}em` }, { type: "spring", visualDuration: 0.6, bounce: 0.15, delay: i * 0.05 }));
}
const pulse = el => !reduce && animate(el, { scale: [1, 1.03, 1] }, { duration: 0.35, ease: EASE });
const say = (id, text) => { const el = $("#" + id); el.textContent = ""; setTimeout(() => (el.textContent = text), 60); };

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

/* ---------------- hero: today line + "here today" on the shop cards ---------------- */
function renderToday() {
  const dot = $("#today-dot"), dayEl = $("#today-day"), line = $("#today-line");
  dayEl.textContent = `Today · ${DAYNAME[now.dow]}`;
  let text, on = true;
  if (!todayShop) { text = "No set shop today. Message Ja first."; on = false; }
  else if (now.h < OPEN) text = `Ja opens in ${SHOPS[todayShop].short} at 9 AM`;
  else if (now.h < CLOSE) text = `Ja is in ${SHOPS[todayShop].short} until 7 PM`;
  else { const nk = shopOn(dowAt(1)); text = nk ? `Closed for today. Tomorrow: ${SHOPS[nk].short}` : "Closed for today. Tomorrow: message first"; on = false; }
  line.textContent = text.replace(/ (AM|PM)/g, " $1"); dot.classList.toggle("off", !on);
  $("#hero-cta-text").textContent = `Book ${SHOPS[startShop].short}` + (state.off === 0 ? " today" : state.off === 1 ? " tomorrow" : "");
  if (todayShop) $(`#shop-${todayShop} .today-tag`).hidden = false;
}

/* ---------------- week ---------------- */
const strip = $("#week-strip"), marker = $(".marker", strip);
function buildWeek() {
  for (let o = 0; o < 7; o++) {
    const dw = dowAt(o), k = shopOn(dw);
    const when = o === 0 ? "Today" : o === 1 ? "Tomorrow" : shortDate(o).split(" ").slice(1).join(" ");
    const inner = `<span class="dn">${DOW[dw]}</span><span class="dd">${when}</span>
      <span class="br">${k ? SHOPS[k].short : "Message first"}</span><span class="hr">${k ? "9 AM–7 PM" : "Hours vary"}</span>`;
    const full = (o === 0 ? "Today, " : o === 1 ? "Tomorrow, " : "") + longFmt.format(dateAt(o)).replace(",", "");
    let b;
    if (k) {
      b = document.createElement("button"); b.type = "button";
      b.setAttribute("aria-label", `${full}: Ja is in ${SHOPS[k].name}, 9 AM to 7 PM. Choose this day.`);
      b.addEventListener("click", () => set({ shop: k, off: o }, true));
    } else {
      // No dead buttons: a day with no set shop opens Messenger instead.
      b = document.createElement("a"); b.href = MESSENGER; b.target = "_blank"; b.rel = "noopener"; b.classList.add("ask");
      b.setAttribute("aria-label", `${full}: no set shop. Message Ja on Messenger (opens in a new tab).`);
    }
    b.classList.add("day"); if (o === 0) b.classList.add("is-today");
    b.dataset.off = o; b.dataset.branch = k || "none";
    b.innerHTML = inner;
    strip.append(b);
  }
}
function placeMarker(animateIt) {
  const cell = $(`button.day[data-off="${state.off}"]`, strip); if (!cell) return;
  $$("button.day", strip).forEach(d => d.setAttribute("aria-pressed", d === cell ? "true" : "false"));
  const x = cell.offsetLeft - 2, y = cell.offsetTop - 2;
  marker.style.width = cell.offsetWidth + 4 + "px"; marker.style.height = cell.offsetHeight + 4 + "px";
  if (animateIt && !reduce) animate(marker, { x, y }, SPRING); else marker.style.transform = `translate(${x}px,${y}px)`;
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
    if (s.price == null) { pr.className = "pr na"; pr.textContent = "Magalang only"; }
    else {
      if (pr.classList.contains("na")) { pr.className = "pr num"; pr.textContent = ""; }
      let o = $(".odo", pr), t = $(".sr", pr);
      if (!o) { o = document.createElement("span"); t = document.createElement("span"); t.className = "sr"; pr.append(o, t); }
      odometer(o, s.price); t.textContent = peso(s.price);
    }
  }
}

/* ---------------- booking form ---------------- */
const svcBox = $("#svc-choices");
function renderBooker() {
  const shop = SHOPS[state.shop];
  $$('input[name="shop"]').forEach(i => (i.checked = i.value === state.shop));
  if (!shop.services.find(s => s.id === state.svc)?.price) state.svc = "classic";
  const focused = document.activeElement?.name === "svc" ? document.activeElement.value : null;
  svcBox.innerHTML = shop.services.map(s => `<label class="choice"><input type="radio" name="svc" value="${s.id}" ${s.id === state.svc ? "checked" : ""} ${s.price ? "" : "disabled"}>
    <b>${s.name}</b><small>${s.price ? s.desc + (s.min === 60 ? " · 1 hour" : " · 30 min") : "Only at the Magalang shop"}</small><span class="p num">${s.price ? peso(s.price) : ""}</span></label>`).join("");
  if (focused) $(`input[name="svc"][value="${focused}"]`, svcBox)?.focus();
  const svc = shop.services.find(s => s.id === state.svc);
  swap($("#sum-title"), `${svc.name} in ${shop.short}`);
  swap($("#sum-shop"), shop.name);
  swap($("#sum-day"), dayLabel(state.off));
  swap($("#sum-cut"), state.cut || "Your choice");
  swap($("#sum-dur"), svc.min === 60 ? "1 hour" : "30 min");
  $("#sum-price").textContent = peso(svc.price);
  $("#go").href = shop.url;
  $("#go-text").textContent = `Choose a time in ${shop.short}`;
  swap($("#week-cta-text"), `${shortDate(state.off)} in ${shop.short}`);
  $$(".card .pick .btn").forEach(b => { const on = b.dataset.cut === state.cut; b.classList.toggle("on", on); b.textContent = on ? "On your booking ✓" : "Book this cut"; });
}
svcBox.addEventListener("change", e => set({ svc: e.target.value }, true));
$("#shop-choices").addEventListener("change", e => set({ shop: e.target.value, off: nextOff(e.target.value) }, true));
$$("[data-branch-btn]").forEach(b => b.addEventListener("click", () => {
  set({ shop: b.dataset.branchBtn, off: nextOff(b.dataset.branchBtn) });
  say("menu-status", `Showing ${SHOPS[state.shop].name} prices`);
}));

function set(patch, announce) {
  const prevShop = state.shop, prevOff = state.off;
  Object.assign(state, patch);
  renderMenu(); renderBooker();
  if (prevOff !== state.off || prevShop !== state.shop) placeMarker(true);
  if (announce) {
    const shop = SHOPS[state.shop], svc = shop.services.find(s => s.id === state.svc);
    say("sum-status", `Booking updated: ${svc.name} in ${shop.short}, ${dayLabel(state.off)}, ${peso(svc.price)}${state.cut ? ", " + state.cut : ""}.`);
  }
}

/* ---------------- lookbook ---------------- */
const deck = $("#deck");
function buildDeck() {
  CUTS.forEach((c, i) => {
    const el = document.createElement("article");
    el.className = "card"; el.dataset.i = i;
    el.setAttribute("aria-labelledby", `cut-${i}`);
    el.innerHTML = `<div class="shot"><img src="${c.img}" alt="${c.alt}" loading="lazy" draggable="false">
        <div class="ht-wrap" data-halftone="${c.img}" data-pitch="6" aria-hidden="true"><canvas class="ink ink-b"></canvas><canvas class="ink ink-r"></canvas></div></div>
      <div class="cap"><b id="cut-${i}">${c.name}</b><span>${c.note}</span><div class="pick"><button type="button" class="btn" data-cut="${c.name}" aria-describedby="cut-${i}">Book this cut</button></div></div>`;
    $(".pick .btn", el).addEventListener("click", () => {
      state.cut = c.name; renderBooker();
      say("sum-status", `${c.name} added to your booking.`);
      $("#book").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
      const h = $(".summary h3"); h.tabIndex = -1;
      setTimeout(() => { pulse($(".ticket")); h.focus({ preventScroll: true }); }, reduce ? 0 : 450);
    });
    deck.append(el);
  });
}
function fan() {
  const cards = $$(".card", deck), mid = (cards.length - 1) / 2;
  cards.forEach((card, i) => {
    const rot = wide.matches ? (i - mid) * 7 : 0, y = wide.matches ? Math.abs(i - mid) * 14 : 0;
    card.dataset.rot = rot;
    card.style.marginTop = wide.matches ? y + "px" : ""; // fan offset lives in layout, so drag owns x/y
    card.style.zIndex = wide.matches ? String(10 - Math.round(Math.abs(i - mid))) : "";
    if (reduce) card.style.transform = `rotate(${rot}deg)`;
    else animate(card, { rotate: rot, y: 0, x: 0, scale: 1 }, { duration: 0 });
    if (!wide.matches) card.classList.add("reveal");
  });
}

/* ---------------- videos: play while on screen, always pausable ---------------- */
function buildReels() {
  $("#strip").innerHTML = REELS.map(r => `<figure class="reel"><div class="frame vid">
      <video src="${r.src}.mp4" poster="${r.src}.jpg" muted loop playsinline preload="none" aria-label="${r.alt}"></video>
      <span class="views num">${r.views} views</span>
      <button class="vbtn" type="button" aria-label="Play the clip: ${r.title}"><svg aria-hidden="true"><use href="#i-play"/></svg><span>Play</span></button></div>
      <figcaption><b>${r.title}</b>Facebook reel</figcaption></figure>`).join("");
}
function wireVideos() {
  $$(".vid").forEach(box => {
    const v = $("video", box), b = $(".vbtn", box), name = b.getAttribute("aria-label").replace(/^Play /, "");
    const paint = () => {
      const playing = !v.paused;
      $("use", b).setAttribute("href", playing ? "#i-pause" : "#i-play");
      $("span", b).textContent = playing ? "Pause" : "Play";
      b.setAttribute("aria-label", (playing ? "Pause " : "Play ") + name);
    };
    v.addEventListener("play", paint); v.addEventListener("pause", paint);
    b.addEventListener("click", () => { if (v.paused) { v.dataset.user = "play"; v.play().catch(() => {}); } else { v.dataset.user = "pause"; v.pause(); } });
    if (!reduce) inView(box, () => { if (v.dataset.user !== "pause") v.play().catch(() => {}); return () => v.pause(); }, { amount: 0.5 });
  });
}

/* ---------------- "you are here" in both menus ---------------- */
function scrollSpy() {
  const links = $$("[data-nav]");
  const ids = ["week", "cuts", "prices", "book", "reels", "house", "products", "reviews", "find"];
  const secs = ids.map(id => document.getElementById(id));
  const update = () => {
    const line = innerHeight * 0.35;
    let cur = null;
    for (const s of secs) if (s.getBoundingClientRect().top <= line) cur = s.id;
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = "find";
    links.forEach(a => a.dataset.nav === cur ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
  };
  let raf; addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
  update();
}

/* ---------------- boot ---------------- */
buildWeek(); buildDeck(); buildReels(); wireVideos();
renderToday(); renderMenu(); renderBooker();
requestAnimationFrame(() => placeMarker(false));
addEventListener("resize", () => placeMarker(false));
fan(); wide.addEventListener("change", fan);
scrollSpy();
const heroWrap = $("#hero-print .ht-wrap");
const heroReady = halftone(heroWrap);
$$("[data-halftone]").forEach(w => w !== heroWrap && halftone(w));
// Moving focus to a section after a menu tap, so keyboard and screen reader users land where they asked to go.
$$('a[href^="#"]').forEach(a => a.addEventListener("click", () => {
  const t = document.getElementById(a.getAttribute("href").slice(1)); if (!t) return;
  const h = t.matches("main") ? t : $("h2", t) || t;
  if (!h.hasAttribute("tabindex")) h.setAttribute("tabindex", "-1");
  setTimeout(() => h.focus({ preventScroll: true }), reduce ? 0 : 500);
}));

// Touch screens: the product print peels off once it's on screen.
if (!matchMedia("(hover: hover)").matches || reduce) inView(".print.peel", el => { setTimeout(() => el.classList.add("reveal"), reduce ? 0 : 400); }, { amount: 0.6 });

if (reduce) {
  // Frozen but designed: inks in register, photos showing, videos paused with a Play button.
  $$("#hero-print .ink-r").forEach(c => (c.style.transform = "translate(3px,2px)"));
  $$(".card").forEach(c => c.classList.add("reveal"));
} else {
  scroll(animate(".pole", { scaleX: [0, 1] }, { ease: "linear" }));

  // Hero: copy rises in, then the two inks slide into register like a press run
  animate("[data-hero]", { opacity: [0, 1], y: [18, 0] }, { duration: 0.55, ease: EASE, delay: stagger(0.07) });
  const print = $("#hero-print"), inkR = $("#hero-print .ink-r"), inkB = $("#hero-print .ink-b");
  animate(print, { opacity: [0, 1], y: [30, 0] }, { duration: 0.7, ease: EASE, delay: 0.15 });
  inkR.style.transform = "translate(26px,16px)"; inkB.style.transform = "translate(-12px,-8px)";
  heroReady.then(() => {
    animate(inkR, { x: [26, 3], y: [16, 2] }, { type: "spring", visualDuration: 0.9, bounce: 0.25, delay: 0.35 });
    animate(inkB, { x: [-12, 0], y: [-8, 0] }, { type: "spring", visualDuration: 0.9, bounce: 0.25, delay: 0.35 });
  });
  hover(print, () => { animate(inkR, { x: 9, y: 5 }, SPRING); return () => animate(inkR, { x: 3, y: 2 }, SPRING); });

  // Section reveals
  $$("[data-reveal]").forEach(el => (el.style.opacity = 0));
  inView("[data-reveal]", el => { animate(el, { opacity: [0, 1], y: [18, 0] }, { duration: 0.5, ease: EASE }); }, { amount: 0.15 });
  inView("#week-strip", el => { animate($$(".day", el), { opacity: [0, 1], y: [10, 0] }, { duration: 0.3, ease: EASE, delay: stagger(0.03) }); }, { amount: 0.2 });
  inView("#quotes", el => { animate($$(".quote", el), { opacity: [0, 1], y: [24, 0] }, { duration: 0.45, ease: EASE, delay: stagger(0.06) }); }, { amount: 0.2 });
  inView("#menu", el => { $$(".odo", el).forEach(o => { $$(".col", o).forEach((c, i) => animate(c, { y: ["0em", c.style.transform.match(/-?\d+em/)[0]] }, { type: "spring", visualDuration: 0.9, bounce: 0.1, delay: 0.1 + i * 0.06 })); }); }, { amount: 0.5 });

  // Phones and tablets: each print turns into the photo as it scrolls into view
  $$(".card").forEach(c => { if (!wide.matches) c.classList.remove("reveal"); });
  inView(".card", card => { if (!wide.matches) card.classList.add("reveal"); }, { amount: 0.55 });

  // Press feedback everywhere you can tap
  press(".btn, .seg button, .day, .choice, .tabbar a, .vbtn", el => { animate(el, { scale: 0.97 }, { duration: 0.12 }); return () => animate(el, { scale: 1 }, SPRING); });

  // Laptop lookbook: fanned prints you can pick up. Lifting a print reveals the photo under the ink.
  const cards = $$(".card", deck);
  cards.forEach(card => {
    hover(card, () => {
      if (!wide.matches) return;
      card.classList.add("reveal"); card.style.zIndex = 30;
      animate(card, { rotate: 0, y: -18, scale: 1.04 }, SPRING);
      return () => { if (card.dataset.dragging || !wide.matches) return; card.classList.remove("reveal"); card.style.zIndex = String(10 - Math.round(Math.abs(card.dataset.i - 2))); animate(card, { rotate: +card.dataset.rot, y: 0, scale: 1 }, SPRING); };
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
  }
}
