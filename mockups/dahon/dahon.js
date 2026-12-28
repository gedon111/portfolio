// Dahon Coffee House, sample site. Nothing is sent anywhere.

// The cafe's clock, wherever the visitor is
const manila = () => new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Manila" }));
const isoDay = d => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, "0")).join("-");

// mobile menu
const burger = document.querySelector(".burger"), nav = document.getElementById("nav");
const setNav = on => { nav.classList.toggle("open", on); burger.setAttribute("aria-expanded", on); };
burger.addEventListener("click", () => setNav(!nav.classList.contains("open")));
nav.addEventListener("click", e => { if (e.target.closest("a")) setNav(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && nav.classList.contains("open")) { setNav(false); burger.focus(); } });

// Motion helpers. Everything below starts from finished content; nothing is hidden unless this script is running.
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const EASE = "cubic-bezier(.22,1,.36,1)";
const play = (el, frames, ms, more) => calm.matches || !el.animate ? null : el.animate(frames, { duration: ms, easing: EASE, fill: "backwards", ...more });
const swap = (el, text) => {   // old line slips up, new one rises into its place
  if (el.textContent === text) return;
  const out = play(el, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-8px)" }], 180, { easing: "ease-in", fill: "forwards" });
  const set = () => { el.textContent = text; if (out) out.cancel(); play(el, [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], 320); };
  out ? out.onfinish = set : set();
};
// run once when an element first comes into view; `prep` hides it until then
const arrive = (els, prep, go, amount = .25) => {
  if (calm.matches || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting && e.boundingClientRect.bottom > 0) return;   // also release anything jumped past
    io.unobserve(e.target); if (prep) e.target.style.removeProperty("opacity"); go(e.target);
  }), { threshold: amount });
  els.forEach(el => { if (prep) el.style.opacity = 0; io.observe(el); });
};

// "open now" line: 7 AM to 9 PM Tuesday to Friday, to 10 PM on weekends, closed Mondays
const openNow = document.getElementById("open-now");
if (openNow) {
  const line = () => {
    const d = manila(), day = d.getDay(), h = d.getHours() + d.getMinutes() / 60;
    const close = day === 0 || day === 6 ? 22 : 21;
    return day === 1 ? "Closed today, open Tuesday at 7 AM" :
      h < 7 ? "Closed now, opens at 7 AM" :
      h < close ? `Open now until ${close - 12} PM` :
      day === 0 ? "Closed now, open Tuesday at 7 AM" : "Closed now, opens tomorrow at 7 AM";
  };
  openNow.textContent = line();
  play(openNow, [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], 500, { delay: 300 });
  setInterval(() => swap(openNow, line()), 15000);
}

// contact-sheet photos are laid down like prints, each from its own side
const FROM = { "f-a": [-150, 30, -5], "f-b": [20, 170, 6], "f-c": [160, -20, 7], "f-e": [-120, 90, -9], "f-d": [170, 60, 4], "farm-a": [-140, 70, -4], "farm-b": [110, 130, 9] };
arrive([...document.querySelectorAll(".sheet figure, .farm figure")], true, f => {
  const k = Math.min(1, innerWidth / 900), [x, y, r] = FROM[f.className] || [0, 120, 4];
  f.style.zIndex = 2;
  const a = play(f, [
    { transform: `translate(${x * k}px,${y * k}px) rotate(${r}deg) scale(1.07)`, opacity: 0, boxShadow: "0 40px 60px rgba(15,40,32,.45)" },
    { opacity: 1, offset: .25 },
    { transform: "none", opacity: 1, boxShadow: "0 0 0 rgba(15,40,32,0)" }], 1100, { delay: f.className === "f-c" ? 160 : 0 });
  if (a) a.onfinish = () => f.style.removeProperty("z-index");
}, .15);

// this week's board is written up line by line, like the menu on the table
arrive([...document.querySelectorAll(".week .lines")], false, ul => [...ul.children].forEach((li, i) =>
  play(li, [{ clipPath: "inset(-10% 100% -10% 0)" }, { clipPath: "inset(-10% 0 -10% 0)" }], 620, { delay: i * 170, easing: "cubic-bezier(.45,.05,.35,1)" })), .4);

// pour-over: the photo sinks slowly, the way the water does
arrive([...document.querySelectorAll('img[src*="1759259639356"], .f-c img')], false, i =>
  play(i, [{ transform: "scale(1.16) translateY(-6.5%)" }, { transform: "scale(1.16) translateY(6.5%)", offset: .8 }, { transform: "none" }], 9000, { easing: "cubic-bezier(.4,0,.4,1)" }), .3);

// menu photos are uncovered from alternating edges
arrive([...document.querySelectorAll(".group .ph")], true, p => {
  const all = [...document.querySelectorAll(".group .ph")], side = ["0 0 0 100%", "100% 0 0 0", "0 0 0 100%", "0 100% 0 0", "0 0 100% 0"][all.indexOf(p) % 5];
  play(p, [{ clipPath: `inset(${side})` }, { clipPath: "inset(0 0 0 0)" }], 900);
}, .12);

// headlines on the landscape pages come out of the fog; the paper bag is set down
arrive([...document.querySelectorAll(".opening h1, .downhill h1, .arrive h1")], false, h =>
  play(h, [{ filter: "blur(12px)", opacity: .15 }, { filter: "blur(0)", opacity: 1 }], 1000), 0);
arrive([...document.querySelectorAll(".order figure img")], false, i =>
  play(i, [{ transform: "translateY(-9%) scale(1.14)" }, { transform: "translateY(.6%) scale(1.012)", offset: .7 }, { transform: "none" }], 1000, { easing: "cubic-bezier(.35,0,.3,1)" }), .35);

// numbers that roll like a till. The final text is always in the page for screen readers.
const roll = (el, n, from = 0) => {
  const end = n.toLocaleString("en-PH"), start = String(from.toLocaleString("en-PH")).padStart(end.length, "0");
  if (calm.matches || n === from || !el.animate) { el.textContent = "₱" + end; return; }
  el.innerHTML = `<span class="sr">₱${end}</span><span aria-hidden="true">₱${[...end].map(c => /\d/.test(c) ? `<span class="digit"><i>${c}</i></span>` : c).join("")}</span>`;
  const at = [...end].map((c, i) => /\d/.test(c) ? i : -1).filter(i => i >= 0);
  const digits = [...el.querySelectorAll(".digit")];
  Promise.all(digits.map((d, i) => {
    const to = +end[at[i]], was = +start[at[i]] || 0, strip = document.createElement("span");
    strip.className = "strip"; strip.innerHTML = "0123456789".replace(/./g, "<b>$&</b>"); d.append(strip);
    return strip.animate([{ transform: `translateY(${-was * 10}%)` }, { transform: `translateY(${-to * 10}%)` }], { duration: 650 + i * 130, easing: EASE, fill: "both" }).finished;
  })).then(() => { if (digits[0].isConnected) el.textContent = "₱" + end; }, () => {});
};
arrive([...document.querySelectorAll(".fees li b")], false, b => roll(b, +b.textContent.replace(/\D/g, "")), 1);

// menu filter: what leaves fades, what stays closes the gap
const tabs = document.querySelector(".tabs");
if (tabs) {
  let turn = 0;
  tabs.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b || b.getAttribute("aria-pressed") === "true") return;
    const mine = ++turn, groups = [...document.querySelectorAll(".group")], tail = [document.querySelector(".extras"), document.querySelector(".foot")];
    tabs.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
    const keep = g => b.dataset.f === "all" || g.dataset.cat === b.dataset.f;
    const fades = groups.filter(g => !g.hidden && !keep(g)).map(g => play(g, [{ opacity: 1 }, { opacity: 0 }], 160, { easing: "ease-in", fill: "forwards" })).filter(Boolean);
    await Promise.all(fades.map(a => a.finished.catch(() => {})));
    if (mine !== turn) return fades.forEach(a => a.cancel());
    const before = new Map([...groups.filter(g => !g.hidden), ...tail].map(x => [x, x.getBoundingClientRect().top]));
    groups.forEach(g => { g.hidden = !keep(g); });
    fades.forEach(a => a.cancel());
    [...groups.filter(g => !g.hidden), ...tail].forEach(x => {
      if (!before.has(x)) return play(x, [{ opacity: 0, transform: "translateY(28px)" }, { opacity: 1, transform: "none" }], 420);
      const dy = Math.max(-700, Math.min(700, before.get(x) - x.getBoundingClientRect().top));
      if (Math.abs(dy) > 1) play(x, [{ transform: `translateY(${dy}px)` }, { transform: "none" }], 520);
    });
  });
}

// table request (demo only)
const form = document.getElementById("reserve");
if (form) {
  const date = form.querySelector("#r-date"), err = document.getElementById("r-err"), ok = document.getElementById("thanks");
  date.min = isoDay(manila());
  const fail = (id, msg) => { err.textContent = msg; form.querySelector(id).focus(); };
  form.addEventListener("submit", e => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(form));
    if (!v.name.trim()) return fail("#r-name", "Please add your name.");
    if (!v.date) return fail("#r-date", "Pick a date.");
    if (v.date < date.min) return fail("#r-date", "That date has passed, pick another day.");
    const day = new Date(v.date + "T00:00");
    if (day.getDay() === 1) return fail("#r-date", "We're closed on Mondays, pick another day.");
    if (!v.time) return fail("#r-time", "Pick a time.");
    const hour = parseInt(v.time) % 12 + (v.time.includes("PM") ? 12 : 0);
    if (v.date === date.min && hour <= manila().getHours()) return fail("#r-time", "That time has passed today, pick a later one.");
    err.textContent = "";
    ok.querySelector(".who").textContent = v.name.trim().split(" ")[0];
    ok.querySelector(".when").textContent = day.toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric" }) + ", " + v.time;
    ok.querySelector(".pax").textContent = v.pax;
    ok.querySelector(".ref").textContent = "DHN-" + Math.random().toString(36).slice(2, 6).toUpperCase();
    form.hidden = true; ok.hidden = false; ok.focus();
  });
  document.getElementById("again").addEventListener("click", () => { form.reset(); ok.hidden = true; form.hidden = false; form.querySelector("#r-name").focus(); });
}

// delivery estimate (demo only)
const zc = document.getElementById("zone-check");
if (zc) {
  const area = zc.querySelector("#d-area"), total = zc.querySelector("#d-total"), out = zc.querySelector("#d-out");
  const peso = n => "₱" + n.toLocaleString("en-PH");
  let was = { fee: 0, sum: 0 };
  const update = () => {
    const o = area.selectedOptions[0], t = Math.max(0, +total.value || 0);
    if (!area.value) return out.textContent = "Pick an area to see the fee.";
    if (!o.dataset.fee) return out.innerHTML = "We don't deliver there yet. Try a delivery app, or <a href=\"visit.html\">visit us</a>.";
    if (t < 300) return out.innerHTML = `Add <b>${peso(300 - t)}</b> more to reach the ₱300 minimum.`;
    const d = manila(), h = d.getHours() + d.getMinutes() / 60, closed = d.getDay() === 1 || h < 9 || h >= 20;
    const fee = t >= 800 ? 0 : +o.dataset.fee, sum = t + fee;
    const note = closed ? "We're not delivering right now. Riders are out 9 AM to 8 PM, Tuesday to Sunday." : t < 800 ? `${peso(800 - t)} more for free delivery.` : "";
    out.innerHTML = `${area.value}: delivery is <b class="r-fee">${fee ? "" : "free"}</b> and takes about <b>${o.dataset.eta.replace("-", " to ")} min</b>. Total <b class="r-sum"></b>.` + (note ? `<br><small>${note}</small>` : "");
    if (fee) roll(out.querySelector(".r-fee"), fee, was.fee);
    roll(out.querySelector(".r-sum"), sum, was.sum);
    was = { fee, sum };
  };
  zc.addEventListener("input", update); zc.addEventListener("submit", e => e.preventDefault());
}
