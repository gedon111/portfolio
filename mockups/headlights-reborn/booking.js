// Booking demo: five steps, a live summary, then the owner's view (Telegram alert + Google Sheet row).
// Nothing leaves the browser.
(() => {
  const form = document.getElementById("form");
  const steps = [...form.querySelectorAll(".step")];
  const bars = [...form.querySelectorAll(".progress i")];
  const next = document.getElementById("next");
  const back = document.getElementById("back");
  const $ = id => document.getElementById(id);
  const state = { vehicle: "", date: null, time: "", city: "", addr: "", photo: false, name: "", phone: "", fb: "" };
  let at = 0;

  const TIMES = ["9:00 AM", "11:00 AM", "1:00 PM", "3:00 PM"];
  const fmtDay = d => d.toLocaleDateString("en-PH", { weekday: "short" });
  const fmtLong = d => d.toLocaleDateString("en-PH", { weekday: "short", month: "short", day: "numeric" });

  // next 10 days, starting tomorrow
  const days = Array.from({ length: 10 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i + 1); return d; });
  $("dates").innerHTML = days.map((d, i) =>
    `<label class="opt"><input type="radio" name="date" value="${i}"><span><small>${fmtDay(d)}</small><b>${d.getDate()}</b><small>${d.toLocaleDateString("en-PH", { month: "short" })}</small></span></label>`).join("");

  function renderTimes(i) {
    // made-up availability so some slots look taken
    $("times").innerHTML = TIMES.map((t, j) => {
      const taken = (i * 3 + j * 5) % 7 === 0 || (i + j) % 5 === 0;
      return `<label class="opt"><input type="radio" name="time" value="${t}"${taken ? " disabled" : ""}><span>${t}</span></label>`;
    }).join("");
    const open = TIMES.length - $("times").querySelectorAll("input:disabled").length;
    $("time-hint").textContent = `${open} of ${TIMES.length} times open on ${fmtLong(days[i])}.`;
  }

  const phoneOk = v => /^(09|\+639)\d{9}$/.test(v.replace(/[\s-]/g, ""));
  const valid = () => [
    !!state.vehicle,
    state.date !== null && !!state.time,
    !!state.city && state.addr.trim().length > 2,
    true,
    state.name.trim().length > 1 && phoneOk(state.phone),
  ][at];

  function summary() {
    $("s-vehicle").textContent = state.vehicle || "—";
    $("s-date").textContent = state.date !== null ? fmtLong(days[state.date]) : "—";
    $("s-time").textContent = state.time || "—";
    $("s-city").textContent = state.city ? (state.city === "Other" ? "Other, Metro Manila" : state.city) : "—";
    $("s-photo").textContent = state.photo ? "Added" : at > 3 ? "Skipped" : "—";
  }

  function show(i) {
    at = i;
    steps.forEach((s, j) => s.classList.toggle("show", j === i));
    bars.forEach((b, j) => { b.classList.toggle("on", j < i); b.classList.toggle("now", j === i); });
    back.hidden = i === 0;
    next.textContent = i === 3 ? (state.photo ? "Continue" : "Skip for now") : i === 4 ? "Confirm booking" : "Continue";
    next.disabled = !valid();
    summary();
    const first = steps[i].querySelector("input:not(:disabled), select");
    if (i === 0 && !show.ran) { show.ran = true; return; }
    if (first) first.focus({ preventScroll: true });
    steps[i].scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  form.addEventListener("change", e => {
    const t = e.target;
    if (t.name === "vehicle") state.vehicle = t.value;
    if (t.name === "date") { state.date = +t.value; state.time = ""; renderTimes(state.date); }
    if (t.name === "time") state.time = t.value;
    if (t.id === "city") { state.city = t.value; $("other-hint").hidden = t.value !== "Other"; }
    if (t.id === "photo" && t.files[0]) {
      state.photo = true;
      const url = URL.createObjectURL(t.files[0]);
      $("drop-body").innerHTML = `<img src="${url}" alt="Your headlight photo"><small>Tap to change the photo</small>`;
      next.textContent = "Continue";
    }
    next.disabled = !valid(); summary();
  });
  form.addEventListener("input", e => {
    const t = e.target;
    if (["addr", "name", "phone", "fb"].includes(t.id)) state[t.id] = t.value;
    if (t.id === "phone") $("phone-err").textContent = "";
    next.disabled = !valid();
  });
  $("phone").addEventListener("blur", () => {
    if (state.phone && !phoneOk(state.phone)) $("phone-err").textContent = "Use an 11-digit mobile number, like 0917 123 4567.";
  });

  back.addEventListener("click", () => show(Math.max(0, at - 1)));
  form.addEventListener("submit", e => {
    e.preventDefault();
    if (!valid()) return;
    if (at < 4) return show(at + 1);
    finish();
  });

  function finish() {
    const d = days[state.date], when = `${fmtLong(d)}, ${state.time}`;
    const place = state.city === "Other" ? "Other (check distance)" : state.city;
    const phone = state.phone.replace(/[\s-]/g, "").replace(/^\+63/, "0");
    const nice = phone.replace(/^(\d{4})(\d{3})(\d{4})$/, "$1 $2 $3");
    $("d-name").textContent = state.name.trim().split(" ")[0];
    $("d-when").textContent = `${when} · ${place}`;
    $("d-phone").textContent = nice;
    const now = new Date();
    $("tg-msg").innerHTML = "";
    $("tg-msg").append(
      `New booking\n${state.name.trim()} · ${nice}${state.fb ? `\nFB: ${state.fb}` : ""}\n${state.vehicle} · ₱999\n${when}\n${place}: ${state.addr.trim()}\nPhoto: ${state.photo ? "attached" : "none yet"}`);
    const small = document.createElement("small");
    small.textContent = now.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" });
    $("tg-msg").append(small);
    const row = document.createElement("tr");
    row.className = "new";
    [ "4", now.toLocaleDateString("en-PH", { month: "short", day: "numeric" }), state.name.trim(), state.vehicle, place,
      `${d.toLocaleDateString("en-PH", { month: "short", day: "numeric" })}, ${state.time}`, nice ].forEach(v => {
      const td = document.createElement("td"); td.textContent = v; row.append(td);
    });
    const st = document.createElement("td"); st.innerHTML = '<span class="st">New</span>'; row.append(st);
    $("sheet-body").append(row);
    form.hidden = true;
    $("done").classList.add("show");
    $("done").focus();
    $("done").scrollIntoView({ block: "start" });
  }

  show(0);
})();
