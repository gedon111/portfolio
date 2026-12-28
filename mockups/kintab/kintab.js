// Kintab Auto Studio: concept mockup. No data leaves the page.
const PKGS = [
  { id: "wash", name: "Signature Wash", time: "1 to 1.5 hrs", price: { sedan: 650, suv: 850, van: 1050 } },
  { id: "interior", name: "Interior Reset", time: "3 to 4 hrs", price: { sedan: 2800, suv: 3500, van: 4200 } },
  { id: "correction", name: "Paint Correction", time: "1 to 2 days", price: { sedan: 12000, suv: 15000, van: 18000 } },
  { id: "ceramic", name: "Ceramic Coating", time: "2 days", price: { sedan: 25000, suv: 30000, van: 35000 } },
  { id: "ppf", name: "Paint Protection Film", time: "3 to 4 days", price: { sedan: 45000, suv: 55000, van: 62000 } },
];
const SIZES = {
  sedan: ["Sedan / Hatchback", "Vios, City, Civic"],
  suv: ["SUV / Pickup", "Fortuner, Montero, Ranger"],
  van: ["Van / MPV", "Innova, Urvan, Staria"],
};
const peso = n => "₱" + n.toLocaleString("en-PH");

// ---- motion helpers. Nothing is hidden or moved unless this script runs and motion is welcome. ----
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (!calm) document.documentElement.classList.add("moves");
const all = (s, r = document) => [...r.querySelectorAll(s)];

// price reels: each digit is a strip of 0-9 that rolls to its new value. Screen readers get one plain number.
function roll(el, n) {
  if (calm) { el.textContent = peso(n); return; }
  const text = peso(n);
  if (!el.querySelector(".reel")) el.innerHTML = '<span class="sr"></span><span class="reel" aria-hidden="true"></span>';
  const [say, reel] = el.children;
  if (say.textContent === text) return;
  say.textContent = text;
  // line columns up from the right so the ones stay ones
  const old = [...reel.children].reverse(), chars = [...text].reverse();
  old.slice(chars.length).forEach(c => c.remove());
  chars.forEach((ch, i) => {
    let c = old[i];
    const digit = /\d/.test(ch);
    if (!c || c.classList.contains("d") !== digit) {
      const fresh = document.createElement("span");
      if (digit) { fresh.className = "d"; fresh.innerHTML = "<span>" + [..."0123456789"].map(x => `<i>${x}</i>`).join("") + "</span>"; }
      c ? c.replaceWith(fresh) : reel.prepend(fresh); c = fresh;
    }
    if (!digit) { c.textContent = ch; return; }
    c.offsetWidth; // start from the current digit
    c.style.setProperty("--n", ch); c.style.setProperty("--i", i);
  });
}

// a studio strip light passing over a photo
function light(box) {
  if (calm || !box) return;
  let g = box.querySelector(".glint");
  if (!g) { g = document.createElement("span"); g.className = "glint"; g.setAttribute("aria-hidden", "true"); box.append(g); }
  if (g.getAnimations().length) return;
  g.animate([{ transform: "translateX(-130%) skewX(-18deg)" }, { transform: "translateX(330%) skewX(-18deg)" }], { duration: 1700, easing: "cubic-bezier(.45,.05,.35,1)" });
}
const once = (el, fn, threshold = .35) => el && new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { o.disconnect(); fn(el); } }), { threshold }).observe(el);

// services page: the size buttons update every price and booking link
const sizes = document.querySelector(".sizes");
if (sizes) sizes.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  const size = b.dataset.size;
  sizes.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
  PKGS.forEach(p => {
    roll(document.querySelector(`[data-price="${p.id}"]`), p.price[size]);
    document.querySelector(`[data-book="${p.id}"]`).href = `booking.html?pkg=${p.id}&size=${size}`;
  });
  document.getElementById("size-say").textContent = `Showing prices for ${SIZES[size][0]}`;
});

// booking
const wiz = document.getElementById("wizard");
if (wiz) {
  const $ = id => document.getElementById(id);
  const q = new URLSearchParams(location.search);
  const state = {
    size: q.get("size") in SIZES ? q.get("size") : null,
    pkg: PKGS.some(p => p.id === q.get("pkg")) ? q.get("pkg") : null,
    date: "", time: "", name: "", phone: "",
  };
  const panes = [...wiz.querySelectorAll("[data-pane]")];
  const steps = [...document.querySelectorAll(".steps li")];
  const err = $("err");
  let at = 0;

  const opt = (name, value, title, note, price) => `
    <label class="opt"><input type="radio" name="${name}" value="${value}"${state[name] === value ? " checked" : ""}>
      <span><b>${title}</b><small>${note}</small></span>${price ? `<em>${price}</em>` : ""}</label>`;
  $("size-opts").innerHTML = Object.entries(SIZES).map(([k, [t, n]]) => opt("size", k, t, n)).join("");
  const drawPkgs = () => $("pkg-opts").innerHTML = PKGS.map(p => opt("pkg", p.id, p.name, p.time, peso(p.price[state.size || "sedan"]))).join("");
  drawPkgs();

  // earliest date is tomorrow, in the visitor's own time zone
  const t = new Date(); t.setDate(t.getDate() + 1);
  const pad = n => String(n).padStart(2, "0");
  const min = `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
  $("date").min = min;
  const day = () => new Date(state.date + "T00:00");
  const when = () => state.date ? day().toLocaleDateString("en-PH", { weekday: "short", month: "short", day: "numeric" }) + (state.time ? ", " + state.time : "") : "";

  function summary() {
    const p = PKGS.find(x => x.id === state.pkg);
    $("sum-size").textContent = state.size ? SIZES[state.size][0] : "Your total";
    $("sum-pkg").textContent = p ? p.name : "";
    $("sum-when").textContent = when();
    roll($("sum-total"), p && state.size ? p.price[state.size] : 0);
  }
  const update = e => {
    const { name, value } = e.target;
    if (!(name in state)) return;
    state[name] = value;
    if (name === "size") drawPkgs();
    if (e.type === "change" && (name === "size" || name === "pkg")) light(document.querySelector(".book-photo"));
    summary(); err.textContent = "";
  };
  wiz.addEventListener("change", update);
  wiz.addEventListener("input", update);

  const problem = [
    () => state.size ? "" : "Pick your car size first.",
    () => state.pkg ? "" : "Choose a service.",
    () => !state.date || !state.time ? "Pick a date and a drop-off time."
      : state.date < min ? "Pick a date from tomorrow onward."
      : day().getDay() === 1 ? "We’re closed on Mondays. Pick another day." : "",
    () => !state.name.trim() ? "Add your name."
      : /^(09|\+639)\d{9}$/.test(state.phone.replace(/[\s-]/g, "")) ? "" : "Add a PH mobile number, e.g. 0917 123 4567.",
  ];
  function show(i, focus) {
    at = i;
    panes.forEach((p, n) => p.hidden = n !== i);
    steps.forEach((s, n) => { s.classList.toggle("done", n < i); n === i ? s.setAttribute("aria-current", "step") : s.removeAttribute("aria-current"); });
    $("back").hidden = i === 0;
    $("next").textContent = i === panes.length - 1 ? "Confirm booking" : "Continue";
    err.textContent = "";
    if (focus) panes[i].querySelector("legend").focus();
  }
  $("back").addEventListener("click", () => show(at - 1, true));
  wiz.addEventListener("submit", e => {
    e.preventDefault();
    const msg = problem[at]();
    if (msg) { err.textContent = msg; return; }
    if (at < panes.length - 1) return show(at + 1, true);
    const p = PKGS.find(x => x.id === state.pkg), done = $("done");
    done.querySelector(".who").textContent = state.name.trim().split(" ")[0];
    done.querySelector(".recap").textContent = `${p.name}, ${SIZES[state.size][0]}, ${when()}: ${peso(p.price[state.size])}.`;
    done.querySelector(".ref").textContent = "KTB-" + Math.random().toString(36).slice(2, 7).toUpperCase();
    wiz.hidden = true; document.querySelector(".steps").hidden = true;
    done.hidden = false; done.focus();
  });
  summary(); show(0);
}

// ---- scenes that answer to scrolling ----
if (!calm) {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const scenes = [];
  const scene = (el, fn) => el && scenes.push({ el, fn, now: null });

  // wash, correct, coat: the camera drifts and its focus moves down the photo while the price winds up
  const cam = [[1.22, 1.02, 0, 0], [1.05, 1.24, 2, -2], [1.32, 1.04, 0, 0]];
  all(".step").forEach((s, i) => {
    const box = s.querySelector(".step-photo"), img = box.querySelector("img"), [z0, z1, x0, x1] = cam[i];
    const src = img.src.replace(/w=\d+/, "w=160").replace(/&h=\d+/, "&h=" + Math.round(160 * img.height / img.width));
    const lens = document.createElement("div"); lens.className = "lens"; img.replaceWith(lens); lens.append(img);
    const [far, near] = ["far", "near"].map(c => { const b = new Image(); b.src = src; b.alt = ""; b.className = "haze " + c; lens.append(b); return b; });
    scene(box, p => {
      lens.style.transform = `translate3d(${x0 + (x1 - x0) * p}%,0,0) scale(${z0 + (z1 - z0) * p})`;
      near.style.opacity = clamp(1 - (p - .28) / .22);  // lower half starts soft, then sharpens
      far.style.opacity = clamp((p - .5) / .22);        // and the upper half falls out of focus
    });
    const price = s.querySelector(".big"), from = price.querySelector("span"), n = +price.textContent.replace(/\D/g, "");
    const num = document.createElement("strong"); price.replaceChildren(from, num); num.textContent = peso(n);
    once(price, () => { num.textContent = ""; num.innerHTML = '<span class="sr"></span><span class="reel" aria-hidden="true"></span>';
      [...peso(n)].forEach(ch => num.lastChild.insertAdjacentHTML("beforeend", /\d/.test(ch) ? `<span class="d"><span>${[..."0123456789"].map(x => `<i>${x}</i>`).join("")}</span></span>` : `<span>${ch}</span>`));
      num.classList.add("slow"); num.offsetWidth; roll(num, n); }, .6);
  });

  // the sentence between hero and process lights up word by word
  const line = document.querySelector(".lead-in");
  if (line) {
    const words = line.textContent.split(" ");
    line.innerHTML = words.map(w => `<span>${w}</span>`).join(" ");
    const sp = [...line.children];
    scene(line, p => sp.forEach((w, i) => w.style.opacity = .5 + .5 * clamp((p - .2) / .32 * (sp.length + 5) - i, 0, 5) / 5));
  }

  // price table: wiped into view like a cloth across glass
  const table = document.querySelector(".home .prices");
  if (table) { table.classList.add("wipe"); once(table.parentElement, () => table.classList.add("done"), .3); setTimeout(() => { if (table.getBoundingClientRect().top < 0) table.classList.add("done"); }, 0); }

  // red beads: the strip light is tied to your scroll
  const closer = document.querySelector(".closer");
  if (closer) {
    const box = document.createElement("div"); box.className = "closer-photo"; const im = closer.querySelector("img"); im.replaceWith(box); box.append(im);
    const g = document.createElement("span"); g.className = "glint wide"; g.setAttribute("aria-hidden", "true"); box.append(g);
    scene(box, p => { im.style.transform = `scale(${1.16 - .14 * p})`; g.style.transform = `translateX(${-120 + 400 * p}%) skewX(-18deg)`; });
  }

  // about: the foam brightens as the sponge crosses it
  const foam = document.querySelector(".how figure");
  if (foam) {
    const d = document.createElement("span"); d.className = "grime"; d.setAttribute("aria-hidden", "true"); foam.append(d);
    scene(foam, p => d.style.transform = `translateX(${clamp((p - .22) / .45) * 112}%)`);
  }
  // about: the garage lights come on, one row at a time
  const garage = document.querySelector(".visit > img");
  if (garage) {
    const box = document.createElement("div"); box.className = "garage"; garage.replaceWith(box); box.append(garage);
    for (let i = 0; i < 4; i++) { const s = document.createElement("span"); s.style.setProperty("--i", i); box.append(s); }
    once(box, () => box.classList.add("lit"), .45);
  }

  let busy = false, was = 0;
  const tick = now => {
    const vh = innerHeight, ease = 1 - Math.exp(-Math.min(50, now - was) / 110); let more = false; was = now;
    for (const s of scenes) {
      const b = s.el.getBoundingClientRect();
      if (b.bottom < -200 || b.top > vh + 200) { s.now = null; continue; }
      const to = clamp((vh - b.top) / (vh + b.height));
      s.now = s.now === null ? to : s.now + (to - s.now) * ease;   // a little camera weight
      if (Math.abs(to - s.now) > .0004) more = true; else s.now = to;
      s.fn(s.now);
    }
    more ? requestAnimationFrame(tick) : busy = false;
  };
  const wake = () => { if (!busy) { busy = true; was = performance.now(); requestAnimationFrame(tick); } };
  addEventListener("scroll", wake, { passive: true }); addEventListener("resize", wake); wake();

  // photos answer to a mouse, a tap or keyboard focus, and catch the light once on arrival
  all(".pkg").forEach(p => {
    const box = p.querySelector(".pkg-photo"), go = () => light(box);
    p.addEventListener("pointerenter", go); box.addEventListener("click", go); p.addEventListener("focusin", go);
    once(box, go, .5);
  });
  all(".abt-photo,.book-photo").forEach(b => { b.classList.add("settle"); setTimeout(() => light(b), 250); b.addEventListener("pointerenter", () => light(b)); b.addEventListener("click", () => light(b)); });
  const first = document.querySelector(".pkg-photo"); if (first) first.classList.add("settle");
}
