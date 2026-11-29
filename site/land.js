(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
// V cells, same geometry and tones as the logo
const CELLS=[[0,0,.55],[4.286,0,.55],[21.429,0,.55],[25.714,0,.55],[4.286,6,.7],[8.571,6,.7],[17.143,6,.7],[21.429,6,.7],[8.571,12,.85],[12.857,12,.85],[17.143,12,.85],[12.857,18,1]];
const CW=4.326,CH=6.04;
const BL=[[7,1,0,'Write down the plan'],[8.5,1.5,1,'Draft the report'],[9,1,0,'Call the plumber'],[10.5,2,2,'Read chapter 4'],[11,1,0,'Reply to emails'],[12,1,1,'Lunch, no screens'],[13,1.5,0,'Problem set'],[14,1,2,'Pay the invoice'],[15,1.5,1,'Gym session'],[16,1,0,'Plan tomorrow'],[17,1,2,'Cook dinner'],[18,1,1,"Write today's note"]];
const H0=6.5,H1=19.5,mac=/Mac/i.test(navigator.platform||navigator.userAgent)&&!/iPhone|iPad/.test(navigator.userAgent);
const st=$('#stage'),fg=$('#fg'),cnt=$('#cnt'),msg=$('#msg'),rst=$('#rst');
const bs=BL.map((b,i)=>{const e=document.createElement('button');e.type='button';e.className='blk';e.innerHTML='<span>'+b[3]+'</span><i></i>';e.setAttribute('aria-pressed','false');st.appendChild(e);e.onclick=()=>toggle(i);return e});
for(let h=7;h<=19;h+=2){const t=document.createElement('div');t.className='tick';t.dataset.h=h;t.textContent=String(h).padStart(2,'0')+':00';st.appendChild(t)}
let done=new Set(),vmode=false;
function layout(){
  const W=st.clientWidth,H=st.clientHeight,top=22,lane=Math.min(70,(H-top-16)/3.4),gap=Math.min(26,(H-top-3*lane)/2.5);
  $$('.tick').forEach(t=>{t.style.left=((+t.dataset.h-H0)/(H1-H0)*W)+'px';t.style.opacity=vmode?0:1;t.style.transition='opacity .5s'});
  const s=Math.min((H-8)/24,(W-20)/30),ox=(W-30*s)/2,oy=(H-24*s)/2;
  bs.forEach((e,i)=>{const b=BL[i],c=CELLS[i];
    if(vmode){e.style.transform=`translate(${ox+c[0]*s}px,${oy+c[1]*s}px)`;e.style.width=CW*s+0.6+'px';e.style.height=CH*s+0.6+'px';e.style.opacity=c[2]}
    else{const x=(b[0]-H0)/(H1-H0)*W+2,w=b[1]/(H1-H0)*W-4;e.style.transform=`translate(${x}px,${top+b[2]*(lane+gap)}px)`;e.style.width=w+'px';e.style.height=lane+'px';e.style.opacity=done.has(i)?CELLS[i][2]:1}
  });
}
function paint(){
  bs.forEach((e,i)=>{const on=done.has(i);e.classList.toggle('on',on);e.setAttribute('aria-pressed',on)});
  const n=done.size;fg.style.strokeDashoffset=138.2*(1-n/12);cnt.textContent=n+' of 12';
  msg.textContent=n===12?'Day done. That is the Voxel mark, one cell per thing you got through.':n?'Keep going.':'Click a block to finish it. Finish them all.';
  rst.classList.toggle('show',n>0);
}
function toggle(i){if(vmode)return;done.has(i)?done.delete(i):done.add(i);paint();layout();if(done.size===12)setTimeout(()=>{vmode=true;st.classList.add('v');layout()},650)}
rst.onclick=()=>{vmode=false;st.classList.remove('v');done.clear();paint();layout()};
addEventListener('resize',layout);layout();paint();
if(!matchMedia('(prefers-reduced-motion:reduce)').matches)[0,1,3].forEach((k,j)=>setTimeout(()=>{if(!vmode&&done.size<3&&!done.has(k)&&!touched){done.add(k);paint();layout()}},1100+j*450));
let touched=false;st.addEventListener('pointerdown',()=>touched=true);
// downloads
$$('[data-dl]').forEach(a=>{const w=a.dataset.dl==='auto';if(mac&&w){a.dataset.dl='other'}});
if(mac){const d=$('.dls');d.insertBefore(d.children[1],d.children[0]);d.children[0].classList.remove('ghost');d.children[1].classList.add('ghost');$$('.files .f').reverse().forEach(f=>f.parentNode.prepend(f))}
$$('.files .f')[0]?.classList.add('pick');
// clock follows the chapter in view
const ck=$('#ck'),cl=$('#cl'),io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){ck.textContent=e.target.dataset.t;cl.textContent=e.target.dataset.l}}),{rootMargin:'-45% 0px -45% 0px'});
$$('.ch').forEach(c=>io.observe(c));
const hero=$('.hero');new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){ck.textContent='07:40';cl.textContent='Capture'}}),{threshold:.5}).observe(hero);
// reveal
const rv=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');rv.unobserve(e.target)}}),{threshold:.15});$$('.rv').forEach(e=>rv.observe(e));
// compare
const w=$('#wipe'),dk=$('.swap .dk'),bar=$('#bar');w.oninput=()=>{dk.style.clipPath=`inset(0 0 0 ${w.value}%)`;bar.style.left=w.value+'%'};
// no copy / context menu / drag on the page (inputs excepted)
['contextmenu','copy','cut','dragstart','selectstart'].forEach(t=>document.addEventListener(t,e=>{if(e.target.closest&&e.target.closest('input,textarea'))return;e.preventDefault()}));
})();
// scroll-linked drift (transform only, rAF throttled, off for reduced motion)
(()=>{if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
const items=[...document.querySelectorAll('.ch')].map(c=>({c,n:c.querySelector('.num'),s:c.querySelector('.shot'),d:c.classList.contains('c2')||c.classList.contains('c4')?-1:1}));
let tk=false;const run=()=>{tk=false;const vh=innerHeight;items.forEach(it=>{const r=it.c.getBoundingClientRect();if(r.bottom<-100||r.top>vh+100)return;const p=(r.top+r.height/2-vh/2)/vh;it.n.style.transform=`translateX(${p*it.d*-5}vw)`;it.s.style.transform=`translateY(${p*-34}px)`})};
addEventListener('scroll',()=>{if(!tk){tk=true;requestAnimationFrame(run)}},{passive:true});run()})();
// blocks rise in one by one on load
document.querySelectorAll('.blk').forEach((b,i)=>{b.animate([{opacity:0,filter:'blur(4px)'},{opacity:1,filter:'blur(0)'}],{duration:700,delay:250+i*60,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'})});

// timeline blocks gather into goal rings (scroll-linked)
(()=>{const br=document.getElementById('bridge'),svg=document.getElementById('bsvg');if(!br||!svg)return;
const NS='http://www.w3.org/2000/svg',mk=(t,a)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);svg.appendChild(e);return e};
const R=[225,175,125,75],F=[.82,.62,.46,.7],CX=500,CY=280;
const rings=R.map((r,k)=>{mk('circle',{cx:CX,cy:CY,r,fill:'none',stroke:'#d8d5cc','stroke-width':26});const c=mk('circle',{cx:CX,cy:CY,r,fill:'none',stroke:['#4F6BFF','#15151a','#7b8fff','#44444a'][k],'stroke-width':26,transform:`rotate(-90 ${CX} ${CY})`,'stroke-dasharray':2*Math.PI*r,'stroke-dashoffset':2*Math.PI*r});return c});
rings.forEach(c=>{c.previousSibling.style.opacity=0});
const BL=[[7,1,0],[8.5,1.5,1],[9,1,0],[10.5,2,2],[11,1,0],[12,1,1],[13,1.5,0],[14,1,2],[15,1.5,1],[16,1,0],[17,1,2],[18,1,1]];
const rs=BL.map((b,i)=>{const x=60+(b[0]-6.5)/13*880,w=b[1]/13*880-6,y=110+b[2]*120,k=i%4,j=Math.floor(i/4),a=(-90+(F[k]*360)*(j+.5)/3.2)*Math.PI/180;
 return{e:mk('rect',{fill:'#15151a'}),x,y,w,h:80,tx:CX+R[k]*Math.cos(a)-13,ty:CY+R[k]*Math.sin(a)-13,tw:26,th:26,k,op:[.55,.7,.85,1][k]}});
const ez=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,L=(a,b,t)=>a+(b-a)*t;
const bg=[...svg.querySelectorAll('circle')].filter((c,i)=>i%2===0);
function draw(){const r=br.getBoundingClientRect(),vh=innerHeight,p=Math.min(1,Math.max(0,-r.top/(r.height-vh)));
 const m=ez(Math.min(1,p/.55)),g=Math.min(1,Math.max(0,(p-.45)/.45));
 rs.forEach(o=>{const e=o.e;e.setAttribute('x',L(o.x,o.tx,m));e.setAttribute('y',L(o.y,o.ty,m));e.setAttribute('width',L(o.w,o.tw,m));e.setAttribute('height',L(o.h,o.th,m));e.setAttribute('rx',L(0,13,m));e.setAttribute('opacity',L(1,.0,Math.max(0,(g-.6)/.4)))});
 rings.forEach((c,k)=>{const len=2*Math.PI*R[k],q=ez(Math.min(1,g));c.setAttribute('stroke-dashoffset',len*(1-F[k]*q));bg[k].style.opacity=Math.min(1,g*2)});
 br.classList.toggle('done',p>.82)}
if(matchMedia('(prefers-reduced-motion:reduce)').matches){const o=rs.length;rs.forEach(x=>x.e.remove());rings.forEach((c,k)=>{c.setAttribute('stroke-dashoffset',2*Math.PI*R[k]*(1-F[k]));bg[k].style.opacity=1});br.classList.add('done');return}
let t=false;addEventListener('scroll',()=>{if(!t){t=true;requestAnimationFrame(()=>{t=false;draw()})}},{passive:true});addEventListener('resize',draw);draw()})();

// stage 1: teleprinter headline, painted statement, cell cursor
(()=>{const rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const h1=document.querySelector('h1');if(h1&&!rm){const words=h1.textContent.trim().split(/\s+/);h1.setAttribute('aria-label',h1.textContent.trim());h1.innerHTML=words.map(w=>'<span class="hw" aria-hidden="true"><i>'+w+'</i></span>').join(' ');h1.style.animation='none';[...h1.querySelectorAll('.hw')].forEach((s,i)=>setTimeout(()=>s.classList.add('on'),200+i*140))}
 const pt=document.getElementById('paint');if(pt&&!rm){const ws=pt.textContent.trim().split(/\s+/);pt.setAttribute('aria-label',pt.textContent.trim());pt.innerHTML=ws.map(w=>'<span class="w" aria-hidden="true">'+w+'</span>').join(' ');const sp=[...pt.querySelectorAll('.w')];let t=false;const run=()=>{t=false;const r=pt.getBoundingClientRect(),vh=innerHeight,p=Math.min(1,Math.max(0,(vh*.85-r.top)/(r.height+vh*.35)));const n=Math.round(p*sp.length*1.05);sp.forEach((s,i)=>s.classList.toggle('on',i<n))};addEventListener('scroll',()=>{if(!t){t=true;requestAnimationFrame(run)}},{passive:true});run()}
 const cur=document.getElementById('cur');if(cur&&!rm&&matchMedia('(pointer:fine)').matches){const lab=cur.firstElementChild;let x=-50,y=-50,tx=x,ty=y,on=false;
  addEventListener('pointermove',e=>{tx=e.clientX;ty=e.clientY;if(!on){on=true;x=tx;y=ty;document.body.classList.add('hc')}});document.addEventListener('mouseleave',()=>{on=false;document.body.classList.remove('hc')});
  const L=(sel,txt)=>document.addEventListener('pointerover',e=>{const t=e.target.closest(sel);if(t){cur.classList.add('big');lab.textContent=txt}else if(!e.target.closest('a,button,.blk,.swap,.f,.cell,input')){cur.classList.remove('big');lab.textContent=''}});
  document.addEventListener('pointerover',e=>{const t=e.target.closest('[data-dl],.dl');const b=e.target.closest('.blk');const s=e.target.closest('.swap');const f=e.target.closest('.f');const a=e.target.closest('a');const r=e.target.closest('#rst');
   const z=e.target.closest('.shot img');const txt=z?'Open':s?'Drag':b?(b.classList.contains('on')?'Undo':'Tick'):(t||f)?'Get':r?'Reset':a?'Go':'';if(txt){cur.classList.add('big');lab.textContent=txt}else{cur.classList.remove('big');lab.textContent=''}});
  const tick=()=>{x+=(tx-x)*.22;y+=(ty-y)*.22;cur.style.transform=`translate(${x}px,${y}px)`;requestAnimationFrame(tick)};tick()}
})();

// stage 2: mid row, footer V from cells, lightbox
(function(){
 const rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const mr=document.querySelector('.midrow');if(mr){for(let i=0;i<24;i++)mr.appendChild(document.createElement('i'));
  const cs=[...mr.children];const io=new IntersectionObserver(es=>{if(es[0].isIntersecting){io.disconnect();let n=0;const t=setInterval(()=>{if(n<cs.length)cs[n].classList.add('on');if(n>=3&&cs[n-3])cs[n-3].classList.remove('on');n++;if(n>cs.length+3){clearInterval(t);cs.forEach(c=>c.classList.add('on'))}},rm?0:45)}},{threshold:.6});io.observe(mr)}
 const fv=document.getElementById('fv');if(fv){const rows=[[0,1,5,6],[1,2,4,5],[2,3,4],[3]],tone=[.55,.7,.85,1];
  rows.forEach((cs,r)=>{for(let c=0;c<7;c++){const i=document.createElement('i');if(!cs.includes(c))i.className='e';else{i.style.setProperty('--o',tone[r]);i.style.transitionDelay=rm?'0s':((r*.14)+(Math.abs(c-3)*.03))+'s';if(r===3)i.className='b'}fv.appendChild(i)}});
  new IntersectionObserver((es,o)=>{if(es[0].isIntersecting){fv.classList.add('on');o.disconnect()}},{threshold:.4}).observe(fv)}
 const lb=document.getElementById('lb2');if(lb){const im=lb.firstElementChild;
  document.addEventListener('click',e=>{const s=e.target.closest('.shot img');if(s){im.src=s.src;im.alt=s.alt;lb.classList.add('on')}else if(lb.classList.contains('on'))lb.classList.remove('on')});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')lb.classList.remove('on')})}
})();
