// Tallowgum Electrical sample: menu, gallery and the demo quote form. Nothing here is sent anywhere.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

const menu = $(".menu"), nav = $(".top nav");
menu.addEventListener("click", () => menu.setAttribute("aria-expanded", nav.classList.toggle("open")));

// Hero photo leans toward the cursor. Mouse only, and off when the visitor asks for less motion.
const hero = $(".hero"), shot = $(".hero .ph");
if (hero && matchMedia("(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)").matches) {
  const lean = (x, y) => {
    shot.style.setProperty("--ry", x * 9 + "deg"); shot.style.setProperty("--rx", y * -7 + "deg");
    shot.style.setProperty("--mx", x * -2.4 + "%"); shot.style.setProperty("--my", y * -2.4 + "%");
  };
  hero.addEventListener("pointermove", e => {
    const r = hero.getBoundingClientRect();
    lean((e.clientX - r.left) / r.width - .5, (e.clientY - r.top) / r.height - .5);
  });
  hero.addEventListener("pointerleave", () => lean(0, 0));
}

// Gallery: filters, and a larger view of each photo
$$(".filters button").forEach(b => b.addEventListener("click", () => {
  $$(".filters button").forEach(o => o.setAttribute("aria-pressed", o === b));
  $$(".shots li").forEach(f => f.hidden = b.dataset.k !== "all" && f.dataset.k !== b.dataset.k);
}));
const big = $("dialog");
if (big) {
  $$(".shots button").forEach(b => b.addEventListener("click", () => {
    const im = $("img", big);
    im.src = b.dataset.full; im.alt = $("img", b).alt;
    $("p", big).textContent = b.parentElement.querySelector("p").textContent;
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
