// Lens hero: the photo is a finished job. Outside the lens the headlight is hazed over (yellow, milky, soft)
// to show how oxidised lenses look; inside the lens you see the real, clear photo, magnified with a slight
// colour fringe (theme 16 recipe: remap d -> bulge, sample R/G/B at slightly different radii).
(() => {
  const box = document.querySelector(".lens-box");
  if (!box) return;
  const img = box.querySelector("img");
  const canvas = box.querySelector("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // headlight outline in the 720x900 source photo
  const POLY = [[0,165],[120,190],[300,236],[420,266],[560,304],[720,334],[720,690],[560,684],[400,658],[250,628],[100,588],[0,558]];
  const SRC_W = 720, SRC_H = 900;

  let W = 0, H = 0, dpr = 1, R = 100;
  let clearData = null, hazyData = null;
  let pos = { x: 0, y: 0 }, target = { x: 0, y: 0 }, raf = 0;

  const make = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

  function coverRect() {
    const s = Math.max(W / SRC_W, H / SRC_H);
    const dw = SRC_W * s, dh = SRC_H * s;
    return { s, dx: (W - dw) / 2, dy: (H - dh) / 2, dw, dh };
  }

  function build() {
    const rect = box.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.round(rect.width * dpr); H = Math.round(rect.height * dpr);
    if (!W || !H) return;
    canvas.width = W; canvas.height = H;
    R = Math.round(Math.max(62 * dpr, Math.min(W, H) * 0.21));
    const { s, dx, dy, dw, dh } = coverRect();

    // clear photo
    const clear = make(W, H), cc = clear.getContext("2d");
    cc.drawImage(img, dx, dy, dw, dh);
    clearData = cc.getImageData(0, 0, W, H);

    // haze layer: blurred by down/up scaling (works in every browser, no ctx.filter), then a milky yellow veil
    const small = make(Math.max(8, W >> 4), Math.max(8, H >> 4));
    small.getContext("2d").drawImage(clear, 0, 0, small.width, small.height);
    const haze = make(W, H), hc = haze.getContext("2d");
    hc.imageSmoothingQuality = "high";
    hc.globalAlpha = 1; hc.drawImage(small, 0, 0, W, H);
    hc.globalAlpha = .42; hc.drawImage(clear, 0, 0);
    hc.globalAlpha = 1;
    hc.fillStyle = "rgba(228,210,170,.36)"; hc.fillRect(0, 0, W, H);
    hc.globalCompositeOperation = "multiply";
    hc.fillStyle = "rgba(232,190,110,.42)"; hc.fillRect(0, 0, W, H);
    hc.globalCompositeOperation = "source-over";

    // feathered mask in the headlight's shape
    const mask = make(W, H), mc = mask.getContext("2d");
    mc.beginPath();
    POLY.forEach(([x, y], i) => mc[i ? "lineTo" : "moveTo"](dx + x * s, dy + y * s));
    mc.closePath(); mc.fillStyle = "#000"; mc.fill();
    const ms = make(Math.max(8, W >> 3), Math.max(8, H >> 3));
    ms.getContext("2d").drawImage(mask, 0, 0, ms.width, ms.height);
    hc.globalCompositeOperation = "destination-in";
    hc.drawImage(ms, 0, 0, W, H);

    cc.drawImage(haze, 0, 0);
    hazyData = cc.getImageData(0, 0, W, H);

    if (!pos.x) { pos = home(.2); target = home(); }
    draw();
    box.classList.add("ready");
  }

  // resting spot: on the headlight, a bit right of centre
  function home(fx = .58) {
    const { s, dx, dy } = coverRect();
    return { x: dx + 720 * fx * s, y: dy + 470 * s };
  }

  function draw() {
    if (!hazyData) return;
    const cx = Math.round(pos.x), cy = Math.round(pos.y);
    const x0 = Math.max(0, cx - R), y0 = Math.max(0, cy - R);
    const x1 = Math.min(W, cx + R), y1 = Math.min(H, cy + R);
    ctx.putImageData(hazyData, 0, 0);
    if (x1 <= x0 || y1 <= y0) return;
    const out = ctx.getImageData(x0, y0, x1 - x0, y1 - y0), o = out.data, src = clearData.data;
    const sample = (x, y, ch) => {
      x = Math.min(W - 1, Math.max(0, x | 0)); y = Math.min(H - 1, Math.max(0, y | 0));
      return src[(y * W + x) * 4 + ch];
    };
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const nx = (x - cx) / R, ny = (y - cy) / R, d = Math.hypot(nx, ny);
        if (d > 1) continue;
        const k = .62 + .38 * d * d;            // bulge: centre magnified ~1.6x, edges meet the rim
        const i = ((y - y0) * (x1 - x0) + (x - x0)) * 4;
        const fr = d > .55 ? (d - .55) * .045 : 0; // fringe only towards the rim, under 3%
        const rim = d > .93 ? 1 - (d - .93) * 6 : 1;
        o[i]     = sample(cx + nx * R * k * (1 - fr), cy + ny * R * k * (1 - fr), 0) * rim;
        o[i + 1] = sample(cx + nx * R * k,            cy + ny * R * k,            1) * rim;
        o[i + 2] = sample(cx + nx * R * k * (1 + fr), cy + ny * R * k * (1 + fr), 2) * rim;
        o[i + 3] = 255;
      }
    }
    ctx.putImageData(out, x0, y0);
    // barrel: dark rim, thin white edge, accent ring, one specular arc
    ctx.save();
    ctx.lineWidth = 6 * dpr; ctx.strokeStyle = "rgba(10,8,6,.55)";
    ctx.beginPath(); ctx.arc(cx, cy, R + 2 * dpr, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2 * dpr; ctx.strokeStyle = "#ff6b1a";
    ctx.beginPath(); ctx.arc(cx, cy, R + 5.5 * dpr, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1 * dpr; ctx.strokeStyle = "rgba(255,255,255,.45)";
    ctx.beginPath(); ctx.arc(cx, cy, R - 1 * dpr, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 3 * dpr; ctx.strokeStyle = "rgba(255,255,255,.28)"; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(cx, cy, R * .78, Math.PI * 1.1, Math.PI * 1.38); ctx.stroke();
    ctx.restore();
  }

  function tick() {
    pos.x += (target.x - pos.x) * .22; pos.y += (target.y - pos.y) * .22;
    draw();
    if (Math.abs(target.x - pos.x) > .5 || Math.abs(target.y - pos.y) > .5) raf = requestAnimationFrame(tick);
    else { pos = { ...target }; draw(); raf = 0; }
  }
  function moveTo(x, y, instant) {
    target = { x: Math.max(0, Math.min(W, x)), y: Math.max(0, Math.min(H, y)) };
    if (instant || reduce) { pos = { ...target }; draw(); return; }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  const local = e => { const r = box.getBoundingClientRect(); return [(e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr]; };

  box.addEventListener("pointermove", e => { if (e.pointerType === "mouse" || e.buttons) moveTo(...local(e)); });
  box.addEventListener("pointerdown", e => moveTo(...local(e)));
  box.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") { const h = home(); moveTo(h.x, h.y); } });
  box.addEventListener("keydown", e => {
    const step = 24 * dpr, k = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (k) { e.preventDefault(); moveTo(target.x + k[0], target.y + k[1]); }
  });

  // rebuild whenever the box changes size (also covers pages opened in a hidden tab or pane)
  let rt, lastW = 0, started = false;
  const rebuild = () => {
    const w = Math.round(box.getBoundingClientRect().width);
    if (!w || w === lastW) return;
    lastW = w; pos = { x: 0, y: 0 }; build();
    if (reduce || started) { pos = home(); target = home(); draw(); }
    else { started = true; setTimeout(() => { if (!raf) raf = requestAnimationFrame(tick); }, 350); }
  };
  const start = () => { rebuild(); new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(rebuild, 120); }).observe(box); };
  if (img.complete && img.naturalWidth) start(); else img.addEventListener("load", start, { once: true });
})();
