(()=>{
const AD=window.AD, M=window.Motion, $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)]
const img=p=>(window.IMGMAP&&IMGMAP[p])||p, src=id=>img(`../img/cuts/${id}.webp`)
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches, HOVER=matchMedia('(hover:hover) and (pointer:fine)').matches
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), root=document.documentElement
const by=Object.fromEntries(AD.barbers.map(b=>[b.id,b]))
const cutInfo={}; AD.barbers.forEach(b=>b.cuts.forEach((c,i)=>cutInfo[c.id]={...c,b,i}))
const alt=c=>`${c.label}, cut by ${c.b.name}`
$$('[data-shop]').forEach(a=>{const k=a.dataset.shop,s=AD.shop
  if(k=='tel'){a.href='tel:'+s.phoneHref;a.textContent=s.phoneDisplay}
  if(k=='book')a.href=s.bookingUrl
  if(k=='map'){a.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(s.name+', '+s.address);a.textContent=s.address}})

/* text width at 1px font size, so display type can be fitted exactly */
const ruler=document.createElement('span'); ruler.style.cssText='position:absolute;visibility:hidden;white-space:nowrap;font:800 100px "Mona Sans",sans-serif;font-stretch:125%;letter-spacing:-.045em;left:0;top:0'
const ratio=t=>{document.body.append(ruler);ruler.textContent=t;const w=ruler.getBoundingClientRect().width/100;ruler.remove();return w}

/* ================= wall ================= */
const wall=$('#wall'), layer=$('.layer',wall), hole=$('.hole',wall), who=$('.who',wall), sweepEl=$('.sweep',wall), allBtn=$('.all',wall)
const whoName=$('.who-name',who), whoRole=$('.who-role',who), whoTop=$('.who-top',who), whoAct=$('.who-act',who), whoBook=$('.book',who), whoIg=$('.ig',who)
let W=0,H=0,mod=48,gap=8,cols=[],mode=null,flow=0,paused=false,open=false,ready=false,run=false,last=0,scrollPush=0,small=false

const tiles=AD.barbers.flatMap(b=>b.cuts.map(c=>{
  const el=document.createElement('button');el.type='button';el.className='cut tile';el.dataset.cut=c.id
  el.setAttribute('aria-label',alt(cutInfo[c.id]))
  el.innerHTML=`<span class="pic"><img src="${src(c.id)}" width="720" height="960" alt="" draggable="false"><span class="tag">${b.name}</span></span>`
  layer.append(el)
  return{el,id:c.id,b:b.id,x:0,y:0,w:10,o:0,r:0,vx:0,vy:0,vw:0,vo:0,vr:0,t:{x:0,y:0,w:10,o:0},delay:0,bw:0,cut:0,locked:false}
}))
const tileOf=Object.fromEntries(tiles.map(t=>[t.id,t]))
/* deal order: neighbours always come from different barbers, strong shapes first */
const order=['nil-2','angel-2','miguel-2','kay-1','elias-1','william-2','cleo-3','john-3','nil-4','miguel-1','angel-1','kay-2','william-1','elias-4','john-2','cleo-1','miguel-3','angel-3','nil-1','john-1','elias-3','kay-3','william-3','cleo-2','angel-4','nil-3','john-4','elias-2','cleo-4']
  .filter(id=>tileOf[id]); tiles.forEach(t=>order.includes(t.id)||order.push(t.id))

const R={}
const seqs=(min,max)=>{const out=[],go=a=>{if(a.length>=min)out.push(a);if(a.length<max)for(const w of[3,4,5,6])if(w!==a[a.length-1])go([...a,w])};go([]);return out}
const sum=a=>a.reduce((x,y)=>x+y,0)
function holeSize(w){ // headline block for a hole of width w
  const pad=parseFloat(getComputedStyle(hole).paddingLeft), top=parseFloat(getComputedStyle(hole).paddingTop), inner=w-pad*1.7
  const f1=Math.min(inner/R.l1,H*(small?.17:.22)), f2=Math.min(inner/R.l2,f1*.62)
  return{f1,f2,h:top+f1*1.72+f1*.0+f2*1.32+pad*.8}
}
function plan(){
  small=W<600
  let best
  if(small) best={L:[5,4],Rr:[3]}
  else{
    const lo=W>H?.4:.52, hi=W>H?.53:.7, S=seqs(2,W>H?5:3); let bs=-1e9
    const cache={}
    for(const L of S)for(const Rr of seqs.r||(seqs.r=seqs(1,5))){
      const U=sum(L)+sum(Rr), m=W/U, f=sum(L)/U; if(f<lo||f>hi||m*3<104)continue
      const key=Math.round(f*W/8); const hs=cache[key]||(cache[key]=holeSize(f*W))
      let need=0,seen=0; for(const[a,top]of[[L,hs.h],[Rr,0]])for(const c of a){const h=(c*m-gap)*4/3+gap, reg=H-top;need+=Math.ceil(reg/h+1);seen+=reg/h}
      if(need>tiles.length)continue
      const s=seen*2+need+new Set([...L,...Rr]).size*2-Math.abs(L[L.length-1]-Rr[0]<1?1:0)
      if(s>bs)bs=s,best={L,Rr}
    }
    best=best||{L:[6,5],Rr:[6,4]}
  }
  return best
}
let holeH=0
function layout(){
  W=wall.clientWidth;H=wall.clientHeight;gap=W<600?5:8
  const p=plan(), U=sum(p.L)+sum(p.Rr); mod=W/U
  root.style.setProperty('--pitch',(W/U/(W<600?1.5:2)).toFixed(3)+'px')
  const hw=sum(p.L)*mod, hs=holeSize(hw)
  holeH=Math.round(hs.h/(mod/2))*mod/2
  hole.style.setProperty('--hw',hw+'px');hole.style.setProperty('--f1',hs.f1+'px');hole.style.setProperty('--f2',hs.f2+'px')
  let x=0; cols=[...p.L.map(c=>[c,holeH]),...p.Rr.map(c=>[c,0])].map(([c,top],i)=>{
    const o={x:x*mod+gap/2,w:c*mod-gap,h:(c*mod-gap)*4/3,top,dir:i%2?1:-1,speed:[15,23,11,19,26,13][i%6]*(small?.8:1),phase:0,push:0,list:[]};x+=c;return o})
  // fill every column to its loop length, then spread what is left over the tallest needs
  const need=cols.map(c=>Math.ceil((H-c.top)/(c.h+gap)+1)); let left=[...order]
  const max=Math.max(...need); for(let k=0;k<max;k++)cols.forEach((c,i)=>{if(k<need[i]&&left.length)c.list.push(left.shift())})
  while(left.length){const c=cols.reduce((a,b)=>b.list.length/((H-b.top)/(b.h+gap))<a.list.length/((H-a.top)/(a.h+gap))?b:a);c.list.push(left.shift())}
  cols.forEach(c=>{c.total=c.list.length*(c.h+gap);c.list.forEach((id,i)=>{const t=tileOf[id];t.col=c;t.k=i})})
  sizeCanvas()
}
const slotY=t=>{const c=t.col,s=c.h+gap;return c.top-s+gap/2+(((t.k+1)*s+c.phase)%c.total+c.total)%c.total}
function setBase(t,w){if(t.bw>=w-.5&&t.bw<w*1.7)return;t.bw=w;t.el.style.width=w+'px';t.el.style.height=w*4/3+'px'}
const origin={x:0,y:0}

function toAll(first){
  cols.forEach(c=>{const s=c.h+gap;c.phase=Math.round(c.phase/s)*s;c.push=0})
  tiles.forEach(t=>{const y=slotY(t),c=t.col,vis=y>c.top-c.h*.9&&y<H
    t.locked=false;t.t={x:c.x+c.w/2,y:y+c.h/2,w:c.w,o:vis?1:0,r:0};t.vis=vis
    if(!first)setBase(t,Math.max(t.w>c.w*1.2?t.bw:c.w,c.w))
    if(!first&&t.o<.05){t.x=dotNear(t.t.x);t.y=dotNear(t.t.y);t.w=4}
    const d=Math.hypot(t.t.x-origin.x,t.t.y-origin.y);t.delay=first?0:Math.min(.24,d/5200);t.k1=first?150:230;t.z=1
    t.el.tabIndex=0;t.el.removeAttribute('aria-hidden')})
}
const pitch=()=>mod/(small?1.5:2), dotNear=v=>Math.round(v/pitch())*pitch()+1
function toBarber(id){
  const b=by[id], mine=b.cuts.map(c=>tileOf[c.id]), n=mine.length, k=n-1, wide=W>=900&&W/H>1.05, f=AD.barbers.indexOf(b)
  const pad=parseFloat(getComputedStyle(whoTop).left)
  const lead=mine[LEAD[id]||0], rest=mine.filter(t=>t!==lead), pos=[]
  let nf
  if(wide){
    const lh=H-gap, lw=Math.min(lh*.75,W*.44), z=W-lw-gap*1.5
    nf=Math.min((z-pad*1.9)/R[id],H*.33)
    const top=74, roleY=top+nf*.98, actY=roleY+44
    const room=H-(actY+68+26), sw=Math.min((z-gap*k)/k,room*.75)
    pos.push([lead,W-lw-gap/2,H-gap/2-lw*4/3,lw]); rest.forEach((t,i)=>pos.push([t,z-(k-i)*(sw+gap),H-gap/2-sw*4/3,sw]))
    whoRole.style.marginTop='0';whoAct.style.top=actY+'px';whoAct.style.bottom='auto';who.style.setProperty('--zw',z-pad*2+'px')
  }else{
    nf=Math.min((W-pad*2)/R[id],H*(small?.2:.17))
    const top=(small?54:74)+nf*1.0+34, bot=H-(small?90:100), room=bot-top
    let lw=Math.min((W-gap*2)/(1+1/k)+0,room*.75), sw=(lw*4/3-gap*(k-1))/k*.75
    const tot=lw+gap+sw, fix=Math.min(1,(W-gap)/tot); lw*=fix; sw=(lw*4/3-gap*(k-1))/k*.75
    const x0=(W-(lw+gap+sw))/2, y0=top+Math.max(0,(room-lw*4/3)/2), flip=f%2
    pos.push([lead,flip?x0+sw+gap:x0,y0,lw]); rest.forEach((t,i)=>pos.push([t,flip?x0:x0+lw+gap,y0+i*(sw*4/3+gap),sw]))
    whoAct.style.top='';whoAct.style.bottom='';who.style.setProperty('--zw',W-pad*2+'px')
  }
  whoName.style.setProperty('--nf',nf+'px')
  const set=new Map(pos.map(p=>[p[0],p]))
  tiles.forEach(t=>{const p=set.get(t);t.locked=false
    if(p){const[,x,y,w]=p; setBase(t,Math.max(w,t.o>.05?Math.min(t.w,w):w)); t.t={x:x+w/2,y:y+w*4/3/2,w,o:1,r:0}
      t.delay=pos.indexOf(p)*.022;t.k1=190;t.z=3;t.el.tabIndex=0;t.el.removeAttribute('aria-hidden')
      if(t.o<.05){t.w=4;t.x=dotNear(t.x);t.y=dotNear(t.y)}}
    else{t.t={x:dotNear(t.x),y:dotNear(t.y),w:3,o:0,r:0};t.delay=Math.min(.2,Math.hypot(t.x-origin.x,t.y-origin.y)/5200);t.k1=300;t.z=1;t.el.tabIndex=-1;t.el.setAttribute('aria-hidden','true')}
  })
}
const LEAD={angel:1,cleo:2,miguel:1,nil:1,elias:0,kay:0,william:1,john:2}

/* one spring step; every tile keeps its velocity, so any tap can interrupt any move */
function spring(t,dt){
  const k=t.k1,c=2*Math.sqrt(k)*.8
  const s=(p,v,g,kk,cc)=>{t[v]+=((g-t[p])*kk-t[v]*cc)*dt;t[p]+=t[v]*dt}
  s('x','vx',t.t.x,k,c);s('y','vy',t.t.y,k*.78,c*.9);s('w','vw',t.t.w,k,c*1.05);s('o','vo',t.t.o,520,46);s('r','vr',t.t.r,k*.8,c)
}
const done=t=>Math.abs(t.t.x-t.x)<.4&&Math.abs(t.t.y-t.y)<.4&&Math.abs(t.t.w-t.w)<.4&&Math.abs(t.t.o-t.o)<.02&&Math.abs(t.vx)+Math.abs(t.vy)+Math.abs(t.vw)<9
function draw(t){
  const s=t.w/t.bw, x=t.x-t.bw/2, y=t.y-t.bw*2/3
  const tr=`translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)${Math.abs(t.r)>.05?` rotate(${t.r.toFixed(2)}deg)`:''} scale(${Math.max(.001,s).toFixed(4)})`
  if(tr!==t.tr)t.el.style.transform=t.tr=tr
  const o=clamp(t.o,0,1).toFixed(2); if(o!==t.op)t.el.style.opacity=t.op=o
  const off=o<=.01; if(off!==t.off){t.off=off;t.el.classList.toggle('off',off)}
  if(t.z!==t.zz)t.el.style.zIndex=t.zz=t.z
  const cp=t.cut>.002?`inset(${(t.cut*100).toFixed(2)}% 0 0 0)`:'none'; if(cp!==t.cp)t.el.style.clipPath=t.cp=cp
}
const tilt={x:0,y:0,tx:0,ty:0}
let vis=true
function tick(now){
  if(!run)return
  const dt=Math.min(.034,(now-last)/1000||.016);last=now
  let busy=false
  const all=mode===''
  if(ready){
    if(all){
      const settled=tiles.every(t=>t.locked); const g=settled&&!paused&&!open?1:0
      flow+=(g-flow)*(1-Math.exp(-dt*(g?1.6:9)))
      cols.forEach(c=>{const pu=c.push*(1-Math.exp(-dt*9));c.push-=pu;if(settled&&!open)c.phase+=c.dir*(c.speed*flow*dt+scrollPush*(c.speed/20)*dt)+pu})
      busy=true
    }
    scrollPush*=Math.exp(-dt*5)
    for(const t of tiles){
      if(t.locked){
        if(all){t.y=slotY(t)+t.col.h/2;const c=t.col,need=c.top?clamp((c.top-(t.y-c.h/2))/c.h,0,1):0;t.cut+=(need-t.cut)*(t.clipOn?1:1-Math.exp(-dt*14));if(Math.abs(need-t.cut)<.004)t.clipOn=true}
      }else{
        busy=true;t.clipOn=false
        if(t.cut>.002)t.cut*=Math.exp(-dt*16);else t.cut=0
        if(t.delay>0){t.delay-=dt}else{const n=Math.max(1,Math.round(dt/.008));for(let i=0;i<n;i++)spring(t,dt/n)
          if(done(t)){t.x=t.t.x;t.y=t.t.y;t.w=t.t.w;t.o=t.t.o;t.r=0;t.vx=t.vy=t.vw=t.vo=t.vr=0;t.locked=true
            if(all){t.o=1;setBase(t,t.col.w);if(!t.vis&&t.col.top&&t.y<t.col.top)t.cut=1,t.clipOn=true}else if(t.o)setBase(t,t.w)}}
      }
      draw(t)
    }
  }
  if(HOVER&&!RM){tilt.x+=(tilt.tx-tilt.x)*(1-Math.exp(-dt*6));tilt.y+=(tilt.ty-tilt.y)*(1-Math.exp(-dt*6))
    if(Math.abs(tilt.tx-tilt.x)+Math.abs(tilt.ty-tilt.y)>.002){busy=true;layer.style.transform=`perspective(1500px) rotateX(${(-tilt.y*1.5).toFixed(3)}deg) rotateY(${(tilt.x*1.9).toFixed(3)}deg) scale(1.012)`}}
  if(dots(now))busy=true
  if(busy&&vis&&!document.hidden)requestAnimationFrame(tick);else run=false
}
function wake(){if(!run&&!RM&&vis){run=true;last=performance.now();requestAnimationFrame(tick)}}
function snap(){tiles.forEach(t=>{Object.assign(t,t.t);t.locked=true;t.cut=0
  if(mode===''){t.o=1;setBase(t,t.col.w);const c=t.col;if(c.top)t.cut=clamp((c.top-(t.y-c.h/2))/c.h,0,1)}else if(t.o)setBase(t,t.w)
  draw(t)})}

/* ---- square dots: ripple from the tap, and a small swell under the cursor ---- */
const cv=$('.dots',wall), cx=cv.getContext('2d'); let ripples=[], ptr={x:-999,y:-999,a:0,on:false}, dirty=false
function sizeCanvas(){const d=Math.min(2,devicePixelRatio||1);cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0)}
function dots(now){
  ripples=ripples.filter(r=>now-r.t<1150); ptr.a+=((ptr.on?1:0)-ptr.a)*.12
  const live=ripples.length||(ptr.a>.02)
  if(!live&&!dirty)return false
  cx.clearRect(0,0,W,H);dirty=!!live;if(!live)return false
  const p=pitch(), far=Math.hypot(W,H), bd=Math.min(130,W*.24)
  for(let y=0;y<H+p;y+=p)for(let x=0;x<W+p;x+=p){
    let a=0,g=0
    for(const r of ripples){const q=(now-r.t)/1150,e=1-Math.pow(1-q,2.2),d=(Math.hypot(x-r.x,y-r.y)-e*far)/bd;if(d>-2.4&&d<1.2){const v=Math.exp(-d*d*(d>0?5:1.4))*(1-q*q);if(v>a)a=v;if(r.gold&&d>-.35)g=v}}
    if(ptr.a>.02){const d=Math.hypot(x-ptr.x,y-ptr.y)/110;if(d<1){const v=(1-d*d)*(1-d*d)*.42*ptr.a;if(v>a)a=v}}
    if(a<.04)continue
    const s=2+a*p*.4; cx.fillStyle=g>.3?`rgba(240,180,0,${Math.min(1,a*1.6)})`:`rgba(12,13,15,${Math.min(.9,a*1.1)})`
    cx.fillRect(x+1-s/2,y+1-s/2,s,s)
  }
  return true
}
const ripple=(x,y,gold)=>{if(!RM){ripples.push({x,y,gold,t:performance.now()});if(ripples.length>3)ripples.shift()}}
const sweep=()=>{if(!RM&&M)M.animate(sweepEl,{transform:['translateX(-160%) skewX(-16deg)','translateX(420%) skewX(-16deg)']},{duration:1.15,ease:[.4,0,.25,1]})}

/* ---- choosing a name ---- */
const EASE=[.22,1,.36,1], POP={type:'spring',visualDuration:.42,bounce:.18}
function rollName(name){
  $$('.set',whoName).slice(0,-1).forEach(e=>e.remove())
  const old=$('.set',whoName)
  whoName.setAttribute('aria-label',name)
  const s=document.createElement('span');s.className='set';s.setAttribute('aria-hidden','true');s.innerHTML=[...name].map(l=>`<i>${l}</i>`).join('');whoName.append(s)
  if(RM||!M){old&&old.remove();return}
  if(old)M.animate($$('i',old),{y:'-125%'},{duration:.24,ease:[.5,0,.8,.4],delay:M.stagger(.012)}).then(()=>old.remove())
  M.animate($$('i',s),{y:['125%','0%'],rotate:[8,0]},{type:'spring',visualDuration:.46,bounce:.22,delay:M.stagger(.028,{startDelay:old?.05:0})})
}
function select(id,from){
  if(from){const r=wall.getBoundingClientRect();origin.x=from.x-r.left;origin.y=clamp(from.y-r.top,0,H)}else{origin.x=W/2;origin.y=H}
  const prev=mode; if(prev===id&&prev!==null)return
  mode=id
  const b=by[id]
  who.hidden=!b;allBtn.hidden=!b
  hole.inert=!!b
  if(b){
    toBarber(id);rollName(b.name);whoRole.textContent=b.role
    whoBook.textContent='Book '+b.name;whoBook.href=b.book;whoIg.href=b.instagram;whoIg.setAttribute('aria-label',b.name+' on Instagram')
    if(!RM&&M){M.animate(hole,{opacity:0,y:-24},{duration:.16});if(!prev)M.animate([whoRole,whoAct],{opacity:[0,1],y:[26,0]},{...POP,delay:M.stagger(.06,{startDelay:.1})});else M.animate(whoBook,{scale:[.95,1]},POP)}
    else hole.style.opacity=0
  }else{
    toAll(prev===null)
    $$('.set',whoName).forEach(e=>e.remove())
    if(!RM&&M&&prev!==null)M.animate(hole,{opacity:1,y:0},{duration:.4,delay:.12,ease:EASE});else hole.style.opacity=1
  }
  mark(id)
  if(!ready)return
  if(RM)snap();else{ripple(origin.x,origin.y,!!b);if(prev!==null)sweep();wake()}
}

/* ---- name bar ---- */
const bar=$('.bar'), ind=$('.ind',bar)
const btns=[{id:'',name:'Everyone'},...AD.barbers].map(b=>{const e=document.createElement('button');e.type='button';e.dataset.b=b.id;e.innerHTML=`<span>${b.name}</span>`;e.setAttribute('aria-pressed','false');bar.append(e);return e})
let marked=null
function mark(id){
  marked=id
  btns.forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.b===id)))
  const e=btns.find(e=>e.dataset.b===id), x=e?e.offsetLeft:0, y=e?e.offsetTop:0, show=!!(e&&e.offsetWidth)
  const was=ind.dataset.on==='1';ind.dataset.on=show?'1':'0'
  if(RM||!M||(!was&&show&&!ind.dataset.on0)){ind.style.transform=`translate(${x}px,${y}px)`;ind.style.opacity=show?1:0;ind.dataset.on0=1;return}
  if(!show){M.animate(ind,{opacity:0},{duration:.15});return}
  if(!was)M.animate(ind,{x,y},{duration:0}); else M.animate(ind,{x,y},{type:'spring',visualDuration:.32,bounce:.2})
  M.animate(ind,{opacity:1},{duration:.12})
}
const wallHere=()=>wall.getBoundingClientRect().bottom>innerHeight*.4
const setHash=id=>{try{history.replaceState(null,'',id?'#'+id:location.pathname+location.search)}catch{}}
bar.addEventListener('click',e=>{
  const n=e.target.closest('button');if(!n)return
  const id=n.dataset.b,r=n.getBoundingClientRect(),pt=e.detail?{x:e.clientX,y:e.clientY}:{x:r.left+r.width/2,y:r.top}
  if(id===''||wallHere()){const go=id===mode?'':id;select(go,pt);setHash(go);if(scrollY>4)scrollTo({top:0,behavior:RM||scrollY>innerHeight*2?'instant':'smooth'})}
  else{mark(id);setHash(id);goSection(id)}
})
allBtn.addEventListener('click',e=>{select('',{x:e.clientX||W-40,y:e.clientY||30});setHash('');btns[0].offsetWidth?btns[0].focus({preventScroll:true}):$('.tile:not(.off)').focus({preventScroll:true})})
function goSection(id){
  const s=$('#cuts-'+id), y=s.getBoundingClientRect().top+scrollY, d=y-scrollY, near=innerHeight*1.1
  if(RM){scrollTo({top:y,behavior:'instant'});return}
  if(Math.abs(d)>near*1.6)scrollTo({top:y-Math.sign(d)*near,behavior:'instant'})
  requestAnimationFrame(()=>scrollTo({top:y,behavior:'smooth'}))
}

/* ---- pointer, hover, focus on the wall ---- */
if(HOVER){
  wall.addEventListener('pointermove',e=>{const r=wall.getBoundingClientRect();ptr.x=e.clientX-r.left;ptr.y=e.clientY-r.top;ptr.on=true;tilt.tx=ptr.x/W*2-1;tilt.ty=ptr.y/H*2-1;wake()},{passive:true})
  wall.addEventListener('pointerleave',()=>{ptr.on=false;tilt.tx=tilt.ty=0;paused=false;btns.forEach(b=>b.classList.remove('hint'));wake()})
  layer.addEventListener('pointerover',e=>{const t=e.target.closest('.tile');paused=!!t;btns.forEach(b=>b.classList.toggle('hint',!!t&&b.dataset.b===tileOf[t.dataset.cut].b))})
  layer.addEventListener('pointerout',e=>{if(!e.relatedTarget||!e.relatedTarget.closest?.('.tile'))paused=false})
}
layer.addEventListener('focusin',e=>{const t=tileOf[e.target.dataset.cut];if(open||!t||!e.target.matches(':focus-visible'))return;paused=true;show(t);wake()})
layer.addEventListener('focusout',()=>{paused=false})
function show(t,now){ // bring a drifting tile fully into its column
  if(mode!=='')return
  const c=t.col,y=slotY(t),lo=c.top+gap/2,hi=H-c.h-gap/2,d=y<lo?lo-y:y>hi?Math.max(lo,hi)-y:0
  c.push=0;if(!d)return
  if(now||RM){c.phase+=d;c.list.forEach(id=>{const q=tileOf[id];if(q.locked){q.y=slotY(q)+c.h/2;q.cut=c.top?clamp((c.top-(q.y-c.h/2))/c.h,0,1):0;draw(q)}})}else c.push=d
}
/* a tile leans toward the cursor */
function lean(rootEl){if(!HOVER||RM||!M)return
  let cur,rq
  rootEl.addEventListener('pointermove',e=>{const c=e.target.closest('.cut');if(cur&&cur!==c)flat(cur);cur=c;if(!c||rq)return
    rq=requestAnimationFrame(()=>{rq=0;if(cur!==c)return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5
      M.animate($('.pic',c),{transformPerspective:700,rotateX:-y*9,rotateY:x*11,scale:1.035},{type:'spring',visualDuration:.25,bounce:.1})})},{passive:true})
  rootEl.addEventListener('pointerleave',()=>{if(cur)flat(cur);cur=null})
  const flat=c=>M.animate($('.pic',c),{rotateX:0,rotateY:0,scale:1},{type:'spring',visualDuration:.4,bounce:.25})
}
lean(layer)
layer.addEventListener('click',e=>{const t=e.target.closest('.tile');if(t)openCut(t.dataset.cut,id=>tileOf[id].el,true)})

/* ================= a section per barber ================= */
const fig=c=>`<figure><button type="button" class="cut" data-cut="${c.id}" aria-label="Open ${c.label}, cut by ${cutInfo[c.id].b.name}"><span class="pic"><img src="${src(c.id)}" width="720" height="960" loading="lazy" decoding="async" alt="${alt(cutInfo[c.id])}" draggable="false"></span></button><figcaption>${c.label}</figcaption></figure>`
const secs=$('#sections')
secs.innerHTML=AD.barbers.map(b=>{
  const lead=LEAD[b.id]||0, L=b.cuts[lead], rest=b.cuts.filter(c=>c!==L), h=`<h2 id="h-${b.id}">${b.name}</h2>`
  const meta=`<div class="meta"><p>${b.role}</p><a class="book" href="${b.book}" target="_blank" rel="noopener">Book ${b.name}</a><a class="ig" href="${b.instagram}" target="_blank" rel="noopener" aria-label="${b.name} on Instagram">Instagram</a></div>`
  const all=b.cuts.map(fig).join(''), leadFirst=fig(L)+rest.map(fig).join('')
  const T={
    angel:`<div class="in split">${h}${meta}</div><div class="g edge">${all}</div>`,
    cleo:`<div class="pin">${h}${meta}<div class="track">${all}</div></div>`,
    miguel:`<div class="g edge"><div class="head in">${h}${meta}</div>${leadFirst}</div>`,
    nil:`<div class="g edge"><div class="head in">${h}${meta}</div>${leadFirst}</div>`,
    elias:`<div class="g">${all}</div><div class="in split">${h}${meta}</div>`,
    kay:`<div class="g in"><div class="head">${h}${meta}</div><div class="stack">${all}</div></div>`,
    william:`<div class="tube" aria-hidden="true"></div><div class="in">${h}</div><div class="g edge">${fig(rest[0]||L)}${leadFirst.slice(0,fig(L).length)}${rest[1]?fig(rest[1]):''}</div><div class="in">${meta}</div>`,
    john:`<div class="row edge">${b.cuts.slice(0,2).map(fig).join('')}${h}</div><div class="row edge">${meta}${b.cuts.slice(2).map(fig).join('')}</div>`
  }
  return `<section class="sec s-${b.id}" id="cuts-${b.id}" aria-labelledby="h-${b.id}">${T[b.id]||T.angel}</section>`
}).join('')
$$('.sec').forEach(s=>{lean(s);s.addEventListener('click',e=>{const c=e.target.closest('.cut');if(c)openCut(c.dataset.cut,id=>$(`[data-cut="${id}"]`,s))})})

/* scroll-linked: each barber moves differently, everything rests untransformed */
function scrubs(){
  if(RM||!M)return
  const lin={ease:'linear'}, ph=innerWidth<600
  const sc=(els,tr,target,offset,o)=>{[].concat(els).forEach(el=>M.scroll(M.animate(el,{transform:tr,...o},lin),{target,offset}))}
  const F=id=>$$(`#cuts-${id} figure`), S=id=>$('#cuts-'+id), IN=['start end','center center']
  { // Angel: a stack in the middle that slides apart
    const g=$('#cuts-angel .g'); F('angel').forEach((f,i)=>{const n=ph?2:4,cx=(n-1)/2-(i%n);sc(f,[`translate(${cx*92}%,${ph&&i>1?-70:ph?20:14}%) rotate(${(i-1.5)*5}deg) scale(.86)`,'translate(0%,0%) rotate(0deg) scale(1)'],g,['start end',ph?'center center':'end end'])})
  }
  { // Cleo: pinned, the row runs sideways
    const s=S('cleo'),tr=$('.track',s); cleo=()=>Math.max(0,tr.scrollWidth-innerWidth); const d=cleo(),st=Math.round(innerWidth*(ph?.86:.72))
    sc(tr,[`translateX(${st}px)`,`translateX(${-d}px)`],s,['start start','end end'])
    tr.addEventListener('focusin',e=>{if(!e.target.matches(':focus-visible'))return;const f=e.target.closest('figure'),p=clamp((f.offsetLeft-innerWidth*.1+st)/(d+st),0,1);$('.pin',s).scrollLeft=0;scrollTo({top:s.offsetTop+p*(s.offsetHeight-innerHeight),behavior:'smooth'})})
  }
  F('miguel').forEach((f,i)=>sc(f,[`translateY(${[90,240,-60][i]*(ph?.45:1)}px)`,`translateY(${[-70,-90,60][i]*(ph?.35:1)}px)`],S('miguel'),['start end','end start'])) // three speeds
  { // Nil: photos open like shutters
    F('nil').forEach((f,i)=>{const p=$('.cut',f);M.scroll(M.animate(p,{clipPath:[i%2?'inset(0% 0% 84% 0%)':'inset(0% 42% 0% 42%)','inset(0% 0% 0% 0%)']},lin),{target:p,offset:['start end',ph?'center center':'end end']})})
  }
  F('elias').forEach((f,i)=>{f.style.transformOrigin=i%2?'100% 50%':'0% 50%';sc(f,[`rotateY(${i%2?-82:82}deg)`,'rotateY(0deg)'],f,['start 95%',ph?'center 55%':'center 48%'])}) // cabinet doors
  { // Kay: prints stack, the one below sinks back
    const f=F('kay');f.slice(0,-1).forEach((x,i)=>sc($('.cut',x),['scale(1) rotate(0deg)',`scale(.9) rotate(${i%2?2.5:-2.5}deg)`],f[i+1],['start end','start 10%']))
  }
  { // William: the middle photo shrinks into place, the sides slide in
    const f=F('william'),g=$('#cuts-william .g');sc(f[1],[`scale(${ph?1.25:1.5}) translateY(8%)`,'scale(1) translateY(0%)'],g,IN);if(!ph)f[1].style.zIndex=2
    f[1].style.transformOrigin='50% 0%';sc(f[0],['translateX(-90%)','translateX(0%)'],g,IN);sc(f[2],['translateX(90%)','translateX(0%)'],g,IN)
    M.inView('.tube',t=>{M.animate(t,{opacity:[.15,1,.25,1,.6,1]},{duration:.9,times:[0,.12,.2,.42,.5,.62],ease:'linear'})},{amount:'some'})
  }
  $$('#cuts-john .row').forEach((r,i)=>$$('figure',r).forEach(f=>sc(f,[`translateX(${i?46:-46}vw)`,'translateX(0vw)'],r,['start end',ph?'start 35%':'center 55%']))) // two rows pass each other
  sc($('.floor-pic img'),['scale(1.22) translateY(-5%)','scale(1.02) translateY(2%)'],$('.floor'),['start end','end end'])
  // names roll up once
  $$('.sec h2').forEach(h=>{const t=h.textContent;h.setAttribute('aria-label',t);h.innerHTML=`<span aria-hidden="true" style="display:inline-block">${[...t].map(l=>`<i style="display:inline-block;font-style:normal">${l}</i>`).join('')}</span>`
    M.inView(h,()=>{M.animate($$('i',h),{y:['55%','0%'],scaleY:[.2,1]},{type:'spring',visualDuration:.55,bounce:.25,delay:M.stagger(.035)})},{amount:.2})})
  $$('.sec h2 i').forEach(i=>i.style.transformOrigin='50% 100%')
}
let cleo=()=>0

/* ================= one cut, large ================= */
const lb=$('.lb'), frame=$('.lb-frame'), track=$('.lb-track'), lbg=$('.lb-bg'), info=$('.lb-info'), xBtn=$('.lb-x')
let L=null
const setT=(f)=>{frame.style.transform=f}
function fromRect(el){const p=$('.pic',el).getBoundingClientRect(),f=frameBox();return{x:p.left-f.left,y:p.top-f.top,s:p.width/f.width,on:p.bottom>0&&p.top<innerHeight&&p.right>0&&p.left<innerWidth&&p.width>8}}
function frameBox(){const t=frame.style.transform;frame.style.transform='none';const r=frame.getBoundingClientRect();frame.style.transform=t;return r}
function openCut(id,getEl,inWall){
  if(L)return
  const c=cutInfo[id],b=c.b,el=getEl(id)
  L={b,i:c.i,getEl,inWall,back:document.activeElement&&document.activeElement!==document.body?document.activeElement:el,x:0};open=true
  if(M)M.animate($('.pic',el),{rotateX:0,rotateY:0,scale:1},{duration:0})
  track.innerHTML=b.cuts.map(q=>`<img src="${src(q.id)}" width="720" height="960" alt="${alt(cutInfo[q.id])}" draggable="false">`).join('')
  const a=$('.book',lb);a.href=b.book;a.textContent='Book '+b.name
  const vp=fromRectSafe(el);lb.showModal();const r=conv(vp)
  words();slide(0,true);el.classList.add('gone');L.gone=el
  if(!RM&&M){
    L.v={x:r.x,y:r.y,s:r.s};fly({x:0,y:0,s:1},{type:'spring',visualDuration:.42,bounce:.14})
    M.animate(lbg,{opacity:[0,1]},{duration:.28,ease:'easeOut'})
    M.animate([...info.children,xBtn],{opacity:[0,1],y:[22,0]},{...POP,delay:M.stagger(.04,{startDelay:.14})})
  }else{setT('none');lbg.style.opacity=1}
  xBtn.focus({preventScroll:true})
  try{history.pushState({cut:1},'')}catch{} // so the phone's Back button closes the photo, not the page
}
const fromRectSafe=el=>$('.pic',el).getBoundingClientRect()
const conv=p=>{const f=frameBox();return{x:p.left-f.left,y:p.top-f.top,s:p.width/f.width}}
let flying
function fly(to,opt){flying&&flying.stop();const a={...L.v},v=L.v;setT(`translate(${a.x}px,${a.y}px) scale(${a.s})`)
  flying=M.animate(0,1,{...opt,onUpdate:p=>{v.x=a.x+(to.x-a.x)*p;v.y=a.y+(to.y-a.y)*p;v.s=a.s+(to.s-a.s)*p;setT(`translate(${v.x}px,${v.y}px) scale(${v.s})`)}});return flying}
function words(){const c=L.b.cuts[L.i];$('.lb-label').textContent=c.label;$('.lb-by').textContent=`Cut by ${L.b.name}, ${L.b.role}`;$('.lb-prev').disabled=$('.lb-next').disabled=false}
let sliding
function slide(v0,now){const w=frame.offsetWidth,to=-L.i*w;sliding&&sliding.stop()
  if(now||RM||!M){L.x=to;track.style.transform=`translateX(${to}px)`;return}
  sliding=M.animate(L.x,to,{type:'spring',visualDuration:.36,bounce:.12,velocity:v0||0,onUpdate:x=>{L.x=x;track.style.transform=`translateX(${x}px)`}})}
function go(d,v){if(!L||L.closing)return
  const n=L.b.cuts.length;let i=L.i+d;const wrap=i<0||i>=n;i=(i+n)%n;L.i=i
  L.gone&&L.gone.classList.remove('gone');const el=L.getEl(L.b.cuts[i].id);if(L.inWall)show(tileOf[L.b.cuts[i].id],true);el.classList.add('gone');L.gone=el
  words();slide(wrap?0:v);if(!RM&&M)M.animate($('.lb-label'),{opacity:[0,1],x:[d*18,0]},{duration:.24,ease:EASE})}
async function close(e,fromBack){
  if(!L||L.closing)return;L.closing=true
  if(!fromBack&&history.state?.cut)history.back()
  const el=L.gone;sliding&&sliding.complete()
  if(!RM&&M){
    const p=fromRectSafe(el),seen=p.bottom>0&&p.top<innerHeight&&p.right>0&&p.left<innerWidth&&p.width>8
    M.animate(lbg,{opacity:0},{duration:.26});M.animate([...info.children,xBtn],{opacity:0},{duration:.12})
    if(seen)await fly(conv(p),{type:'spring',visualDuration:.34,bounce:0});else await M.animate(frame,{opacity:[1,0]},{duration:.2})
    frame.style.opacity=''
  }
  const back=L.inWall||el.isConnected?el:L.back
  el.classList.remove('gone');lb.close();setT('none');L=null;open=false;paused=false;back.focus({preventScroll:true});wake()
}
lb.addEventListener('cancel',e=>{e.preventDefault();close()})
addEventListener('popstate',e=>{if(L&&!e.state?.cut)close(null,true)})
lb.addEventListener('wheel',e=>e.preventDefault(),{passive:false})
lbg.addEventListener('click',close);xBtn.addEventListener('click',close)
$('.lb-prev').addEventListener('click',()=>go(-1));$('.lb-next').addEventListener('click',()=>go(1))
lb.addEventListener('keydown',e=>{
  if(e.key=='ArrowRight'){e.preventDefault();go(1)} else if(e.key=='ArrowLeft'){e.preventDefault();go(-1)}
  else if(e.key=='Tab'){const f=$$('a,button',lb),i=f.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&i==f.length-1){e.preventDefault();f[0].focus()}}
})
{ // drag sideways for the next cut, down to put it back
  let d=null
  frame.addEventListener('pointerdown',e=>{if(!L||L.closing||!e.isPrimary)return;frame.setPointerCapture(e.pointerId);sliding&&sliding.stop();d={x:e.clientX,y:e.clientY,x0:L.x,ax:null,lx:e.clientX,lt:e.timeStamp,v:0}})
  frame.addEventListener('pointermove',e=>{if(!d||!L)return;const dx=e.clientX-d.x,dy=e.clientY-d.y
    if(!d.ax){if(Math.hypot(dx,dy)<6)return;d.ax=Math.abs(dx)>Math.abs(dy)?'x':'y'}
    const dt=e.timeStamp-d.lt;if(dt>0){d.v=((d.ax=='x'?e.clientX:e.clientY)-d.lx)/dt*1000;d.lx=d.ax=='x'?e.clientX:e.clientY;d.lt=e.timeStamp}
    if(d.ax=='x'){const w=frame.offsetWidth,min=-(L.b.cuts.length-1)*w;let x=d.x0+dx;if(x>0)x*=.35;if(x<min)x=min+(x-min)*.35;L.x=x;track.style.transform=`translateX(${x}px)`}
    else if(!RM){flying&&flying.stop();const y=dy>0?dy:dy*.25,s=1-clamp(y/1400,0,.3);L.v={x:dx*.5+frame.offsetWidth*(1-s)/2,y,s};setT(`translate(${L.v.x}px,${y}px) scale(${s})`);lbg.style.opacity=1-clamp(y/500,0,.7)}
    else L.dy=dy})
  const up=e=>{if(!d||!L){d=null;return}const q=d;d=null;const dx=e.clientX-q.x,dy=e.clientY-q.y
    if(q.ax=='x'){const w=frame.offsetWidth,n=L.b.cuts.length;const dir=dx<-w*.22||q.v<-450?1:dx>w*.22||q.v>450?-1:0
      if(dir&&L.i+dir>=0&&L.i+dir<n)go(dir,q.v);else slide(q.v)}
    else if(q.ax=='y'){if(dy>110||q.v>650)close();else if(!RM&&M){fly({x:0,y:0,s:1},{type:'spring',visualDuration:.35,bounce:.2});M.animate(lbg,{opacity:1},{duration:.2})}}
    else slide(0)}
  frame.addEventListener('pointerup',up);frame.addEventListener('pointercancel',up)
}

/* ================= start ================= */
const fits=()=>{R.l1=ratio('a cut.');R.l2=ratio('Book the barber.');AD.barbers.forEach(b=>{R[b.id]=ratio(b.name);$('#cuts-'+b.id).style.setProperty('--k',(R[b.id]*1.02).toFixed(3))})}
const fonts=()=>Promise.race([Promise.all(['800 expanded 100px "Mona Sans"','500 17px "Mona Sans"'].map(f=>document.fonts.load(f))).then(()=>document.fonts.ready).catch(()=>{}),new Promise(r=>setTimeout(r,1500))])
const hashId=()=>{const h=location.hash.slice(1).toLowerCase().replace(/^cuts-/,'');return Object.hasOwn(by,h)?h:''}
let lw=0,lh=0
function relayout(){const w=wall.clientWidth,h=wall.clientHeight;if(w===lw&&Math.abs(h-lh)<4)return;lw=w;lh=h;layout()
  const m=mode;if(m===null)return;if(m)toBarber(m);else toAll(false);tiles.forEach(t=>t.delay=0);snapNext(m)}
function snapNext(m){tiles.forEach(t=>{t.vx=t.vy=t.vw=t.vo=0});snap();if(m)tiles.forEach(t=>t.locked=true);mark(marked);wake()}

fonts().then(async()=>{
  fits();lw=wall.clientWidth;lh=wall.clientHeight;layout()
  const imgs=tiles.map(t=>$('img',t.el).decode().catch(()=>{}))
  await Promise.race([Promise.all(imgs),new Promise(r=>setTimeout(r,1600))])
  const first=hashId()
  // the deck: every photo starts in one pile and is dealt out
  const px=small?W*.5:W*.5, py=H*.98
  select(first,{x:px,y:py+wall.getBoundingClientRect().top})
  if(RM)snap()
  else{
    tiles.forEach((t,i)=>{const w=small?W*.34:W*.15;t.x=px+Math.sin(i*7)*6;t.y=py+w*.75;t.w=w;t.o=t.t.o;t.r=Math.sin(i*2.3)*16;setBase(t,first?Math.max(w,t.t.w):t.col.w)})
    const q=first?tiles.filter(t=>t.t.o):order.map(id=>tileOf[id]).filter(t=>t.t.o).sort((a,b)=>(a.t.y-b.t.y)+(a.t.x-b.t.x)*.35)
    q.forEach((t,i)=>{t.delay=.05+i*.03;t.z=1});tiles.forEach(t=>{if(!t.t.o){t.o=0;t.w=4}})
    if(!first)setTimeout(sweep,1250)
    if(M&&!first)M.animate($$('.hole h1 span'),{y:[40,0],opacity:[.001,1]},{type:'spring',visualDuration:.5,bounce:.12,delay:M.stagger(.07)})
  }
  ready=true;if(RM)snap();tiles.forEach(draw);wake();scrubs()
  root.classList.add('ready')
})
new IntersectionObserver(e=>{vis=e[0].isIntersecting;if(vis)wake()}).observe(wall)
document.addEventListener('visibilitychange',wake)
let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(L)slide(0,true);relayout()},140)})
addEventListener('hashchange',()=>{const id=hashId();if(id||location.hash===''||location.hash==='#wall'){select(id);scrollTo({top:0,behavior:'instant'})}})
/* scrolling nudges the columns; the bar follows the section in view */
let sy=scrollY;addEventListener('scroll',()=>{const d=scrollY-sy;sy=scrollY;if(vis&&!RM){scrollPush=clamp(scrollPush+d*2.2,-420,420);wake()}
  if(open)return
  let id=mode||'';if(!wallHere()){id=null;for(const s of $$('.sec')){const r=s.getBoundingClientRect();if(r.top<innerHeight*.5&&r.bottom>innerHeight*.5){id=s.id.slice(5);break}}}
  if(id!==marked&&ready)mark(id)},{passive:true})
})()
