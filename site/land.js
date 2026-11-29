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
