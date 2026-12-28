// Tallowgum Electrical sample: menu, motion, gallery and the demo quote form. Nothing here is sent anywhere.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

const menu = $(".menu"), nav = $(".top nav");
menu.addEventListener("click", () => menu.setAttribute("aria-expanded", nav.classList.toggle("open")));

const calm = matchMedia("(prefers-reduced-motion:reduce)");

// Slow photo movement: stops off screen, waits for a slow photo, and has a pause button
$$("[data-loop]").forEach(box => {
  const im = $("img", box);
  new IntersectionObserver(([e]) => box.classList.toggle("away", !e.isIntersecting)).observe(box);
  if (box.matches(".shot") && !im.complete) {
    const d = $(".dark", box); d.style.animationPlayState = "paused";
    const go = () => d.style.animationPlayState = "";
    im.addEventListener("load", go); im.addEventListener("error", go);
  }
  const b = document.createElement("button");
  b.type = "button"; b.className = "pause"; b.setAttribute("aria-label", "Pause moving photos");
  b.addEventListener("click", () => {
    const off = document.body.classList.toggle("paused");
    $$(".pause").forEach(o => o.setAttribute("aria-label", off ? "Play moving photos" : "Pause moving photos"));
  });
  box.append(b);
});

// Job photos start dim and power on when the row reaches the reader. Service photos also get a wall switch.
const set = (ph, on, flick) => { ph.classList.toggle("off", !on); ph.classList.toggle("lit", on && flick); };
const reach = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  reach.unobserve(e.target);
  if (e.target.dataset.used) return;
  set(e.target, true, true);
  const s = $(".switch", e.target); if (s) s.setAttribute("aria-pressed", true);
}), { rootMargin: "-22% 0px -30%" });
$$(".svc .ph, .jobs .ph").forEach((ph, i) => {
  const svc = ph.closest(".svc");
  const wait = !calm.matches && !(svc && i === 0);
  if (wait) { set(ph, false); reach.observe(ph); }
  if (!svc) return;
  const s = document.createElement("button");
  s.type = "button"; s.className = "switch"; s.append(document.createElement("b"));
  s.setAttribute("aria-label", "Light switch for the " + $("h2", svc).textContent.toLowerCase() + " photo");
  s.setAttribute("aria-pressed", !wait);
  s.addEventListener("click", () => {
    const on = s.getAttribute("aria-pressed") !== "true";
    ph.dataset.used = 1; s.setAttribute("aria-pressed", on); set(ph, on, true);
  });
  ph.append(s);
});

// The four job steps are joined by a cable that grows as you scroll
const steps = $(".run ol");
if (steps && !calm.matches) {
  const li = $$("li", steps);
  steps.classList.add("live");
  let due = false;
  const draw = () => {
    due = false;
    const r = steps.getBoundingClientRect(), h = innerHeight;
    if (r.top > h * 1.2 || r.bottom < -h) return;
    // starts when the list is 78% down the screen and is finished before its end reaches the middle
    const p = Math.max(0, Math.min(1, (h * .78 - r.top) / Math.max(r.height * .9, h * .42))) * (li.length - 1);
    li.forEach((l, i) => {
      l.style.setProperty("--w", Math.max(0, Math.min(1, p - i)).toFixed(3));
      l.classList.toggle("on", r.top < h * .78 && p >= i - .02);
    });
  };
  const ask = () => { if (!due) { due = true; requestAnimationFrame(draw); } };
  addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask); draw();
}

// The yellow footer slides in once
const foot = $(".foot");
if (!calm.matches && foot.getBoundingClientRect().top > innerHeight) {
  foot.classList.add("wait");
  const o = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { foot.classList.replace("wait", "in"); o.disconnect(); }
  }, { rootMargin: "0px 0px -18%" });
  o.observe(foot);
}

$$(".wall li").forEach((l, i) => l.style.setProperty("--n", i % 9));

// Gallery: filters, and a larger view of each photo
$$(".filters button").forEach(b => b.addEventListener("click", () => {
  $$(".filters button").forEach(o => o.setAttribute("aria-pressed", o === b));
  const show = () => {
    $$(".wall li").forEach(f => f.hidden = b.dataset.k !== "all" && f.dataset.k !== b.dataset.k);
    $(".wall").classList.toggle("some", b.dataset.k !== "all");
  };
  if (!calm.matches && document.startViewTransition) {
    // every tile that stays glides to its new place; the header keeps its name so tiles pass under it
    $(".top").style.viewTransitionName = "top";
    $$(".wall li").forEach((f, i) => { f.style.viewTransitionName = "tile" + i; f.style.animation = "none"; });
    document.startViewTransition(show).finished.catch(() => {});
  } else show();
}));
const big = $("dialog");
if (big) {
  $$(".wall [data-full]").forEach(b => b.addEventListener("click", () => {
    const im = $("img", big);
    im.src = b.dataset.full; im.alt = $("img", b).alt;
    $("p", big).textContent = im.alt;
    big.showModal();
  }));
  $("button", big).addEventListener("click", () => big.close());
  big.addEventListener("click", e => e.target === big && big.close());
  big.addEventListener("close", () => $("img", big).removeAttribute("src"));
}

// Quote form
const form = $("#quote");
if (form) {
  const want = new URLSearchParams(location.search).get("job");
  const pre = want && $$('input[name="job"]', form).find(r => r.value === want);
  if (pre) pre.checked = true;

  const setErr = (name, msg) => {
    $("#e-" + name).textContent = msg;
    const el = form.elements[name];
    if (el && el.setAttribute) el.setAttribute("aria-invalid", !!msg);
    return !msg;
  };
  const checks = {
    job: () => setErr("job", form.elements.job.value ? "" : "Choose the job that is closest."),
    suburb: () => setErr("suburb", form.suburb.value.trim() ? "" : "Tell us which suburb the job is in."),
    name: () => setErr("name", form.elements.name.value.trim() ? "" : "Tell us who to ask for."),
    // Accept any spacing: 0491 570 006, (02) 5550 0142 or +61 491 570 006
    phone: () => setErr("phone", /^(?:\+?61|0)[2-478]\d{8}$/.test(form.phone.value.replace(/[\s()-]/g, "")) ? "" : "Enter an Australian phone number, like 0491 570 006.")
  };
  ["suburb", "name", "phone"].forEach(n => form.elements[n].addEventListener("blur", () => form.elements[n].value && checks[n]()));
  // once a field is marked wrong, clear the message as soon as it is fixed
  ["suburb", "name", "phone"].forEach(n => form.elements[n].addEventListener("input", () => form.elements[n].getAttribute("aria-invalid") === "true" && checks[n]()));
  $$('input[name="job"]', form).forEach(r => r.addEventListener("change", checks.job));

  const thumbs = $(".thumbs");
  let urls = [];
  form.photos.addEventListener("change", () => {
    urls.forEach(URL.revokeObjectURL); urls = [];
    thumbs.replaceChildren(...[...form.photos.files].slice(0, 3).map(f => {
      const im = new Image(); im.src = URL.createObjectURL(f); im.alt = f.name; urls.push(im.src); return im;
    }));
  });

  form.addEventListener("submit", e => {
    e.preventDefault();
    const bad = Object.keys(checks).filter(k => !checks[k]());
    if (bad.length) { (bad[0] === "job" ? $('input[name="job"]', form) : form.elements[bad[0]]).focus(); return; }
    const job = $('input[name="job"]:checked', form).parentElement.textContent.trim();
    const n = Math.min(3, form.photos.files.length);
    $(".done pre").textContent = [
      "New quote request", "",
      "Job:     " + job,
      "Suburb:  " + form.suburb.value.trim(),
      "Name:    " + form.elements.name.value.trim(),
      "Phone:   " + form.phone.value.trim(),
      "Timing:  " + form.when.value,
      "Photos:  " + (n || "none"),
      "Details: " + (form.details.value.trim() || "none given")
    ].join("\n");
    form.hidden = true;
    const d = $(".done"); d.hidden = false; $("h2", d).focus();
  });
  $("#again").addEventListener("click", () => { $(".done").hidden = true; form.hidden = false; form.elements.suburb.focus(); });
}
