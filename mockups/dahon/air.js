// Dahon: the air in the room. One small WebGL overlay with three modes, always drawn over a real photo:
//   table  the cup from the photo is set down, then steam drifts off it while leaf shadows move
//   fog    banks of fog cross a landscape and thin as you scroll
//   leaves only the leaf shadows
// If WebGL, the photo or motion is unavailable the plain photo simply stays.
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const scenes = [];
  let paused = false;
  try { paused = sessionStorage.getItem("dahon-paused") === "1"; } catch {}

  const VERT = "attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}";
  const FRAG = `precision highp float;
varying vec2 v; uniform vec4 view,base; uniform float t,mode,lift,steam,thin,aspect; uniform vec2 wind; uniform sampler2D tex;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
const vec2 C=vec2(.494,.3393), K=vec2(.4967,.334);
float cup(vec2 p){
  float d=length(p-C)-.1313;
  vec2 a=vec2(.4407,.2107),b=vec2(.4547,.2413),pa=p-a,ba=b-a;
  d=min(d,length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))-.0167);
  return 1.-smoothstep(-.0012,.0006,d);
}
// steam: stretched, folded noise carried off the coffee toward the menu
float vapour(vec2 p){
  vec2 e=normalize(vec2(1.,-.34)+wind*.5), q=(p-K)/.1;
  float a=dot(q,e), b=dot(q,vec2(-e.y,e.x));
  b+=(.16+.12*a)*sin(a*1.5-t*.55)+wind.y*a*.3;
  float w=.5+.24*max(a,0.);
  float env=smoothstep(-1.05,.0,a)*exp(-pow(max(a,0.)/2.9,2.))*exp(-b*b/(w*w));
  if(env<.004) return 0.;
  vec2 f=vec2(a*.95-t*.42,b*1.7);
  vec2 g=vec2(fbm(f+vec2(0.,t*.10)),fbm(f*1.1+vec2(5.2,1.3-t*.08)));
  float m=fbm(f+2.3*g);
  float wisp=pow(1.-abs(2.*m-1.),3.2);
  return env*(wisp*1.15+smoothstep(.45,.8,m)*.55);
}
float leaflet(vec2 p,vec2 o,float ang,float len,float wid,float blur){
  float c=cos(ang),s=sin(ang); p-=o; vec2 q=vec2(c*p.x+s*p.y,-s*p.x+c*p.y);
  float u=q.x/len, r=wid*sin(3.1416*pow(clamp(u,0.,1.),.75));
  return (1.-smoothstep(-blur,blur,abs(q.y)-r))*smoothstep(-.02,.06,u)*(1.-smoothstep(.9,1.02,u));
}
float sprig(vec2 p,vec2 o,float ang,float size,float ph,float blur){
  float s=0.; ang+=.085*sin(t*.5+ph)+.035*sin(t*1.15+ph*2.);
  vec2 d=vec2(cos(ang),sin(ang)); vec2 pos=o;
  for(int i=0;i<8;i++){
    float k=float(i), side=mod(k,2.)*2.-1.;
    float bend=ang+k*.035+.03*sin(t*.5+ph+k*.4); d=vec2(cos(bend),sin(bend));
    pos+=d*size*.17;
    s=max(s,leaflet(p,pos,bend+side*(.85-.05*k)+.13*sin(t*.95+k*1.7+ph),size*(.52-.03*k),size*.055,blur));
  }
  return s;
}
float leaves(vec2 p){
  float s=sprig(p,vec2(1.05,.67),-2.72,.25,0.,.0055);
  s=max(s,sprig(p,vec2(.70,-.05),2.45,.21,2.1,.0075)*.8);
  s=max(s,sprig(p,vec2(.27,.64),-.85,.17,4.,.007)*.85);
  return s;
}
float fog(vec2 p){
  vec2 f=vec2(p.x*1.35-t*.075,p.y*2.6);
  float g=fbm(f*1.2+vec2(t*.02,-t*.015));
  float a=fbm(f+1.5*g), b=fbm(f*vec2(2.1,1.8)+vec2(-t*.07,3.)+g);
  return smoothstep(.40,.86,a)*.85+smoothstep(.45,.9,b)*.4;
}
void main(){
  vec4 o=vec4(0.);
  if(mode<1.5&&mode>.5){                       // fog
    vec2 p=vec2(v.x*aspect,v.y);
    float d=fog(p)*mix(.72,1.15,smoothstep(.1,.8,v.y))*mix(1.,.38,thin);
    d*=1.+.6*thin*(v.y-.5);
    float lit=fog(p+vec2(-.05,-.05));
    float a=clamp(d*.92,0.,.86);
    o=vec4(mix(vec3(.80,.85,.85),vec3(.95,.97,.97),clamp(.5+(d-lit)*.9,0.,1.))*a,a);
  } else {
    vec2 p=view.xy+v*view.zw;
    float ls=leaves(mode>1.5?vec2(.45+v.x*.6,.12+v.y*.56):p);
    float calm=mode>1.5?.30:mix(.24,.12,smoothstep(.62,.70,p.x)*(1.-smoothstep(.50,.56,p.y)));
    if(mode<.5) calm*=mix(.35,1.,smoothstep(.04,.13,p.y-view.y));
    float s=ls*calm*smoothstep(0.,1.,steam);
    o=vec4(vec3(.05,.07,.10)*s,s);
    if(mode<.5){
      if(lift>.0005){
        vec2 so=C+vec2(.035,.055)*lift;
        float sh=(1.-smoothstep(-.01-.05*lift,.004+.06*lift,length(p-so)-.1313))*.42*smoothstep(0.,.25,lift);
        o=vec4(o.rgb*(1.-sh),sh+o.a*(1.-sh));
        vec2 q=C+(p-C)/(1.+.22*lift); float m=cup(q);
        vec3 c=texture2D(tex,(q-base.xy)/base.zw).rgb;
        o=vec4(c*m,m)+o*(1.-m);
      }
      float d=vapour(p)*steam*mix(1.,.55,smoothstep(.60,.70,p.x));
      if(d>.002){
        float sd=vapour(p-vec2(.010,.014))*steam*.17;
        o=vec4(o.rgb*(1.-sd),sd+o.a*(1.-sd));
        float lit=vapour(p+vec2(-.006,-.006));
        float a=1.-exp(-d*1.6);
        vec3 c=mix(vec3(.84,.85,.88),vec3(1.),clamp(.62+(d-lit)*2.2,0.,1.));
        o=vec4(c*a,a)+o*(1.-a);
      }
    }
  }
  float dz=(h(gl_FragCoord.xy)-.5)/255.;
  gl_FragColor=vec4(max(o.rgb+dz*o.a,0.),o.a);
}`;

  function make(host, mode, img) {
    const cv = document.createElement("canvas"); cv.className = "air"; cv.setAttribute("aria-hidden", "true");
    const gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
    if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn("air: shader unavailable"); return null; }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, "a");
    gl.vertexAttribPointer(gl.getAttribLocation(pr, "a"), 2, gl.FLOAT, false, 0, 0);
    const u = {}; for (const k of ["view", "base", "t", "mode", "lift", "steam", "thin", "aspect", "wind", "tex"]) u[k] = gl.getUniformLocation(pr, k);

    const sc = { host, cv, clock: 20 + Math.random() * 30, seen: false, lost: false, dropAt: -1, wind: [0, 0], push: [0, 0], mode };
    let base = [0, 0, 1, 2 / 3], bw = 0, bh = 0, view = [0, 0, 1, 1];
    if (mode === 0) {
      const m = /rect=(\d+),(\d+),(\d+),(\d+)/.exec(img.currentSrc);
      if (m) base = m.slice(1).map(n => n / 3000);
      try {
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
        sc.dropAt = 0;
      } catch { sc.dropAt = -1; }   // no pixels to work with: steam only
    }
    const measure = () => {
      bw = host.clientWidth; bh = host.clientHeight;
      const s = Math.max(bw / base[2], bh / base[3]), vw = bw / s, vh = bh / s;   // object-fit: cover, 50% 30%
      view = [base[0] + (base[2] - vw) * .5, base[1] + (base[3] - vh) * .3, vw, vh];
    };
    const fit = q => { const w = Math.max(2, Math.round(bw * q)), h = Math.max(2, Math.round(bh * q)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); } };
    sc.draw = dt => {
      sc.clock += dt;
      let lift = 0, steam = 1;
      if (sc.dropAt >= 0) {
        sc.dropAt += dt;
        const x = Math.min(1, sc.dropAt / .95);
        lift = x < 1 ? Math.pow(1 - x, 2.4) : 0;   // quick down, soft landing
        steam = Math.min(1, Math.max(0, (sc.dropAt - .55) / 1.6));
        if (sc.dropAt > 2.2) sc.dropAt = -1;
      }
      for (const i of [0, 1]) { sc.push[i] *= Math.pow(.25, dt); sc.wind[i] += (sc.push[i] - sc.wind[i]) * Math.min(1, dt * 2.2); }
      const r = host.getBoundingClientRect(), vhp = innerHeight;
      const top = r.top + scrollY < vhp * .5;
      const k = top ? -r.top / (r.height * .85) : ((vhp - r.top) / (vhp + r.height) - .18) / .5;
      const th = Math.min(1, Math.max(0, k));
      // the cup needs real pixels for its landing; everything else is soft, so it can be coarse and cheap
      fit(lift > 0 ? Math.min(1.5, devicePixelRatio || 1) : mode === 0 ? .6 : .5);
      gl.uniform4fv(u.view, view); gl.uniform4fv(u.base, base); gl.uniform1f(u.t, sc.clock); gl.uniform1f(u.mode, mode);
      gl.uniform1f(u.lift, lift); gl.uniform1f(u.steam, steam); gl.uniform1f(u.thin, th * th * (3 - 2 * th)); gl.uniform1f(u.aspect, Math.max(.9, bw / bh)); gl.uniform2fv(u.wind, sc.wind);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    measure(); host.append(cv);
    new ResizeObserver(() => { measure(); if (paused) sc.draw(0); }).observe(host);
    new IntersectionObserver(e => { sc.seen = e[e.length - 1].isIntersecting; wake(); }).observe(host);
    cv.addEventListener("webglcontextlost", e => { e.preventDefault(); sc.lost = true; cv.remove(); });
    sc.seen = true; sc.draw(0);
    return sc;
  }

  let raf = 0, last = 0;
  const live = () => !paused && !still.matches && !document.hidden && scenes.some(s => s.seen && !s.lost);
  function tick(now) {
    raf = 0; if (!live()) return;
    const busy = scenes.some(s => s.seen && s.dropAt >= 0 && s.dropAt < 1);
    const gap = now - last;
    if (busy || gap > 30) { last = now; for (const s of scenes) if (s.seen && !s.lost) s.draw(Math.max(0, Math.min(.05, gap / 1000))); }   // about 30 frames a second is plenty for steam
    raf = requestAnimationFrame(tick);
  }
  function wake() { if (!raf && live()) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  document.addEventListener("visibilitychange", wake);
  still.addEventListener("change", () => { for (const s of scenes) s.cv.hidden = still.matches; document.querySelectorAll(".pause").forEach(b => b.hidden = still.matches); wake(); });

  function button(host) {
    const b = document.createElement("button"); b.type = "button"; b.className = "pause";
    const label = b._label = () => { b.textContent = paused ? "Play" : "Pause"; b.setAttribute("aria-label", paused ? "Play background motion" : "Pause background motion"); };
    label(); host.append(b);
    b.addEventListener("click", () => {
      paused = !paused; try { sessionStorage.setItem("dahon-paused", paused ? "1" : "0"); } catch {}
      document.querySelectorAll(".pause").forEach(x => x._label()); wake();
    });
  }
  function start(host, mode) {
    if (!host || still.matches) return;
    const img = host.querySelector("img");
    let done = false;
    const go = () => {
      if (done) return; done = true;
      let s = null; try { s = make(host, mode, img); } catch {}
      img.classList.remove("wait");
      if (!s) return;
      if (paused) { s.dropAt = -1; s.draw(0); }
      scenes.push(s); button(host); wake();
      if (mode === 0) host.parentElement.addEventListener("pointermove", e => {   // steam leans away from a passing hand
        s.push[0] = Math.max(-1.1, Math.min(1.1, s.push[0] + e.movementX * .012)); s.push[1] = Math.max(-1.1, Math.min(1.1, s.push[1] + e.movementY * .012));
      }, { passive: true });
    };
    if (img.complete && img.naturalWidth) go();
    else {
      if (mode === 0) { img.classList.add("wait"); setTimeout(() => img.classList.remove("wait"), 900); }
      img.addEventListener("load", go, { once: true });
    }
  }
  start(document.querySelector(".table .stage"), 0);
  document.querySelectorAll("[data-air=fog]").forEach(f => start(f, 1));
  document.querySelectorAll("[data-air=leaves]").forEach(f => start(f, 2));
})();
