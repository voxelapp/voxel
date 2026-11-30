['contextmenu','copy','cut','dragstart','selectstart'].forEach(t=>document.addEventListener(t,e=>{if(e.target.closest&&e.target.closest('input,textarea'))return;e.preventDefault()}));
(()=>{
const $=(q,c=document)=>[...c.querySelectorAll(q)],rm=matchMedia('(prefers-reduced-motion: reduce)').matches,mob=()=>matchMedia('(max-width:860px)').matches
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const typeInto=async(el,speed=38,tok)=>{const t=el.dataset.t;el.textContent='';for(let i=1;i<=t.length;i++){if(tok&&tok.v)return;el.textContent=t.slice(0,i);await wait(speed)}}
const nav=document.querySelector('.top')
// downloads from the latest release
fetch('https://api.github.com/repos/voxelapp/voxel/releases/latest').then(r=>r.ok?r.json():null).then(j=>{if(!j)return;const a=j.assets||[],v=(j.tag_name||'').replace(/^v/,'')
 const set=(k,re,extra)=>{const x=a.find(y=>re.test(y.name));if(!x)return;$('[data-dl='+k+']').forEach(e=>{e.href=x.browser_download_url;const s=e.querySelector('small');if(s)s.textContent='Version '+v+(extra?' · '+extra:'')+' · '+(x.size/1048576).toFixed(1)+' MB'})}
 set('win',/setup\.exe$/);set('mac',/\.dmg$/,'universal');set('linux',/\.AppImage$/,'AppImage')
 if(!a.some(y=>/\.dmg$/.test(y.name)))fetch('https://api.github.com/repos/voxelapp/voxel/releases?per_page=20').then(r=>r.ok?r.json():[]).then(L=>{const r=L.find(x=>(x.assets||[]).some(y=>/\.dmg$/.test(y.name)));if(!r)return;const x=r.assets.find(y=>/\.dmg$/.test(y.name));$('[data-dl=mac]').forEach(e=>{e.href=x.browser_download_url;const s=e.querySelector('small');if(s)s.textContent='Version '+r.tag_name.replace(/^v/,'')+' · universal · '+(x.size/1048576).toFixed(1)+' MB'})}).catch(()=>{})}).catch(()=>{})
// static final states for reduced motion
if(rm){$('.tp,.tp2').forEach(e=>e.textContent=e.dataset.t);$('.chk li').forEach(l=>l.classList.add('ok'));$('mark.y').forEach(m=>m.classList.add('on'));$('.scene').forEach(s=>s.classList.add('go'));$('.cur').forEach(c=>c.style.display='none');return}
// scribbles + reveals
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.2,rootMargin:'0px 0px -6% 0px'})
$('.rv').forEach((e,i)=>io.observe(e));$('.trio').forEach(t=>$('article',t).forEach((a,i)=>a.style.setProperty('--d',i)))
// hero loop
const hs=document.getElementById('hero-stage');let hv=false,htok={v:0}
const heroRun=async()=>{if(!hs.querySelector('.doc'))return;const tok=htok={v:0};const q=s=>hs.querySelector(s),doc=q('.doc'),cu=q('.c1');
 const to=(el,dx=14,dy=16)=>{const d=doc.getBoundingClientRect(),r=el.getBoundingClientRect(),rest=cu.offsetLeft,rt=cu.offsetTop;cu.style.transform=`translate(${r.left-d.left+dx-rest}px,${r.top-d.top+dy-rt}px)`}
 while(!tok.v){ $('.chk li',hs).forEach(l=>l.classList.remove('ok'));q('mark.y').classList.remove('on');q('.tp').textContent='';cu.style.transform=''
  await wait(500);if(tok.v)return;await typeInto(q('.tp'),34,tok);if(tok.v)return
  await wait(500);to(q('mark.y'),4,18);await wait(1300);if(tok.v)return;q('mark.y').classList.add('on');await wait(800)
  for(const l of $('.chk li',hs)){if(tok.v)return;to(l.querySelector('i'),6,10);await wait(1300);if(tok.v)return;l.classList.add('ok');await wait(700)}
  if(tok.v)return;cu.style.transform='';await wait(4200)}}
const fvEl=document.getElementById('hero-film')
if(fvEl){let fvOn=null,fvT=0
 // the film plays only while on screen; off screen the video layer is removed so no stale frame can ever paint elsewhere
 const fvChk=()=>{fvT=0;const r=hs.getBoundingClientRect(),on=r.bottom>-120&&r.top<innerHeight+120&&document.visibilityState==='visible';if(on===fvOn)return;fvOn=on;if(on){fvEl.style.visibility='';fvEl.play().catch(()=>{})}else{fvEl.pause();fvEl.style.visibility='hidden'}}
 const fvQ=()=>{if(!fvT)fvT=requestAnimationFrame(fvChk)}
 addEventListener('scroll',fvQ,{passive:true});addEventListener('resize',fvQ);addEventListener('pageshow',fvQ);document.addEventListener('visibilitychange',fvQ);addEventListener('hashchange',fvQ);fvChk()
}else new IntersectionObserver(es=>{const on=es[0].isIntersecting;if(on&&!hv){hv=true;heroRun()}else if(!on&&hv){hv=false;htok.v=1}},{threshold:.15}).observe(hs)
// scenes
const scenes=$('.scene[data-i]'),caps=$('.cap'),dn=$('.dotsnav i');let cur=-1,stok={v:0}
const activate=async i=>{if(i===cur)return;cur=i;stok.v=1;const tok=stok={v:0}
 scenes.forEach((s,k)=>{s.classList.toggle('on',k===i);if(k!==i)s.classList.remove('go')});caps.forEach((c,k)=>c.classList.toggle('on',k===i));dn.forEach((d,k)=>d.classList.toggle('on',k===i))
 const s=scenes[i];$('.tp2',s).forEach(e=>e.textContent='');await wait(450);if(tok.v)return
 const t=$('.tp2',s)[0];if(i===0){await typeInto(t,60,tok);if(tok.v)return;s.classList.add('go')}
 else if(i===1){await typeInto(t,45,tok);if(tok.v)return;s.classList.add('go')}
 else if(i===4){await typeInto(t,200,tok);if(tok.v)return;s.classList.add('go')}
 else s.classList.add('go')}
const show=document.getElementById('show')
const prog=()=>{const r=show.getBoundingClientRect(),h=r.height-innerHeight;return Math.min(.999,Math.max(0,-r.top/h))}
// mobile: each scene plays when it scrolls into view
const mio=new IntersectionObserver(es=>es.forEach(async e=>{if(!e.isIntersecting||!mob()||e.target.dataset.done)return;e.target.dataset.done=1;const s=e.target,i=+s.dataset.i;s.classList.add('on');const t=$('.tp2',s)[0];if(t){await typeInto(t,i===4?200:55)}s.classList.add('go')}),{threshold:.5});scenes.forEach(s=>mio.observe(s))
let tk=false
const upd=()=>{tk=false;nav.classList.toggle('sc',scrollY>8)
 if(!mob()){const r=show.getBoundingClientRect();if(r.top<innerHeight&&r.bottom>0){const i=Math.min(4,Math.floor(prog()*5));activate(i)}}
 // sticker parallax
 const y=scrollY;$('.sticker').forEach((e,k)=>e.style.translate='0 '+(((y*(k%2?.04:-.04))%40)).toFixed(1)+'px')}
addEventListener('scroll',()=>{if(!tk){tk=true;requestAnimationFrame(upd)}},{passive:true});addEventListener('resize',upd);upd()
// number counters, timer
const cio=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;cio.unobserve(e.target);const n=+e.target.dataset.n,t0=performance.now();const f=t=>{const p=Math.min(1,(t-t0)/1200);e.target.textContent=Math.round(n*(.3+.7*p)+ (1-p)*n*.0);if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)}),{threshold:.6});$('.num').forEach(n=>cio.observe(n))
const tt=document.querySelector('.timer .tt');if(tt){let s=25*60;const tm=setInterval(()=>{if(!document.body.contains(tt))return;const r=tt.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;s=s>0?s-1:25*60;tt.textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');document.querySelector('.timer .tf').style.strokeDashoffset=(1-s/(25*60)).toFixed(3)},1000)}
// magnetic buttons
if(matchMedia('(hover:hover)').matches)$('.mag').forEach(b=>{b.addEventListener('pointermove',e=>{const r=b.getBoundingClientRect();b.style.transform=`translate(${((e.clientX-r.left)/r.width-.5)*10}px,${((e.clientY-r.top)/r.height-.5)*8-2}px)`});b.addEventListener('pointerleave',()=>b.style.transform='')})
})();
