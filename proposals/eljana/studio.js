(()=>{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)], M=window.Motion
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches, EASE=[.22,1,.36,1], root=document.documentElement
const BASE='../../mockups/eljana/img/', img=p=>(window.IMGMAP&&IMGMAP[p])||p

/* ---- the same small mosaic as the sample page, see-through so it works on any colour ---- */
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
{const s=32,c=document.createElement('canvas');c.width=c.height=s*12;const x=c.getContext('2d')
  for(let i=0;i<12;i++)for(let j=0;j<12;j++){const d=hash(i+3,j+9)-.5;x.fillStyle='rgba(0,20,28,.09)';x.fillRect(i*s,j*s,s,s);x.clearRect(i*s+1,j*s+1,s-2,s-2);x.fillStyle=d>0?`rgba(255,255,255,${d*.16})`:`rgba(0,20,28,${-d*.13})`;x.fillRect(i*s+1,j*s+1,s-2,s-2)}
  root.style.setProperty('--fx',`url(${c.toDataURL()})`)
  const g=document.createElement('canvas');g.width=g.height=256;const y=g.getContext('2d');for(let i=0;i<1500;i++){y.fillStyle=hash(i,7)>.5?'rgba(20,10,4,.1)':'rgba(255,240,225,.12)';const q=1+hash(i,4)*2;y.fillRect(hash(i,1)*256,hash(2,i)*256,q,q)}
  root.style.setProperty('--grit',`url(${g.toDataURL()})`)}
/* one tile = --t; blocks and section ends land on the grout lines */
function grid(){
  const W=root.clientWidth,n=innerWidth<=700?30:innerWidth<=1180?40:60,t=n===60?Math.min(W/60,32):W/n
  const set=(e,k,v)=>{v=v.toFixed(2)+'px';if(e.style.getPropertyValue(k)!==v)e.style.setProperty(k,v)},cur=(e,k)=>parseFloat(e.style.getPropertyValue(k))||0
  const up=v=>{const k=v/t;return Math.abs(k-Math.round(k))*t<.3?0:(Math.ceil(k)-k)*t},top=e=>e.getBoundingClientRect().top
  set(root,'--t',t);set(root,'--bx',(W-n*t)/2)
  if(n>30)set(root,'--ph',Math.max(20,Math.min(n===60?30:34,Math.floor((innerHeight-t*4)/t)))*t);else root.style.removeProperty('--ph')
  const st=$('.studio');if(n===40){const i=$('.intro');set(i,'--sn',up(top($('.controls'))-top(st)-cur(i,'--sn')))}
  const c=$('.controls');c.style.minHeight='';if(n>30)c.style.minHeight=Math.ceil(c.offsetHeight/t-.02)*t+'px'
  for(const [s,e,a] of[['.does','.steps','.art'],['.next','.next .cta','.next .cta']]){const x=$(e);set(x,'--sn',up(top($(a))-top($(s))-cur(x,'--sn')))}
  $$('.tiled').forEach(s=>set(s,'--sb',up(s.getBoundingClientRect().height-cur(s,'--sb'))))
}

/* [key, name, field, deep, text on the field, button]: every pair passes 4.5:1 */
const COLOURS=[['pool','Pool blue','#1fa6bf','#06262e','#052a33','#a24930'],['clay','Terracotta','#a24930','#3d170c','#fff','#052a33'],['palm','Palm green','#2c7a3f','#0f331a','#fff','#a24930'],['navy','Navy blue','#1f3f94','#0e2050','#fff','#a24930'],['berry','Magenta','#b8316f','#4a0f2c','#fff','#052a33']]
const PHOTOS=[['pool-day','Pool by day'],['pool-night','Pool at night'],['kubo-night','Poolside pavilion at night'],['sign-day','ELJANA sign'],['hall-night','Function hall']]
const SECS=[['stays','Stays and rates'],['photos','Rooms and grounds'],['parties','Events'],['map','Location']]
const LANG={
  en:{name:'English',head:'Swim till dark',lead:'A private resort with a pool, function hall and garden for family gatherings, celebrations and overnight stays.',btn:'Check availability',stays:'Stay options',day:'Day Stay',dayH:'8 hours',night:'Overnight Stay',nightH:'22 hours, 2 PM to 12 noon',photos:'Rooms and grounds',parties:'Events and celebrations',map:'Location',ask:'Rates on request'},
  tl:{name:'Taglish',head:'Tara ligo tayo',lead:'Private resort na may pool, function hall at garden para sa family gatherings, celebrations at overnight stay.',btn:'Mag-check ng date',stays:'Mga stay option',day:'Day Stay',dayH:'8 hours',night:'Overnight Stay',nightH:'22 hours, 2 PM hanggang 12 noon',photos:'Mga kuwarto at paligid',parties:'Mga event at celebration',map:'Lokasyon',ask:'Magtanong po ng rates'}}
const START=()=>({colour:'pool',photo:'pool-day',lang:'en',head:null,rday:'',rnight:'',secs:{stays:true,photos:true,parties:true,map:true}})
let S=START()

const screen=$('.screen'), headEl=$('.s-head'), headIn=$('#head')
const pop=(el,o={})=>{if(!RM&&M&&el)M.animate(el,{opacity:[.2,1],y:[o.y??10,0]},{duration:.32,ease:EASE})}
const show=el=>{const y=el?el.offsetTop-14:0;if(RM)screen.scrollTop=y;else screen.scrollTo({top:y,behavior:'smooth'})}
const mk=(host,list,fn)=>list.forEach(a=>{const b=document.createElement('button');b.type='button';b.dataset.k=a[0];fn(b,a);host.append(b)})
const press=(host,k)=>$$('button',host).forEach(b=>b.setAttribute('aria-pressed',String(typeof k==='function'?k(b.dataset.k):b.dataset.k===k)))

mk($('#photos'),PHOTOS,(b,[k,n])=>{b.setAttribute('aria-label',n);const i=new Image();i.src=img(`${BASE}${k}.webp`);i.alt='';i.width=120;i.height=90;b.append(i)})
mk($('#colours'),COLOURS,(b,[k,n,c])=>{b.setAttribute('aria-label',n);b.title=n;b.style.setProperty('--s',c)})
mk($('#secs'),SECS,(b,[k,n])=>b.textContent=n)
mk($('#lang'),Object.entries(LANG).map(([k,v])=>[k,v.name]),(b,[k,n])=>b.textContent=n)

const peso=v=>{const n=parseInt(String(v).replace(/\D/g,''),10);return n>0?'₱'+Math.min(n,999999).toLocaleString('en-PH'):''}
const headline=()=>(S.head??'').trim()||LANG[S.lang].head
/* the headline is laid in letter tiles: short words get big tiles, four across; anything longer gets eight, or ten edge to edge when a word needs it */
let laid=''
function lay(){
  const text=headline(),words=[...text.toUpperCase().normalize('NFC').split(/\s+/)].filter(Boolean),g=screen.clientWidth/10
  const big=words.length<=3&&words.every(w=>[...w].length<=4)&&$('.s-hero').clientHeight>g*(words.length*2+1.2),n=big?4:words.some(w=>[...w].length>8)?10:8,rows=[]
  if(big)words.forEach(w=>rows.push([...w]));else{let r=[];for(const w of words){let q=[...w];if(r.length&&r.length+1+q.length>n){rows.push(r);r=[]}else if(r.length)r.push(' ');while(q.length>n){rows.push(q.slice(0,n));q=q.slice(n)}r.push(...q)}if(r.length)rows.push(r)}
  const key=n+rows.map(r=>r.join('')).join('/');if(key===laid)return;const prev=headEl.children.length;laid=key
  headEl.setAttribute('aria-label',text);headEl.style.setProperty('--n',n);headEl.classList.toggle('wide',n===10);headEl.replaceChildren(...rows.flatMap((r,y)=>r.map((ch,x)=>{if(ch===' ')return null;const i=document.createElement('i');i.setAttribute('aria-hidden','true');i.textContent=ch;i.style.gridArea=`${y+1}/${x+1}`;return i}).filter(Boolean)))
  if(!RM&&M&&headEl.children.length===prev+1)M.animate(headEl.lastChild,{rotateX:[-90,0]},{duration:.25,ease:EASE})
}

function paintColour(){const c=COLOURS.find(x=>x[0]===S.colour);root.style.setProperty('--c',c[2]);root.style.setProperty('--c-deep',c[3]);root.style.setProperty('--on',c[4]);root.style.setProperty('--btn',c[5]);$('meta[name=theme-color]').content=c[2];press($('#colours'),S.colour)}
let photoJob=0
function paintPhoto(anim){
  const [k,n]=PHOTOS.find(x=>x[0]===S.photo), host=$('.s-hero'), job=++photoJob
  press($('#photos'),k)
  const next=new Image();next.className='ph';next.alt=n;next.src=img(`${BASE}${k}.webp`)
  next.decode().catch(()=>{}).then(()=>{
    if(job!==photoJob)return
    const old=$$('.ph',host);host.insertBefore(next,headEl)
    const done=()=>old.forEach(o=>o.remove())
    if(anim&&!RM&&M){M.animate(next,{clipPath:['inset(0 0 0 100%)','inset(0 0 0 0%)'],scale:[1.12,1]},{duration:.6,ease:[.65,0,.35,1]}).then(done)}else done()
  })
}
function paintText(anim){
  const t=LANG[S.lang];lay();headIn.placeholder=t.head
  $('.s-lead').textContent=t.lead;$('.s-btn').textContent=t.btn
  $$('[data-t]').forEach(e=>e.textContent=t[e.dataset.t])
  press($('#lang'),S.lang);paintRates()
  if(anim)$$('.s-head,.s-lead,.s-btn,.s-sec h3',screen).forEach((e,i)=>{if(!RM&&M)M.animate(e,{opacity:[0,1],x:[-14,0]},{duration:.3,delay:i*.03,ease:EASE})})
}
function paintRates(){for(const k of['day','night']){const e=$(`[data-rate=${k}]`),v=peso(S['r'+k]);e.textContent=v||LANG[S.lang].ask;e.classList.toggle('ask-us',!v)}}
function paintSecs(){SECS.forEach(([k])=>{$(`[data-sec=${k}]`).hidden=!S.secs[k]});press($('#secs'),k=>S.secs[k])}
function all(){paintColour();paintPhoto();paintText();paintSecs();headIn.value=S.head??'';$('#rday').value=S.rday;$('#rnight').value=S.rnight}

$('#photos').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.dataset.k===S.photo)return;S.photo=b.dataset.k;show();paintPhoto(true)})
let vt
$('#colours').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.dataset.k===S.colour)return;S.colour=b.dataset.k
  if(RM||!document.startViewTransition){paintColour();return}
  const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,far=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))
  vt&&vt.skipTransition();vt=document.startViewTransition(paintColour)
  vt.ready.then(()=>root.animate({clipPath:[`circle(0 at ${x}px ${y}px)`,`circle(${far}px at ${x}px ${y}px)`]},{duration:620,easing:'cubic-bezier(.4,0,.2,1)',pseudoElement:'::view-transition-new(root)'})).catch(()=>{})
  vt.finished.catch(()=>{})
})
headIn.addEventListener('focus',()=>show())
headIn.addEventListener('input',()=>{S.head=headIn.value;lay()})
for(const k of['day','night']){const i=$('#r'+k)
  i.addEventListener('focus',()=>{if(!S.secs.stays){S.secs.stays=true;paintSecs()}show($('[data-sec=stays]'))})
  i.addEventListener('input',()=>{const d=i.value.replace(/\D/g,'').slice(0,6),v=d?Number(d).toLocaleString('en-PH'):'';i.value=v;S['r'+k]=v;paintRates();pop($(`[data-rate=${k}]`),{y:14})})}
$('#secs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k,el=$(`[data-sec=${k}]`);S.secs[k]=!S.secs[k];b.setAttribute('aria-pressed',String(S.secs[k]))
  if(S.secs[k]){el.hidden=false;show(el);pop(el,{y:30})}
  else{show(el);const hide=()=>{if(!S.secs[k])el.hidden=true;el.style.opacity='';el.style.transform=''};if(RM||!M)hide();else M.animate(el,{opacity:0,x:[0,-60]},{duration:.24,ease:[.5,0,.8,.4]}).then(hide)}})
$('#lang').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.dataset.k===S.lang)return;S.lang=b.dataset.k;show();paintText(true)})
$('.controls').addEventListener('submit',e=>e.preventDefault())
$('#reset').addEventListener('click',()=>{S=START();all();show();$('#fallback').hidden=true;$('#copied').textContent='Then paste them in our Messenger chat.'})

const summary=()=>{const on=SECS.filter(([k])=>S.secs[k]).map(x=>x[1]).join(', ')
  return ['Hi Gid, ito po ang gusto namin para sa website ng Eljana:',`Main photo: ${PHOTOS.find(x=>x[0]===S.photo)[1]}`,`Colour: ${COLOURS.find(x=>x[0]===S.colour)[1]}`,`Headline: ${headline()}`,`Day stay: ${peso(S.rday)||'rates on request'}`,`Overnight: ${peso(S.rnight)||'rates on request'}`,`Sections: ${on||'none yet'}`,`Language: ${LANG[S.lang].name}`].join('\n')}
async function copy(btn){
  const text=summary(),fb=$('#fallback');let ok=false
  try{await navigator.clipboard.writeText(text);ok=true}catch{fb.hidden=false;fb.value=text;fb.focus();fb.select();try{ok=document.execCommand('copy')}catch{}if(ok)fb.hidden=true}
  $('#copied').textContent=ok?'Copied. Paste it in our Messenger chat.':'Press and hold the text below to copy it.'
  if(!ok)fb.scrollIntoView({block:'center'})
  const old=btn.dataset.l||(btn.dataset.l=btn.textContent);btn.textContent=ok?'Copied':'Copy the text below';if(!RM&&M)M.animate(btn,{scale:[1,1.05,1]},{duration:.35})
  clearTimeout(btn._t);btn._t=setTimeout(()=>btn.textContent=old,2200)
}
$('#copy').addEventListener('click',e=>copy(e.currentTarget));$('[data-copy]').addEventListener('click',e=>copy(e.currentTarget))

/* demo calendar: February 2027 starts on a Monday */
$('.calgrid').innerHTML='<i></i>'+Array.from({length:28},(_,i)=>`<i${i+1===13?' class="pick"':''}>${i+1}</i>`).join('')

all();grid()
{const ro=new ResizeObserver(()=>{grid();lay()});[root,screen,...$$('.tiled')].forEach(e=>ro.observe(e));document.fonts?.ready.then(()=>{grid();lay()});addEventListener('resize',()=>{grid();lay()})}
if(!RM&&M){
  M.press('button',el=>{M.animate(el,{scale:.97},{duration:.1});return()=>M.animate(el,{scale:1},{type:'spring',visualDuration:.3,bounce:.3})})
  M.animate('h1',{opacity:[.01,1],y:[34,0]},{type:'spring',visualDuration:.5,bounce:.1})
  M.animate('.phone',{y:[90,0],rotateX:[16,0],opacity:[.01,1]},{type:'spring',visualDuration:.7,bounce:.18,delay:.08})
  M.animate('.controls>*',{opacity:[.01,1],y:[18,0]},{duration:.4,ease:EASE,delay:M.stagger(.05,{startDelay:.2})})
  if(matchMedia('(hover:hover) and (min-width:701px)').matches){const ph=$('.phone');let q;$('.studio').addEventListener('pointermove',e=>{if(q)return;q=requestAnimationFrame(()=>{q=0;const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5;M.animate(ph,{rotateY:x*9,rotateX:-y*5},{type:'spring',visualDuration:.5,bounce:0})})},{passive:true})}
  // the three steps play as a short story each time they come into view
  M.inView('.cal',a=>{const p=$('.pick',a);M.animate($$('i',a),{opacity:[0,1],scale:[.6,1]},{duration:.3,ease:EASE,delay:M.stagger(.014)});M.animate(p,{scale:[1,1.5,1.18]},{duration:.5,delay:.75,ease:EASE})},{amount:.5})
  M.inView('.msg',a=>{const b=$('.bubble',a),t=b.dataset.t||(b.dataset.t=b.textContent);b.style.minHeight=b.offsetHeight+'px';M.animate(0,t.length,{duration:1.7,ease:'linear',onUpdate:v=>b.textContent=t.slice(0,Math.round(v))}).then(()=>b.textContent=t)},{amount:.5})
  M.inView('.reply',a=>{M.animate($$('.bubble',a),{opacity:[0,1],y:[26,0],scale:[.9,1]},{type:'spring',visualDuration:.4,bounce:.3,delay:M.stagger(.6,{startDelay:.2})})},{amount:.5})
  M.inView('.cols li',l=>{M.animate(l,{opacity:[.01,1],x:[-22,0]},{duration:.4,ease:EASE})},{amount:.4})
  M.scroll(M.animate('.why-pic img',{y:['-5%','5%']},{ease:'linear'}),{target:$('.why'),offset:['start end','end start']})
}
})()
