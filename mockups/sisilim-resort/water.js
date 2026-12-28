// Sisilim hero: moving pool water on top of the two hero photos (plain WebGL, no library).
// The photos stay in the page underneath. If WebGL, the image or the network fails, visitors simply see them.
(() => {
  const hero = document.querySelector('.hero'), night = document.getElementById('t-night'), btn = document.getElementById('still');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  if (!hero || !night || calm.matches) return;

  // Hand-traced water edges and leaf areas, in percent of each crop. "eye" is the height of the horizon, for perspective.
  const MAPS = {
    dayWide: { eye: .36, water: [20.5,67.4, 40,63.4, 51,67.4, 66,63.4, 78,59.4, 87,60.8, 100,62, 100,66, 90,74.4, 80,82.4, 70,90.4, 58,100, 17.5,100, 19.6,93, 18.8,90, 15,87, 15,78, 26,75], leaves: [54,1,12, 77,8,13, 93,12,14, 14,8,8] },
    dayTall: { eye: .42, water: [0,64.4, 22,62.6, 52,66.8, 100,62.2, 100,89.6, 78,95, 57,100, 0,100], leaves: [58,2,26, 92,20,18, 45,23,12] },
    nightWide: { eye: .21, water: [33.5,34, 63,34.4, 69,40, 100,72.5, 100,78.2, 0,79, 0,64.4, 10,55.4, 22,43.6], leaves: [92,14,12] },
    nightTall: { eye: .43, water: [12,49.8, 55,49.8, 62,52.4, 100,65, 100,70.2, 0,70.4, 0,53.8], leaves: [94,40,14, 22,28,14] }
  };

  const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const FRAG = `
precision highp float;
varying vec2 v;
uniform sampler2D dayT,nightT,dayM,nightM;
uniform vec4 dayFit,nightFit;      // xy = visible share of the photo, z = horizon, w = photo ratio
uniform float time,dusk;
uniform vec4 drops[8];             // xy = place on the water plane, z = age in seconds, w = strength

float hash(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float swell(vec2 q){
  float t=time;
  float h=noise(q*1.6+vec2(t*.22,-t*.16))*1.0;
  h+=noise(q*3.1+vec2(-t*.30,t*.24)+h*.5)*.42;
  h+=noise(q*6.3+vec2(t*.42,t*.35))*.15;
  return h;}
vec2 plane(vec2 uv,vec4 fit){float d=max(uv.y-fit.z,.03);return vec2((uv.x-.5)*fit.w,1.)/d;}
vec3 slope(vec2 uv,vec4 fit){
  vec2 q=plane(uv,fit)*vec2(1.5,1.9);
  float e=.05,h=swell(q);
  vec2 s=vec2(swell(q+vec2(e,0))-h,swell(q+vec2(0,e))-h)/e;
  vec2 w=plane(uv,fit);float ring=0.;
  for(int i=0;i<8;i++){
    vec4 d=drops[i];
    if(d.w<=0.)continue;
    vec2 r=w-d.xy;float l=length(r)+.001,front=l-d.z*.42;
    float env=exp(-front*front*26.)*exp(-d.z*.7)*smoothstep(0.,.12,l)*d.w;
    float c=cos(front*30.)*env;s+=r/l*c*3.4;ring+=c;
  }
  return vec3(s,ring);}
vec3 photo(sampler2D tex,sampler2D map,vec4 fit,float glow,float push,float sky,out float water){
  vec2 uv=.5+(v-.5)*fit.xy;
  vec2 m=texture2D(map,uv).rg;
  water=smoothstep(0.,.9,m.r);
  vec2 off=vec2(0.);float light=0.,ring=0.;
  if(water>.001){
    vec3 s=slope(uv,fit);float near=clamp((uv.y-fit.z)*2.2,.25,1.);
    off=vec2(s.x*.0042/fit.w,s.y*.0068)*near*water*push;
    light=(s.y*.6+s.x*.4)*water;ring=s.z*water;
  }
  // Leaves: a slow breath of wind, a few pixels at most.
  float gust=.6+.4*sin(time*.37+uv.x*3.);
  off+=vec2(sin(time*.95+uv.y*13.+uv.x*7.),.45*cos(time*.78+uv.x*15.))*.0021*gust*m.g;
  vec3 c=texture2D(tex,clamp(uv+off,.001,.999)).rgb;
  c*=1.+clamp(light,-1.6,1.6)*glow;
  c+=vec3(.75,.9,.95)*pow(clamp(light*.62,0.,1.),4.)*glow*.45;
  c+=vec3(.50,.66,.62)*smoothstep(-.1,1.5,light)*sky*water;
  c+=c*clamp(ring,-1.,1.)*.42+vec3(.42,.52,.5)*max(ring,0.)*.34;
  return c;}
void main(){
  float dw,nw;vec3 c;
  if(dusk<=0.)c=photo(dayT,dayM,dayFit,.24,1.75,.15,dw);
  else{
    vec3 n=photo(nightT,nightM,nightFit,.17,1.,0.,nw);
    float warm=smoothstep(.04,.3,n.r-n.b);
    n*=1.+warm*.045*sin(time*1.3+v.x*9.)*sin(time*.71+v.x*4.);
    if(dusk>=1.)c=n;
    else{
      vec3 d=photo(dayT,dayM,dayFit,.24,1.75,.15,dw);
      float fall=smoothstep(0.,.5,dusk);
      vec3 low=d*mix(vec3(1.),vec3(1.06,.78,.55),smoothstep(0.,.22,dusk));
      d=mix(low,d*vec3(.10,.15,.24),fall);
      float lamp=smoothstep(.5+.22*v.x,.6+.22*v.x,dusk);
      float pool=smoothstep(.68,1.,dusk);
      vec3 off=n*mix(vec3(.10,.15,.22),vec3(.13,.13,.16),warm);
      vec3 on=mix(off,n,max(lamp*max(warm,1.-nw)*(1.-nw),pool));
      c=mix(d,on,smoothstep(.36,.56,dusk));
    }
  }
  gl_FragColor=vec4(c,1.);
}`;

  const canvas = document.createElement('canvas');
  canvas.className = 'water'; canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p');
  const at = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(prog, n);
  const u = { time: U('time'), dusk: U('dusk'), drops: U('drops[0]'), day: U('dayFit'), night: U('nightFit') };
  ['dayT', 'nightT', 'dayM', 'nightM'].forEach((n, i) => gl.uniform1i(U(n), i));

  const upload = (unit, source, tex) => {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex);
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, val]) => gl.texParameteri(gl.TEXTURE_2D, k, val));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  };

  // Red = water, fading to nothing at the pool edge so the edge itself never moves. Green = leaves.
  const drawMap = (map, ratio) => {
    const c = document.createElement('canvas'), W = ratio > 1 ? 640 : 340, H = Math.round(W / ratio), x = c.getContext('2d', { willReadFrequently: true });
    c.width = W; c.height = H; x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    x.beginPath();
    for (let i = 0; i < map.water.length; i += 2) x.lineTo(map.water[i] / 100 * W, map.water[i + 1] / 100 * H);
    x.closePath(); x.save(); x.clip(); x.fillStyle = '#f00'; x.fillRect(0, 0, W, H);
    x.lineJoin = 'round';
    for (let i = 12; i >= 0; i--) { x.lineWidth = 2 + i * 2; x.strokeStyle = `rgb(${Math.round(i / 13 * 255)},0,0)`; x.stroke(); }
    // Where the water runs off the photo there is no edge to protect.
    x.restore();
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < map.leaves.length; i += 3) {
      const [a, b, r] = [map.leaves[i] / 100 * W, map.leaves[i + 1] / 100 * H, map.leaves[i + 2] / 100 * W], g = x.createRadialGradient(a, b, 0, a, b, r);
      g.addColorStop(0, '#0f0'); g.addColorStop(.5, 'rgb(0,170,0)'); g.addColorStop(1, '#000');
      x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2);
    }
    return { canvas: c, data: x.getImageData(0, 0, W, H).data, W, H };
  };

  const shots = {};
  ['day', 'night'].forEach((name, i) => {
    const img = hero.querySelector(`.shot.${name} img`), s = shots[name] = { ready: false, tex: gl.createTexture(), mapTex: gl.createTexture(), unit: i };
    const load = () => {
      const src = img.currentSrc;
      if (!src || src === s.src) return;
      s.src = src;
      const copy = new Image(); copy.crossOrigin = 'anonymous';
      copy.onload = () => {
        if (s.src !== src) return;
        s.ratio = copy.naturalWidth / copy.naturalHeight;
        s.map = MAPS[name + (s.ratio > 1 ? 'Wide' : 'Tall')];
        s.mask = drawMap(s.map, s.ratio);
        try { upload(i, copy, s.tex); upload(i + 2, s.mask.canvas, s.mapTex); s.ready = true; fit(); wake(); } catch { s.ready = false; }
      };
      copy.src = src;
    };
    if (img.complete && img.naturalWidth) load();
    img.addEventListener('load', load);
  });

  let scale = 1, slow = 0, count = 0;
  const share = s => { const r = canvas.width / canvas.height; return r > s.ratio ? [1, s.ratio / r] : [r / s.ratio, 1]; };
  function fit() {
    const w = hero.clientWidth, h = hero.clientHeight, k = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.9e6 / (w * h))) * scale;
    const cw = Math.round(w * k), ch = Math.round(h * k);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; gl.viewport(0, 0, cw, ch); }
    for (const n of ['day', 'night']) { const s = shots[n]; if (s.ready) { s.share = share(s); gl.uniform4f(u[n], ...s.share, s.map.eye, s.ratio); } }
  }

  // Rings on the water: where someone touches it, and now and then on their own.
  const drops = Array.from({ length: 8 }, () => ({ x: 0, y: 0, born: -99, power: 0 })), packed = new Float32Array(32);
  let slot = 0, clock = 0, last = 0, raf = 0, dusk = night.checked ? 1 : 0, paused = false, seen = true, nextDrop = .5;
  const drop = (px, py, power) => { // px, py: 0 to 1 across the hero
    const s = shots[night.checked ? 'night' : 'day'];
    if (!s.ready) return false;
    const x = .5 + (px - .5) * s.share[0], y = .5 + (py - .5) * s.share[1], m = s.mask;
    if (x < 0 || y < 0 || x >= 1 || y >= 1 || m.data[((y * m.H | 0) * m.W + (x * m.W | 0)) * 4] < 60) return false;
    const d = Math.max(y - s.map.eye, .03);
    drops[slot] = { x: (x - .5) * s.ratio / d, y: 1 / d, born: clock, power }; slot = (slot + 1) % 8;
    return true;
  };
  let mx = -9, my = -9, mt = 0;
  const touch = (e, power, gap) => {
    if (paused || !raf) return;
    const r = canvas.getBoundingClientRect(), now = performance.now();
    if (now - mt < gap || (gap && Math.hypot(e.clientX - mx, e.clientY - my) < 26)) return;
    if (drop((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, power)) { mx = e.clientX; my = e.clientY; mt = now; }
  };
  hero.addEventListener('pointermove', e => touch(e, .42, 130), { passive: true });
  hero.addEventListener('pointerdown', e => touch(e, 1, 0), { passive: true });

  const live = () => shots[night.checked ? 'night' : 'day'].ready;
  function frame(now) {
    raf = 0;
    const gap = last ? now - last : 0, dt = Math.min(gap / 1000, .1); last = now; clock += dt;
    // On a slow phone or laptop, draw fewer pixels instead of dropping frames.
    if (gap) { slow += gap; if (++count === 40) { if (slow / 40 > 27 && scale > .7) { scale *= .84; fit(); } slow = count = 0; } }
    const goal = night.checked ? 1 : 0;
    if (dusk !== goal) {
      if (shots.day.ready && shots.night.ready) dusk = goal ? Math.min(1, dusk + dt / 1.55) : Math.max(0, dusk - dt / 1.2);
      else dusk = goal;
    }
    if (clock > nextDrop) { for (let i = 0; i < 12 && !drop(.1 + Math.random() * .85, .3 + Math.random() * .65, .7); i++); nextDrop = clock + 2.6 + Math.random() * 2.4; }
    drops.forEach((d, i) => { const age = clock - d.born; packed.set([d.x, d.y, age, age < 4.5 ? d.power : 0], i * 4); });
    gl.uniform1f(u.time, clock + 20); gl.uniform1f(u.dusk, dusk); gl.uniform4fv(u.drops, packed);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!hero.classList.contains('live')) { hero.classList.add('live'); btn.hidden = false; }
    if (!paused || dusk !== goal) wake();
  }
  function wake() {
    if (!live()) { hero.classList.remove('live'); return; }
    if (!raf && seen && !document.hidden && !calm.matches) { raf = requestAnimationFrame(frame); }
  }
  const sleep = () => { cancelAnimationFrame(raf); raf = 0; last = 0; };
  const stop = () => { sleep(); hero.classList.remove('live'); btn.hidden = true; };

  hero.querySelector('.shot.night').after(canvas);
  hero.addEventListener('change', () => { if (!raf) last = 0; wake(); });
  btn.addEventListener('click', () => {
    paused = !paused; btn.setAttribute('aria-pressed', String(paused)); btn.setAttribute('aria-label', paused ? 'Play the water' : 'Pause the water');
    last = 0; if (paused) sleep(); else wake();
  });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; seen ? (last = 0, !paused && wake()) : sleep(); }).observe(hero);
  document.addEventListener('visibilitychange', () => { if (document.hidden) sleep(); else if (!paused) wake(); });
  new ResizeObserver(() => { fit(); if (paused) { last = 0; wake(); } }).observe(hero);
  canvas.addEventListener('webglcontextlost', stop);
  calm.addEventListener('change', () => calm.matches ? stop() : wake());
})();
