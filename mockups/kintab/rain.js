// Live rain on the hero photo. Drops are simulated here, drawn as normal maps into a small canvas,
// and a WebGL2 shader refracts and lights the real photograph through them. If anything fails, the plain photo stays.
(() => {
  const hero = document.querySelector(".hero"), photo = hero && hero.querySelector("img");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  if (!photo || calm.matches) return;

  const canvas = document.createElement("canvas");
  canvas.className = "rain"; canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return;

  const VS = `#version 300 es
  in vec2 p; out vec2 uv; void main(){ uv=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }`;
  const FS = `#version 300 es
  precision highp float;
  in vec2 uv; out vec4 o;
  uniform sampler2D photo, water, wiped;
  uniform vec2 px;      // one css pixel in uv
  uniform vec2 cs, co;  // object-fit: cover, as scale and offset
  uniform vec4 words;   // box behind the headline, kept quieter
  uniform float beam;   // position of the travelling strip light
  float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
  vec2 cov(vec2 u){ return u*cs+co; }
  vec3 soft(vec2 u){ vec3 s=vec3(0.); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) s+=textureLod(photo,cov(u+vec2(x,y)*px*24.),4.5).rgb; return s/9.; }
  void main(){
    vec4 w=texture(water,uv);
    float drop=smoothstep(.40,.60,w.a);
    vec2 n=(w.rg*2.-1.);
    float edge=min(length(n),1.);
    // paint that has just been wiped or run over is clean until rain lands on it again; lamp glass is left alone
    vec3 blur=soft(uv);
    float paint=(1.-smoothstep(.07,.17,lum(blur)))*(1.-smoothstep(.015,.05,blur.r-blur.b));
    float clean=smoothstep(.12,.7,texture(wiped,uv).a)*paint;
    vec3 base=mix(texture(photo,cov(uv),-.5).rgb,blur*1.3+vec3(.006,.007,.010),clean);
    // contact shadow, light from above
    float sh=smoothstep(.15,.75,texture(water,uv-px*vec2(1.5,4.)).a);
    base*=1.-.42*sh*(1.-drop);
    // strip light sliding along the bodywork
    float s=uv.x+uv.y*.32-beam;
    float strip=exp(-s*s*70.)+.55*exp(-pow(s-.13,2.)*900.);
    base+=strip*(base*.7*(1.-.75*lum(base))+vec3(.050,.055,.066)*(1.-lum(base)));
    // the drop: a lens over the photo
    vec2 bend=n*edge*edge*(26.+40.*w.b)*px;
    vec3 lens=texture(photo,cov(uv-bend),.5).rgb;
    lens=mix(lens,textureLod(photo,cov(uv-bend*2.4),3.).rgb,.35);
    vec3 N=normalize(vec3(n,sqrt(max(1.-edge*edge,.02))));
    lens*=mix(.62,1.12,smoothstep(-.8,.9,n.y));                       // dark towards the light, bright away from it
    float glow=smoothstep(.35,.95,n.y)*(1.-smoothstep(.93,1.,edge));  // light gathered at the lower edge
    lens+=glow*(vec3(.15,.16,.185)+soft(uv+vec2(0.,.03))*.45);
    float win=smoothstep(.10,.03,abs(N.x+.24))*smoothstep(.15,.06,abs(N.y+.47)); // small softbox reflection
    float spec=pow(max(dot(N,normalize(vec3(-.30,-.62,.72))),0.),70.);
    lens+=(win*.75+spec*.40)*vec3(.93,.96,1.);
    lens+=strip*(pow(edge,3.)*.45+.07);
    lens+=pow(edge,4.)*(1.-smoothstep(.9,1.,edge))*vec3(.05,.055,.065); // faint rim so water shows on black
    lens*=1.-.45*smoothstep(.86,1.,edge)*(1.-smoothstep(0.,.8,n.y));
    vec2 q=smoothstep(words.xy-px*30.,words.xy,uv)*(1.-smoothstep(words.zw,words.zw+px*30.,uv));
    lens=mix(lens,min(lens,base*1.15+.03),q.x*q.y*.85);
    o=vec4(mix(base,lens,drop),1.);
  }`;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn("Rain off:", gl.getShaderInfoLog(s)); return; }
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(prog, "p"));
  gl.vertexAttribPointer(gl.getAttribLocation(prog, "p"), 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(prog, n), u = { px: U("px"), cs: U("cs"), co: U("co"), beam: U("beam"), words: U("words") };
  const tex = ["photo", "water", "wiped"].map((n, i) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.uniform1i(U(n), i);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return t;
  });

  // ---- drops ----
  const R = Math.random, SPR = 96;
  const sprites = Array.from({ length: 7 }, () => {
    const c = document.createElement("canvas"); c.width = c.height = SPR;
    const x = c.getContext("2d"), d = x.createImageData(SPR, SPR), f = [2, 3, 4].map(k => [k, R() * 6.28, .075 * R() / (k - 1)]);
    for (let j = 0; j < SPR; j++) for (let i = 0; i < SPR; i++) {
      const a = (i + .5) / SPR * 2 - 1, b = (j + .5) / SPR * 2 - 1, l = Math.hypot(a, b) || 1e-4, th = Math.atan2(b, a);
      const q = l / (.78 * (1 + f.reduce((s, [k, p, m]) => s + m * Math.cos(k * th + p), 0)));
      const e = Math.min(q, 1), o = (j * SPR + i) * 4;
      d.data[o] = 127.5 + 127.5 * a / l * e; d.data[o + 1] = 127.5 + 127.5 * b / l * e;
      d.data[o + 2] = 255 * Math.sqrt(1 - e * e); d.data[o + 3] = 255 * Math.max(0, Math.min(1, (1.25 - q) * 2));
    }
    x.putImageData(d, 0, 0); return c;
  });
  const wc = document.createElement("canvas"), wx = wc.getContext("2d");
  const cc = document.createElement("canvas"), cx = cc.getContext("2d"), CS = 1 / 5;
  let W = 0, H = 0, S = 1, quality = 1, drops = [], beam = -.05, spawn = 0, heavy = .4, fade = 0;

  const make = (x, y, r) => ({ x, y, r, vx: 0, vy: 0, run: false, v: 0, hold: 0, grip: 1, crit: 10.5 + R() * 4, trail: 8, born: 0, wob: 0, ph: R() * 6.28, spr: sprites[R() * 7 | 0] });
  const size = () => 2 + 10 * Math.pow(R(), 2.7);
  function wipe(x, y, r, a) {
    const g = cx.createRadialGradient(x * CS, y * CS, 0, x * CS, y * CS, r * CS);
    g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.6, `rgba(255,255,255,${a * .8})`); g.addColorStop(1, "rgba(255,255,255,0)");
    cx.fillStyle = g; cx.beginPath(); cx.arc(x * CS, y * CS, r * CS, 0, 7); cx.fill();
  }
  function step(dt) {
    const area = W * H / 1.3e6;
    for (spawn += dt * 34 * area; spawn > 1; spawn--) if (drops.length < 950 * area + 120) drops.push(make(R() * W, R() * H * 1.02 - 10, size()));
    if ((heavy -= dt * Math.max(area, .45)) < 0) { heavy = .3 + R() * .6; drops.push(make(R() * W, R() * H * .6, 12.5 + R() * 6)); }
    const born = [];
    for (const d of drops) {
      d.born += dt; d.wob *= Math.exp(-6 * dt);
      if (!d.run && d.r > d.crit) d.run = true;
      if (d.run) {
        // stick, slip, stick again
        if ((d.hold -= dt) < 0) { d.hold = .25 + R() * 1.1; d.grip = R() < .28 ? .06 : .35 + R() * .8; }
        const goal = (38 + Math.max(0, d.r - 7) * 17) * d.grip;
        d.v += (goal - d.v) * Math.min(1, dt * 3.5);
        d.y += d.v * dt; d.x += Math.sin(d.y * .021 + d.ph) * d.v * .16 * dt;
        wipe(d.x, d.y, d.r * 1.5, .5);
        if ((d.trail -= d.v * dt) < 0) {
          d.trail = 9 + R() * 26; const r = d.r * (.12 + R() * .2);
          born.push(make(d.x + (R() - .5) * d.r * .5, d.y - d.r * 1.35, r));
          d.r = Math.sqrt(Math.max(1, d.r * d.r - r * r * 1.4));
        }
        if (d.r < 7) { d.run = false; d.v = 0; d.crit = 11 + R() * 4; }
      }
      const sp = Math.hypot(d.vx, d.vy);
      if (sp > 3) { d.x += d.vx * dt; d.y += d.vy * dt; const k = Math.exp(-dt * 4.2); d.vx *= k; d.vy *= k; }
      if (d.run || sp > 12 || d.born <= dt * 1.5) for (const b of drops) {
        if (b === d || b.dead || d.dead || b.r > d.r) continue;
        const dx = b.x - d.x, dy = b.y - d.y, m = d.r * .92 + b.r * .55;
        if (dx * dx + dy * dy < m * m) {
          b.dead = true; d.r = Math.min(21, Math.sqrt(d.r * d.r + b.r * b.r * .7)); d.wob = Math.min(.22, d.wob + b.r / d.r * .3);
          if (!d.run) { d.x += dx * .12; d.y += dy * .12; }
        }
      }
      if (d.y > H + 40 || d.x < -40 || d.x > W + 40) d.dead = true;
    }
    drops = drops.filter(d => !d.dead).concat(born);
    if ((fade += dt) > .12) { fade = 0; cx.globalCompositeOperation = "destination-out"; cx.fillStyle = "rgba(0,0,0,.022)"; cx.fillRect(0, 0, cc.width, cc.height); cx.globalCompositeOperation = "source-over"; }
    beam += dt * .115; if (beam > 1.75) beam = -.55;
  }

  // ---- pushing water with a pointer or finger ----
  let last = null;
  function push(e) {
    const t = e.touches ? e.touches[0] : e, b = canvas.getBoundingClientRect(), x = t.clientX - b.left, y = t.clientY - b.top;
    const from = last && performance.now() - last.t < 120 ? last : { x, y };
    const mx = x - from.x, my = y - from.y, len = Math.hypot(mx, my), n = Math.max(1, Math.ceil(len / 14)), rad = Math.min(74, 34 + len * .8);
    last = { x, y, t: performance.now() };
    if (!playing) return;
    for (let i = 1; i <= n; i++) {
      const px = from.x + mx * i / n, py = from.y + my * i / n; wipe(px, py, rad * .95, .45);
      for (const d of drops) {
        const dx = d.x - px, dy = d.y - py, l = Math.hypot(dx, dy) || 1;
        if (l > rad) continue;
        const f = (1 - l / rad) * 120 / n + 26;
        d.vx += dx / l * f + mx * .9 / n; d.vy += dy / l * f + my * .9 / n;
        const c = Math.hypot(d.vx, d.vy); if (c > 620) { d.vx *= 620 / c; d.vy *= 620 / c; }
      }
    }
  }
  hero.addEventListener("pointermove", e => { if (e.pointerType !== "touch") push(e); });
  hero.addEventListener("touchstart", push, { passive: true });
  hero.addEventListener("touchmove", push, { passive: true });

  // ---- drawing ----
  function resize() {
    W = hero.clientWidth; H = hero.clientHeight;
    S = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(2.4e6 / (W * H))) * quality;
    canvas.width = wc.width = Math.round(W * S); canvas.height = wc.height = Math.round(H * S);
    cc.width = Math.ceil(W * CS); cc.height = Math.ceil(H * CS);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const iw = photo.naturalWidth, ih = photo.naturalHeight, k = Math.max(W / iw, H / ih), sx = W / (iw * k), sy = H / (ih * k);
    const [ox, oy] = getComputedStyle(photo).objectPosition.split(" ").map(v => parseFloat(v) / 100);
    gl.uniform2f(u.cs, sx, sy); gl.uniform2f(u.co, (1 - sx) * ox, (1 - sy) * oy); gl.uniform2f(u.px, 1 / W, 1 / H);
    const a = hero.getBoundingClientRect(), t = hero.querySelector(".hero-text").getBoundingClientRect();
    gl.uniform4f(u.words, (t.left - a.left) / W, (t.top - a.top) / H, (t.right - a.left) / W, (t.bottom - a.top) / H);
  }
  function draw() {
    wx.setTransform(S, 0, 0, S, 0, 0); wx.clearRect(0, 0, W, H);
    for (const d of drops) {
      const land = d.born < .22 ? .55 + .45 * d.born / .22 : 1, st = d.run ? Math.min(.42, d.v / 260) : 0;
      const q = d.r / .78 * land, wob = Math.sin(d.born * 26) * d.wob;
      const w = q * (1 - st * .35 + wob), h = q * (1 + st - wob);
      wx.drawImage(d.spr, d.x - w, d.y - h - st * d.r * .4, w * 2, h * 2);
    }
    gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, wc);
    gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cc);
    gl.uniform1f(u.beam, beam); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  let slow = .016, late = 0;
  let playing = false, raf = 0, prev = 0, seen = true, userPaused = false, ready = false;
  function frame(t) { raf = requestAnimationFrame(frame); 
    let dt = Math.min(.14, (t - prev) / 1000); prev = t;
    slow = slow * .95 + dt * .05;                              // struggling device: draw fewer pixels, keep the pace
    if (slow > .036 && quality > .5 && ++late > 30) { quality -= .25; late = 0; slow = .02; resize(); }
    while (dt > .001) { const k = Math.min(.034, dt); step(k); dt -= k; }
    draw();
  }
  function sync() {
    const go = ready && seen && !document.hidden && !userPaused && !calm.matches;
    if (go === playing) return;
    playing = go; cancelAnimationFrame(raf);
    if (go) { prev = performance.now(); raf = requestAnimationFrame(frame); }
  }

  function start(img) {
    try {
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    } catch { return; } // photo not readable cross-origin
    resize();
    const area = W * H / 1.3e6;
    for (let i = 0; i < 420 * area; i++) drops.push(Object.assign(make(R() * W, R() * H, size()), { born: 1 }));
    for (let i = 0; i < 9; i++) drops.push(Object.assign(make(W * (.08 + R() * .84), H * R() * .6, 12 + R() * 4), { born: 1 }));
    draw(); photo.after(canvas); requestAnimationFrame(() => canvas.classList.add("on"));
    const b = document.createElement("button");
    b.type = "button"; b.className = "rain-toggle"; b.textContent = "Pause rain";
    b.addEventListener("click", () => { userPaused = !userPaused; b.textContent = userPaused ? "Play rain" : "Pause rain"; sync(); });
    hero.append(b);
    ready = true; sync();
    new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; sync(); }).observe(hero);
    document.addEventListener("visibilitychange", sync);
    let ow = W, oh = H;
    new ResizeObserver(() => { if (hero.clientWidth === ow && hero.clientHeight === oh) return; resize(); drops.forEach(d => { d.x *= W / ow; d.y *= H / oh; }); ow = W; oh = H; draw(); }).observe(hero);
    canvas.addEventListener("webglcontextlost", () => { ready = false; sync(); canvas.remove(); b.remove(); });
    calm.addEventListener("change", () => { canvas.hidden = b.hidden = calm.matches; sync(); });
  }
  const load = () => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => start(i); i.src = photo.currentSrc || photo.src; };
  photo.complete && photo.naturalWidth ? load() : photo.addEventListener("load", load, { once: true });
})();
