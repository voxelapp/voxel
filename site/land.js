(()=>{
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches,NS='http://www.w3.org/2000/svg';
const $=s=>document.querySelector(s);
const el=(n,a,p)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);p&&p.appendChild(e);return e};
// rings
function rings(svg,goals,size,animate){
 const c=size/2,sw=size*.058,gap=sw+size*.02,r0=c-sw/2-2;svg.innerHTML='';
 const defs=el('defs',{},svg);
 goals.forEach((g,i)=>{const r=r0-i*gap,C=2*Math.PI*r,grp=el('g',{transform:`rotate(-90 ${c} ${c})`,'data-i':i,style:'cursor:pointer'},svg);
  const lg=el('linearGradient',{id:'lg'+svg.id+i,x1:0,y1:0,x2:1,y2:1},defs);el('stop',{offset:0,'stop-color':g.c},lg);el('stop',{offset:1,'stop-color':g.c,'stop-opacity':.6},lg);
  el('circle',{cx:c,cy:c,r,fill:'none',stroke:'#ebe8e0','stroke-width':sw},grp);
  const L=Math.min(C,C*(g.f+(g.l||0)));
  if(g.l){const a=el('circle',{cx:c,cy:c,r,fill:'none',stroke:g.c,'stroke-opacity':.25,'stroke-width':sw,'stroke-linecap':'round','stroke-dasharray':`${L} ${C}`},grp);an(a,L,C,i)}
  if(g.f>0){const a=el('circle',{cx:c,cy:c,r,fill:'none',stroke:`url(#lg${svg.id}${i})`,'stroke-width':sw,'stroke-linecap':'round','stroke-dasharray':`${Math.max(.1,C*g.f)} ${C}`},grp);an(a,C*g.f,C,i)}
  el('circle',{cx:c,cy:c,r,fill:'none',stroke:'transparent','stroke-width':sw+6},grp)});
 function an(e,len,C,i){if(RM||!animate)return;e.animate([{strokeDasharray:`0.1 ${C}`},{strokeDasharray:`${len} ${C}`}],{duration:1100,delay:i*90,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'})}
 const tot=goals.reduce((a,g)=>a+g.f*g.w,0)/goals.reduce((a,g)=>a+g.w,0);
 const t=el('text',{x:c,y:c+size*.03,'text-anchor':'middle','font-family':'Inter Tight','font-weight':650,'font-size':size*.2,fill:'#17161a','letter-spacing':-size*.008},svg);t.textContent=Math.round(tot*100);
 const p=el('tspan',{'font-size':size*.09,fill:'#8c8a90'},t);p.textContent='%';
 const u=el('text',{x:c,y:c+size*.12,'text-anchor':'middle','font-family':'Inter','font-size':size*.034,fill:'#8c8a90'},svg);u.textContent='confident'}
const COL=['#4F6BFF','#8a78d4','#3a9d8d','#dc7d5a'];
const toy=$('#toy'),hg=[{c:COL[0],f:.62,w:1},{c:COL[1],f:.38,w:1},{c:COL[2],f:.78,w:1},{c:COL[3],f:.2,w:1}];
function drawToy(a){rings(toy,hg,420,a)}drawToy(true);
toy.addEventListener('click',e=>{const g=e.target.closest('g[data-i]');if(!g)return;const o=hg[+g.dataset.i];o.f=o.f>=.95?.08:Math.min(1,o.f+.14);drawToy(false);
 const gg=toy.querySelectorAll('g[data-i]')[+g.dataset.i];if(!RM)gg.animate([{opacity:.6},{opacity:1}],{duration:260})});
// demo
const G=[{n:'Design',c:COL[1],items:['Type scale','Spacing tokens','Icon set','Dark theme']},{n:'Launch',c:COL[0],items:['Pricing page','Release notes','Press list','Demo video','Support docs']},{n:'Research',c:COL[2],items:['Interview script','Five interviews','Synthesis']}];
const st=G.map(g=>g.items.map((_,i)=>i<1?2:0));st[1][0]=2;st[1][1]=1;st[2][0]=2;st[0][1]=1;
const lists=$('#lists'),demo=$('#demo');
function render(){rings(demo,G.map((g,i)=>({c:g.c,f:st[i].filter(v=>v==2).length/g.items.length,l:st[i].filter(v=>v==1).length/g.items.length,w:g.items.length})),360,false);
 G.forEach((g,i)=>{const tx=document.getElementById('cnt'+i);if(tx)tx.textContent=st[i].filter(v=>v==2).length+'/'+g.items.length})}
G.forEach((g,gi)=>{const d=document.createElement('div');d.className='g';d.innerHTML=`<h3><i style="background:${g.c}"></i>${g.n}<span id="cnt${gi}" style="margin-left:auto;color:#8c8a90;font-weight:400"></span></h3>`;
 g.items.forEach((it,ii)=>{const b=document.createElement('button');b.type='button';const v=st[gi][ii];b.className='s'+v;b.innerHTML=`<i class="dot s${v}" style="--c:${g.c}"></i><span>${it}</span>`;
  b.onclick=()=>{st[gi][ii]=(st[gi][ii]+1)%3;b.className='s'+st[gi][ii];b.querySelector('.dot').className='dot s'+st[gi][ii];render()};d.appendChild(b)});lists.appendChild(d)});
render();
// reveal
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('on');io.unobserve(e.target)}}),{threshold:.15});
document.querySelectorAll('.ch-t,.shot,.try-h,.try-b,.why-c,.why-s,.get h2,.files').forEach(e=>{e.classList.add('rv');io.observe(e)});
// rail clock
const chs=[...document.querySelectorAll('.ch')],hh=$('#hh'),mm=$('#mm'),lab=$('#lab'),mark=$('#mark'),ruler=$('.ruler');
let target=7*60+40,cur=target;
const mins=chs.map(c=>{const [h,m]=c.dataset.t.split(':').map(Number);return h*60+m});
function tick(){const y=innerHeight*.5;let i=0;chs.forEach((c,k)=>{if(c.getBoundingClientRect().top<y)i=k});
 const r=chs[i].getBoundingClientRect(),nx=chs[i+1],p=nx?Math.min(1,Math.max(0,(y-r.top)/(nx.getBoundingClientRect().top-r.top))):0;
 target=nx?mins[i]+(mins[i+1]-mins[i])*p:mins[i];if(scrollY<innerHeight*.6){target=7*60+40}
 lab.textContent=scrollY<innerHeight*.6?'Morning':chs[i].dataset.l;
 const f=chs.length>1?(i+p)/(chs.length-1):0;mark.style.top=(f*(ruler.clientHeight-9))+'px'}
function loop(){cur+=(target-cur)*(RM?1:.12);const v=Math.round(cur);hh.textContent=String(Math.floor(v/60)).padStart(2,'0');mm.textContent=String(v%60).padStart(2,'0');requestAnimationFrame(loop)}
addEventListener('scroll',tick,{passive:true});tick();loop();
// tilt
if(!RM&&matchMedia('(hover:hover)').matches)document.querySelectorAll('.shot').forEach(s=>{s.addEventListener('pointermove',e=>{const r=s.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;s.style.transform=`perspective(1200px) rotateY(${x*5}deg) rotateX(${-y*4}deg)`});s.addEventListener('pointerleave',()=>s.style.transform='')});
// parallax
if(!RM){const sh=[...document.querySelectorAll('.shot img')];addEventListener('scroll',()=>{sh.forEach(i=>{const r=i.getBoundingClientRect(),c=(r.top+r.height/2-innerHeight/2)/innerHeight;i.style.translate=`0 ${(-c*22).toFixed(1)}px`})},{passive:true})}
// wipe
const w=$('#wipe'),dk=document.querySelector('.swap .dk'),sw=document.querySelector('.swap');w.addEventListener('input',()=>{dk.style.clipPath=`inset(0 0 0 ${w.value}%)`;sw.style.setProperty('--x',w.value+'%')});
// downloads
const mac=/Mac/i.test(navigator.platform||navigator.userAgent)&&!/iPhone|iPad/.test(navigator.userAgent);
const a=document.querySelectorAll('.dls .dl');if(mac){a[0].querySelector('span').textContent='Download for Mac';a[0].querySelector('small').textContent='7.5 MB, Apple silicon and Intel';a[1].querySelector('span').textContent='Download for Windows';a[1].querySelector('small').textContent='3.2 MB installer'}
fetch('https://api.github.com/repos/voxelapp/voxel/releases/latest').then(r=>r.json()).then(j=>{const as=j.assets||[];const win=as.find(x=>/setup\.exe$/.test(x.name)),dmg=as.find(x=>/\.dmg$/.test(x.name));
 const map={win,dmg};const isWin=e=>/Windows/.test(e.querySelector('span')?.textContent||e.textContent);
 document.querySelectorAll('.dls .dl').forEach(e=>{const t=isWin(e)?win:dmg;if(t)e.href=t.browser_download_url});
 document.querySelectorAll('.f').forEach(e=>{const t=/exe/.test(e.textContent)?win:dmg;if(t){e.href=t.browser_download_url;e.querySelector('.n').textContent=t.name}})}).catch(()=>{});
})();
['contextmenu','copy','cut','dragstart','selectstart'].forEach(t=>document.addEventListener(t,e=>{if(e.target.closest&&e.target.closest('input,textarea'))return;e.preventDefault()}));
