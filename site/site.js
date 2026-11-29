(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const SUB={bio:"Biology",mat:"Mathematics",phy:"Physics",che:"Chemistry",all:"All subjects"};
const COL={bio:"#6f8fe0",mat:"#4fb3a3",phy:"#9a7fd6",che:"#e0805c"};
// theme
const root=document.documentElement;
root.dataset.theme="dark";
// tasks
const TASKS=[
{t:"Submit problem set 4",s:"phy",tag:"homework",due:"Yesterday",red:1},
{t:"Flashcards: periodic trends",s:"che",tag:"cards",due:"Today"},
{t:"Finish lab report draft",s:"bio",tag:"lab",due:"Today"},
{t:"Solve 20 rotation problems",s:"phy",tag:"practice",due:"Today"},
{t:"Revise integration by parts",s:"mat",tag:"revision",due:"Tomorrow"},
{t:"Read chapter 7: cell division",s:"bio",tag:"reading",due:"Mon"}];
let cur="all";
function taskLi(k,i,mini){return `<li data-s="${k.s}" data-i="${i}"><span class="cb" role="checkbox" aria-checked="false" tabindex="0"></span><span class="tt">${k.t}${mini?"":`<small>${k.tag}</small>`}</span>${mini?"":`<span class="due${k.red?" red":""}">${k.due}</span>`}</li>`}
$$("[data-list=home]").forEach(u=>u.innerHTML=TASKS.slice(0,4).map((k,i)=>taskLi(k,i)).join(""));
$$("[data-list=tasks]").forEach(u=>u.innerHTML=TASKS.map((k,i)=>taskLi(k,i)).join(""));
const fl=$("#filterList");fl.innerHTML=TASKS.slice(0,5).map((k,i)=>taskLi(k,i,1)).join("");
const done=new Set();
function refresh(){
 $$(".tl li").forEach(li=>{const i=+li.dataset.i;li.classList.toggle("done",done.has(i));li.classList.toggle("hide",li.closest("#filterList")?(fcur!=="all"&&li.dataset.s!==fcur):(cur!=="all"&&li.dataset.s!==cur));li.querySelector(".cb").setAttribute("aria-checked",done.has(i))});
 const open=TASKS.filter((k,i)=>!done.has(i)&&(cur==="all"||k.s===cur)).length;
 $("#openCount").textContent=open;$("#taskN").textContent=TASKS.length-done.size;
}
let fcur="all";
document.addEventListener("click",e=>{const cb=e.target.closest(".cb");if(!cb)return;const i=+cb.closest("li").dataset.i;done.has(i)?done.delete(i):done.add(i);refresh()});
// panes + subjects
$$("#wnav button").forEach(b=>b.onclick=()=>{$$("#wnav button").forEach(x=>x.classList.toggle("on",x===b));$$(".pane").forEach(p=>p.classList.toggle("on",p.dataset.pane===b.dataset.p))});
function setSub(s){cur=s;$$("#subs button").forEach(x=>x.classList.toggle("on",x.dataset.s===s));$$("#chiprow .ch").forEach(x=>x.classList.toggle("on",x.dataset.s===s));$$(".subname").forEach(n=>n.textContent=SUB[s]);$$(".sc").forEach(c=>c.classList.toggle("hide",s!=="all"&&c.dataset.s!==s));refresh()}
$$("#subs button,#chiprow .ch").forEach(b=>b.onclick=()=>setSub(b.dataset.s));
// syllabus
const SYL=[
{s:"phy",n:"Physics course outline",g:[["Mechanics",[["Kinematics",2],["Dynamics",1],["Rotational motion",2],["Gravitation",0]]],["Waves and optics",[["SHM",1],["Wave properties",2],["Optics",0]]]]},
{s:"bio",n:"Biology unit plan",g:[["Cell biology",[["Cell structure",2],["Membrane transport",1],["Cell division",0]]],["Genetics",[["Inheritance",1],["DNA replication",0],["Gene expression",0]]]]},
{s:"mat",n:"Mathematics: calculus",g:[["Differentiation",[["Limits",2],["Chain rule",2],["Implicit functions",1]]],["Integration",[["Substitution",1],["By parts",0],["Areas under curves",0]]]]},
{s:"che",n:"Chemistry course outline",g:[["Physical",[["Moles",2],["Equilibrium",1],["Kinetics",0]]],["Organic",[["Alkanes",2],["Alkenes",0],["Reaction types",0]]]]}];
const chev='<svg class="i" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>';
function sylHTML(mini){return SYL.slice(0,mini?1:9).map((c,ci)=>`<section class="sc" data-s="${c.s}" data-c="${ci}"><div class="sc-h"><div><h4>${c.n}</h4><small class="cnt"></small></div><span class="pct"></span></div><div class="prog"><i class="a"></i><i class="b"></i></div>${c.g.slice(0,mini?1:9).map((g,gi)=>`<div class="grp"><div class="gh">${chev}${g[0]}<span class="gc"></span></div>${g[1].map((t,ti)=>`<div class="tp s${t[1]}" data-g="${gi}" data-t="${ti}"><button class="dot" data-st="${t[1]}" aria-label="Topic status: ${t[0]}"></button><span>${t[0]}</span></div>`).join("")}<div class="add">+ Add topic</div></div>`).join("")}</section>`).join("")}
$("#syl").innerHTML=sylHTML(0);
function sylUpdate(){$$(".sc[data-c]").forEach(sc=>{const all=$$(".dot",sc),c=all.filter(d=>d.dataset.st==="2").length,l=all.filter(d=>d.dataset.st==="1").length,n=all.length;
 sc.querySelector(".pct").textContent=Math.round(c/n*100)+"%";sc.querySelector(".cnt").textContent=`${c} of ${n} confident · ${l} in progress`;
 sc.querySelector(".prog .a").style.width=c/n*100+"%";sc.querySelector(".prog .b").style.width=l/n*100+"%";
 $$(".grp",sc).forEach(g=>{const d=$$(".dot",g);g.querySelector(".gc").textContent=d.filter(x=>x.dataset.st==="2").length+"/"+d.length})});
 $$(".pc").forEach(p=>{const sc=$(`.sc[data-s=${p.dataset.sub}]`);if(sc)p.textContent=sc.querySelector(".pct").textContent})}
document.addEventListener("click",e=>{const d=e.target.closest(".dot");if(!d)return;const st=(+d.dataset.st+1)%3;d.dataset.st=st;d.closest(".tp").className="tp s"+st;sylUpdate()});
sylUpdate();
// mini syllabus in feature
const ms=$("#miniSyl");ms.innerHTML=`<div class="grp" style="border:0;margin:0;padding:0">${SYL[0].g[0][1].map(t=>`<div class="tp s${t[1]}" style="padding-left:0"><button class="dot" data-st="${t[1]}" aria-label="${t[0]}"></button><span>${t[0]}</span></div>`).join("")}</div>`;
ms.addEventListener("click",e=>{const d=e.target.closest(".dot");if(!d)return;const st=(+d.dataset.st+1)%3;d.dataset.st=st;d.closest(".tp").className="tp s"+st});
// chip demo
$$("#chipDemo .ch").forEach(b=>b.onclick=()=>{fcur=b.dataset.k;$$("#chipDemo .ch").forEach(x=>x.classList.toggle("on",x===b));refresh()});
// calendar
const DAYS=["MON","TUE","WED","THU","FRI","SAT","SUN"];
const EV={0:[["Biology lecture","9:00",COL.bio],["Problem set 4 due","18:00",COL.phy]],1:[["Maths revision","16:00",COL.mat]],2:[["Lab session","10:00",COL.bio],["Flashcards","19:30",COL.che]],3:[["Mock test 5","9:00",COL.phy]],4:[["Chemistry unit test","11:00",COL.che]],5:[["Focus block","8:00",COL.mat],["Weekly review","17:00","#7a8296"]],6:[]};
function wk(el,small){el.innerHTML=DAYS.map((d,i)=>`<div><h5 class="${i===5?"today":""}">${d}${small?"":" "+(23+i)}</h5>${(EV[i]||[]).map(e=>`<div class="ev" style="--c:${e[2]}">${e[0]}<small>${e[1]}</small></div>`).join("")}</div>`).join("")}
wk($("#wk"),0);wk($("#wk2"),1);
// fit each pane to the window so nothing scrolls inside it
{const pn=$(".panes");let busy=0;
function fit(){if(busy)return;busy=1;fit1();fit1();busy=0}
function fit1(){const cur=$(".pane.on");if(!cur)return;cur.style.zoom="";if(innerWidth<=960)return;let z=1;for(let k=0;k<4;k++){const a=pn.clientHeight,n=pn.scrollHeight;if(n<=a)break;z=Math.max(.5,z*(a-2)/n);cur.style.zoom=z.toFixed(3)}}
new MutationObserver(()=>requestAnimationFrame(fit)).observe(pn,{attributes:true,subtree:true,attributeFilter:["class"],childList:true});
new ResizeObserver(()=>fit()).observe(pn);addEventListener("resize",fit);pn.addEventListener("wheel",e=>{pn.scrollTop=0},{passive:true});
if(document.fonts)document.fonts.ready.then(fit);setTimeout(fit,300);window.__fit=fit}
// pomodoro
{const cfg={focus:25,short:5,long:15,rounds:4};let mode="focus",round=1,left=1500,run=false,tm=0,end=0,done=0,base=80;const R=327;
const tot=()=>cfg[mode]*60,lab={focus:"Focusing",short:"Short break",long:"Long break"};
const fmt=n=>{const m=Math.floor(n/60),s=n%60;return String(m).padStart(2,"0")+":"+String(s).padStart(2,"0")};
function draw(){$("#fTime").textContent=fmt(left);$("#ringPg").style.strokeDashoffset=R*(1-left/tot());$("#ringPg").style.stroke=mode==="focus"?"":"var(--ink-3)";
$("#fSub").textContent=run?lab[mode]:left<tot()?"Paused":mode==="focus"?"Ready":lab[mode];$("#fGo").textContent=run?"Pause":left<tot()?"Resume":"Start";
$("#pmDots").innerHTML=Array.from({length:cfg.rounds},(_,i)=>`<i class="${i+1<round||(mode==="long"&&i+1===round)?"on":i+1===round&&mode==="focus"?"cur":""}"></i>`).join("")+`<span>Round ${round} of ${cfg.rounds}</span>`;
document.querySelectorAll("#pomo .pm-modes button").forEach(b=>b.classList.toggle("on",b.dataset.m===mode));
$("#vFocus").textContent=cfg.focus;$("#vShort").textContent=cfg.short;$("#vLong").textContent=cfg.long;$("#pmDone").textContent=done;
const t=base+(mode==="focus"?Math.floor((tot()-left)/60):0);$("#fToday").textContent=Math.floor(t/60)+"h "+String(t%60).padStart(2," ")+"m"}
function stop(){clearInterval(tm);run=false}
function next(nat){stop();if(mode==="focus"){if(nat){done++;base+=cfg.focus}mode=round>=cfg.rounds?"long":"short"}else{round=mode==="long"?1:round+1;mode="focus"}left=tot();draw();if(nat)beep()}
function beep(){try{const c=new AudioContext(),o=c.createOscillator(),g=c.createGain();o.frequency.value=740;g.gain.value=.05;o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+.25)}catch(e){}}
function go(){if(run){left=Math.max(0,Math.round((end-Date.now())/1000));stop();draw();return}run=true;end=Date.now()+left*1000;tm=setInterval(()=>{left=Math.max(0,Math.round((end-Date.now())/1000));draw();if(left<=0)next(true)},250);draw()}
$("#fGo").onclick=go;$("#fSkip").onclick=()=>next(false);
$("#fReset").onclick=()=>{stop();left=tot();draw()};
document.querySelectorAll("#pomo .pm-modes button").forEach(b=>b.onclick=()=>{stop();mode=b.dataset.m;left=tot();draw()});
document.querySelectorAll("#pomo .pm-set button").forEach(b=>b.onclick=()=>{const k=b.dataset.k,d=+b.dataset.d;cfg[k]=Math.min(k==="focus"?90:k==="short"?30:45,Math.max(1,cfg[k]+d));if(!run&&k===mode)left=tot();else if(run&&k===mode)left=Math.min(left,tot());draw()});
draw()}
// heatmap
{let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;const h=$("#heat");let out="";for(let c=0;c<16;c++)for(let rI=0;rI<7;rI++){const idx=c*7+rI;let l=r()>.3?Math.floor(r()*3)+1:0;if(idx>=103)l=3;out+=`<i class="l${l}" style="grid-column:${c+1};grid-row:${rI+1}" title="${l?"Focused":"Rest day"}"></i>`}h.innerHTML=out}
// palette
const CMD=[["Start focus timer","Ctrl F"],["Go to Syllabus","G S"],["Go to Tests","G T"],["New task","Ctrl N"],["Filter: Physics",""],["Open calendar","G C"]];
const pi=$("#palIn"),pl=$("#palList");
function pal(){const q=pi.value.toLowerCase();const m=CMD.filter(c=>c[0].toLowerCase().includes(q));pl.innerHTML=m.map((c,i)=>`<li class="${i===0?"hit":""}">${c[0]}${c[1]?`<kbd>${c[1]}</kbd>`:""}</li>`).join("")||'<li>No match</li>'}
pi.oninput=pal;pal();
// reveal on scroll
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.12});
$$(".sh,.card.f,.pal,.acc,.themes-row,.end h2").forEach(e=>{e.classList.add("rv");io.observe(e)});
// spotlight on cards
$$(".card.f,.sc").forEach(c=>c.addEventListener("pointermove",e=>{const r=c.getBoundingClientRect();c.style.setProperty("--mx",e.clientX-r.left+"px");c.style.setProperty("--my",e.clientY-r.top+"px")}));
refresh();
})();
(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const rm=matchMedia("(prefers-reduced-motion:reduce)").matches;
const story=$("#story"),ww=$("#winwrap"),ht=$("#heroT"),caps=$$(".cap-c"),ticks=$$(".ticks i"),hint=$("#hint"),sats=$$(".sat");
const PANES=["build","syl","tasks","cal","focus","tests"];
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),sm=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t)},lerp=(a,b,t)=>a+(b-a)*t;
let px=0,py=0,tx=0,ty=0,p=0,step=-1,manual=false;
function setStep(i){if(i===step)return;step=i;caps.forEach((c,k)=>c.classList.toggle("on",k===i));ticks.forEach((t,k)=>t.classList.toggle("on",k===i));
 $$("#wnav button").forEach(x=>x.classList.toggle("on",x.dataset.p===PANES[i]));$$(".pane").forEach(pn=>pn.classList.toggle("on",pn.dataset.pane===PANES[i]))}
$$("#wnav button").forEach(b=>b.addEventListener("click",()=>{const i=PANES.indexOf(b.dataset.p);caps.forEach((c,k)=>c.classList.toggle("on",k===i));ticks.forEach((t,k)=>t.classList.toggle("on",k===i));step=i}));
let y0c=0,y0w=0;function y0(){if(y0w!==innerWidth+'x'+innerHeight){y0w=innerWidth+'x'+innerHeight;const hb=ht.offsetTop+ht.offsetHeight,wh=ww.offsetHeight;y0c=hb+36-(innerHeight-wh)/2}return y0c}
function frame(){
 const desk=innerWidth>960&&!rm;
 px+=(tx-px)*.08;py+=(ty-py)*.08;
 if(desk){
  const r=story.getBoundingClientRect(),tot=r.height-innerHeight;p=cl(-r.top/tot);
  const e1=sm(.03,.17,p),out=sm(.02,.09,p),exit=sm(.93,1,p);
  const dx=Math.min(innerWidth*.12,190),vh=innerHeight/100;
  const y=lerp(Math.max(36*vh,y0()),0,e1)-exit*60*vh*.3,rx=lerp(17,0,e1)+py*-5,ry=lerp(-6,0,e1)+px*6,s=lerp(.93,.95,e1)*(1-exit*.06);
  ww.style.transform=`translate3d(${lerp(0,dx,e1)}px,${y}px,0) rotateX(${rx}deg) rotateY(${ry}deg) scale(${s})`;
  ht.style.opacity=1-out;ht.style.transform=`translateY(${-out*90}px) scale(${1-out*.05})`;ht.style.pointerEvents=out>.5?"none":"auto";
  sats.forEach((sa,k)=>{const o=1-sm(.05,.15,p);sa.style.opacity=o;sa.style.transform=`translateZ(${90+k*30}px) translate(${px*(14+k*8)}px,${py*(10+k*6)}px)`});
  hint.style.opacity=1-out;
  const act=cl(Math.floor((p-.19)/(.78/6)),0,5);if(p<.19)caps.forEach(c=>c.classList.remove("on"));else setStep(act);
  if(p<.19){step=-1;if(!manual){$$(".pane").forEach(pn=>pn.classList.toggle("on",pn.dataset.pane==="build"));$$("#wnav button").forEach(x=>x.classList.toggle("on",x.dataset.p==="build"))}}
  caps.forEach(c=>c.style.display="");
  $(".caps").style.opacity=sm(.14,.2,p)*(1-exit);
 }
 // marquee
 const m=$("#marq");if(m&&!rm)m.style.transform=`translateX(${-(scrollY*.35)%1400+0}px)`;
 requestAnimationFrame(frame)
}
addEventListener("pointermove",e=>{tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5;const g=$("#glow")||{style:document.body.style};g.style.setProperty("--gx",e.clientX+"px");g.style.setProperty("--gy",e.clientY+"px")});
const win=$("#win");win.addEventListener("pointermove",e=>{const r=win.getBoundingClientRect();win.style.setProperty("--wx",e.clientX-r.left+"px");win.style.setProperty("--wy",e.clientY-r.top+"px")});
// mini heat
{let s=5;const r=()=>(s=(s*16807)%2147483647)/2147483647;$("#mh").innerHTML=Array.from({length:30},(_,i)=>`<i class="l${i>20?3:r()>.35?1:0}"></i>`).join("")}
// tilt on cards
if(!rm)$$(".card.f").forEach(c=>{c.addEventListener("pointermove",e=>{const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;c.style.transform=`perspective(900px) rotateX(${-y*5}deg) rotateY(${x*6}deg) translateZ(0)`});c.addEventListener("pointerleave",()=>c.style.transform="")});
// headline word reveal
$$(".sh h2,.end h2").forEach(h=>{let i=0;const out=[];h.childNodes.forEach(n=>{const cls=n.nodeType===1?n.className:"";(n.textContent||"").split(" ").filter(Boolean).forEach(w=>{out.push(`<span class="wd" style="display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.2em;margin-bottom:-.2em"><span class="${cls}" style="display:inline-block;transform:translateY(105%);transition:transform .9s cubic-bezier(.2,.8,.2,1) ${(i++)*.05}s">${w}&nbsp;</span></span>`)})});h.innerHTML=out.join("");
 new IntersectionObserver((es,o)=>es.forEach(e=>{if(e.isIntersecting){$$(".wd>span",h).forEach(x=>x.style.transform="none");o.disconnect()}}),{threshold:.3}).observe(h)});
requestAnimationFrame(frame);
})();

(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const NS=["phy","bio","mat","che"],NM={phy:"Physics",bio:"Biology",mat:"Maths",che:"Chemistry"};
const COL={phy:["#b9a4f0","#9a7fd6","#7a60b8"],bio:["#a5bdf2","#6f8fe0","#556fbd"],mat:["#8fdacd","#4fb3a3","#3a8a7d"],che:["#f3b093","#e0805c","#b8603f"]};
const svg=$("#towers"),U=42,OX=235,OY=205,BH=.62,W=1.7;
const P=(x,y,z)=>`${(OX+(x-y)*.866*U).toFixed(1)},${(OY+(x+y)*.5*U-z*U).toFixed(1)}`;
const pos={phy:[0,0.4],bio:[2.7,0.4],mat:[5.4,0.4],che:[8.1,0.4]};
let prev=null,focusSub="all";
function read(){const o={};NS.forEach(k=>{const dots=$$(`.sc[data-s=${k}] .dot`);o[k]={n:dots.length,c:dots.filter(d=>d.dataset.st==="2").length,l:dots.filter(d=>d.dataset.st==="1").length}});return o}
function face(pts,cls,fill,stroke,extra=""){return `<polygon points="${pts.map(p=>P(...p)).join(" ")}" fill="${fill}" stroke="${stroke}" class="${cls}" ${extra}/>`}
function block(x,y,z,k,mode,isNew,delay){
 const [t,l,r]=COL[k],h=BH,w=W;
 const st="var(--bg)";
 if(mode==="g")return `<g class="gb">`+face([[x,y,z],[x+w,y,z],[x+w,y+w,z],[x,y+w,z]],"",'none','var(--ink-3)','stroke-dasharray="3 4" stroke-width="1" opacity=".55"')+face([[x,y+w,z],[x+w,y+w,z],[x+w,y+w,z+h],[x,y+w,z+h]],"",'none','var(--ink-3)','stroke-dasharray="3 4" stroke-width="1" opacity=".35"')+face([[x+w,y,z],[x+w,y+w,z],[x+w,y+w,z+h],[x+w,y,z+h]],"",'none','var(--ink-3)','stroke-dasharray="3 4" stroke-width="1" opacity=".35"')+`</g>`;
 const op=mode==="l"?.55:1,sw='stroke-width="1" stroke-linejoin="round"';
 return `<g class="blk${isNew?" drop":""}" style="--dl:${delay}s" opacity="${op}">`+
  face([[x,y+w,z],[x+w,y+w,z],[x+w,y+w,z+h],[x,y+w,z+h]],"",l,'rgba(0,0,0,.35)',sw)+
  face([[x+w,y,z],[x+w,y+w,z],[x+w,y+w,z+h],[x+w,y,z+h]],"",r,'rgba(0,0,0,.35)',sw)+
  face([[x,y,z+h],[x+w,y,z+h],[x+w,y+w,z+h],[x,y+w,z+h]],"",t,'rgba(0,0,0,.25)',sw)+
  (mode==="l"?face([[x,y,z+h],[x+w,y,z+h],[x+w,y+w,z+h],[x,y+w,z+h]],"","url(#hatch)","none"):"")+`</g>`;
}
function render(){
 const d=read();let out=`<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><line x1="0" y1="0" x2="0" y2="6" stroke="rgba(255,255,255,.45)" stroke-width="2"/></pattern></defs>`;
 // ground plate
 const g=[[-.8,-.5,-.18],[10.6,-.5,-.18],[10.6,2.9,-.18],[-.8,2.9,-.18]];
 out+=`<polygon points="${g.map(p=>P(...p)).join(" ")}" fill="var(--raised)" stroke="var(--hair-2)"/>`;
 for(let i=0;i<=10;i++){const a=-.8+i*1.14;const A=P(a,-.5,-.18).split(","),B=P(a,2.9,-.18).split(",");out+=`<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="var(--hair)"/>`}
 const order=[...NS].sort((a,b)=>pos[a][0]+pos[a][1]-pos[b][0]-pos[b][1]);
 let tot=0,done=0;
 order.forEach(k=>{const [px,py]=pos[k],{n,c,l}=d[k];tot+=n;done+=c;
  const dim=focusSub!=="all"&&focusSub!==k;
  out+=`<g class="tw" data-k="${k}" opacity="${dim?.28:1}">`;
  // base pad
  out+=face([[px-.15,py-.15,0],[px+W+.15,py-.15,0],[px+W+.15,py+W+.15,0],[px-.15,py+W+.15,0]],"","var(--surface)","var(--hair-2)");
  for(let i=0;i<n;i++){const mode=i<c?"s":i<c+l?"l":"g";const isNew=prev&&((mode==="s"&&i>=prev[k].c&&i<c)||(mode==="l"&&prev[k].l<l&&i===c+l-1));out+=block(px,py,i*BH,k,mode,isNew,0)}
  // label
  const lp=P(px+W/2,py+W+.35,0).split(",");
  out+=`<text x="${lp[0]}" y="${+lp[1]+22}" text-anchor="middle" class="tl1">${NM[k].toUpperCase()}</text><text x="${lp[0]}" y="${+lp[1]+38}" text-anchor="middle" class="tl2">${c}/${n}${l?` · ${l} learning`:""}</text>`;
  // hit area
  out+=`<rect x="${P(px,py+W,0).split(",")[0]-50}" y="${P(px,py,n*BH).split(",")[1]-6}" width="${W*U*1.75+10}" height="${n*BH*U+W*U+20}" fill="transparent" class="hit"/>`;
  out+=`</g>`});
 svg.innerHTML=out;$("#bCount").textContent=done;$("#bTotal").textContent=tot;prev=d;
}
svg.addEventListener("click",e=>{const tw=e.target.closest(".tw");if(!tw)return;const k=tw.dataset.k;
 const dots=$$(`.sc[data-s=${k}] .dot`);const next=dots.find(x=>x.dataset.st==="0")||dots.find(x=>x.dataset.st==="1");
 if(next)next.click();else{dots.forEach(x=>{x.dataset.st=0;x.closest(".tp").className="tp s0"});dots[0].click();dots[0].click();dots[0].click();}
});
document.addEventListener("click",e=>{if(e.target.closest(".dot"))setTimeout(render,0)});
// subject filter dims others
document.addEventListener("click",e=>{const b=e.target.closest("#subs button,#chiprow .ch");if(b){focusSub=b.dataset.s;setTimeout(render,0)}});
setTimeout(()=>{prev=null;render()},60);
})();

(function(){const m=document.getElementById("mt");if(!m)return;let uid=0;const S=7;
function vox(kinds){const n=kinds.length,H=n*S+8,id="vh"+(uid++);let g="";
for(let k=0;k<n;k++){const y=(n-1-k)*S,kd=kinds[k],d=`${k*.12}s`;
const T=`14,${y} 22,${y+4} 14,${y+8} 6,${y+4}`,L=`6,${y+4} 14,${y+8} 14,${y+8+S} 6,${y+4+S}`,R=`22,${y+4} 14,${y+8} 14,${y+8+S} 22,${y+4+S}`;
if(kd==="g")g+=`<g style="transition-delay:${d}"><polygon points="${T}" fill="rgba(143,161,255,.08)" stroke="#7f95e8" stroke-width=".7" stroke-dasharray="1.6 1.4"/><polyline points="6,${y+4} 6,${y+4+S} 14,${y+8+S} 22,${y+4+S} 22,${y+4}" fill="none" stroke="#7f95e8" stroke-width=".7" stroke-dasharray="1.6 1.4"/><polyline points="14,${y+8} 14,${y+8+S}" fill="none" stroke="#7f95e8" stroke-width=".7" stroke-dasharray="1.6 1.4"/></g>`;
else{const l=kd==="l";g+=`<g style="transition-delay:${d}"><polygon points="${L}" fill="${l?"#3b4a9a":"#4F6BFF"}"/><polygon points="${R}" fill="${l?"#2a3578":"#3249c4"}"/><polygon points="${T}" fill="${l?"#6c7fd6":"#9db0ff"}"/>${l?`<polygon points="${L} ${T} ${R}" fill="url(#${id})" opacity=".55"/>`:""}<polyline points="6,${y+4} 14,${y+8} 22,${y+4}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width=".6"/><polyline points="14,${y+8} 14,${y+8+S}" fill="none" stroke="rgba(255,255,255,.25)" stroke-width=".5"/><polygon points="${T}" fill="none" stroke="rgba(255,255,255,.4)" stroke-width=".5"/></g>`}}
return `<svg class="vx" viewBox="5 -.5 18 ${H+1}" style="height:${(H+1)/24}em" aria-hidden="true"><defs><pattern id="${id}" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.1" height="3" fill="rgba(255,255,255,.35)"/></pattern></defs>${g}</svg>`}
const ICONS=[vox(["c","g"]),vox(["c","l","g"])];let ci=0;
const words=m.textContent.trim().split(/\s+/);m.innerHTML=words.map(w=>w.startsWith("{c}")?`<span class="vw">${ICONS[ci++%2]}${w.slice(3)}</span>`:`<span>${w}</span>`).join(" ");
const sp=[...m.children];function f(){const r=m.getBoundingClientRect();const p=Math.min(1,Math.max(0,(innerHeight*.85-r.top)/(innerHeight*.55+r.height)));const n=p*sp.length;sp.forEach((s,i)=>{const o=Math.min(1,Math.max(.18,n-i+.4));s.style.opacity=o;const v=s.querySelector(".vx");if(v)v.classList.toggle("in",o>.8)})}addEventListener("scroll",f,{passive:true});f()})();

(function(){const s=document.getElementById("waves");if(!s)return;let o="";const cs=["#4F6BFF","#8b5cf6","#22d3ee"];for(let k=0;k<16;k++){let d="";for(let x=0;x<=2400;x+=40){const y=300+k*9+Math.sin(x/230+k*.35)*60+Math.sin(x/97+k*.2)*18+Math.sin(x/510-k*.1)*70;d+=(x?"L":"M")+x+" "+y.toFixed(1)}o+=`<path d="${d}" stroke="${cs[k%3]}" stroke-opacity="${(.25+k*.03).toFixed(2)}" vector-effect="non-scaling-stroke"/>`}s.innerHTML=o})();
(function(){const cv=document.getElementById("dm");if(!cv)return;const F={"0":"01110 10001 10011 10101 11001 10001 01110","1":"00100 01100 00100 00100 00100 00100 01110","2":"01110 10001 00001 00010 00100 01000 11111","3":"11110 00001 00001 01110 00001 00001 11110","4":"00010 00110 01010 10010 11111 00010 00010","5":"11111 10000 11110 00001 00001 10001 01110","6":"00110 01000 10000 11110 10001 10001 01110","7":"11111 00001 00010 00100 01000 01000 01000","8":"01110 10001 10001 01110 10001 10001 01110","9":"01110 10001 10001 01111 00001 00010 01100","/":"00001 00010 00010 00100 01000 01000 10000"};const x=cv.getContext("2d");let cur="",t0=0;function draw(str,p){x.clearRect(0,0,cv.width,cv.height);const gap=6,r=13;let ox=10;const rows=7;for(const ch of str){const g=F[ch].split(" ");for(let c=0;c<5;c++)for(let rr=0;rr<rows;rr++){const on=g[rr][c]==="1";const cx=ox+c*(r*2+gap)+r,cy=16+rr*(r*2+gap)+r;x.beginPath();x.arc(cx,cy,on?r*(0.55+0.45*p):r*.28,0,7);x.fillStyle=on?`rgba(79,${107+rr*10},255,${.5+.5*p})`:"rgba(160,175,220,.12)";x.fill()}ox+=5*(r*2+gap)+18}}function upd(){const a=document.getElementById("bCount").textContent,b=document.getElementById("bTotal").textContent;const s=(a||"0")+"/"+(b||"0");if(s===cur)return;cur=s;t0=performance.now();(function f(n){const p=Math.min(1,(n-t0)/500);draw(s,p);if(p<1)requestAnimationFrame(f)})(t0)}new MutationObserver(upd).observe(document.getElementById("bCount"),{childList:true,characterData:true,subtree:true});setInterval(upd,800);upd()})();
(function(){const a=document.querySelector(".hero-art");if(!a)return;function f(){const p=Math.min(1,Math.max(0,scrollY/(innerHeight*.55)));a.style.opacity=1-p*.8;a.style.transform="translateY("+(p*-40)+"px) scale("+(1+p*.04)+")"}addEventListener("scroll",f,{passive:true});f()
// downloads: pick the right installer for the visitor's OS from the latest release
(()=>{const mac=/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent)&&!/Windows/.test(navigator.userAgent);
const set=(w,m)=>document.querySelectorAll('[data-dl]').forEach(a=>{const k=a.dataset.dl,isMac=(k==='auto')?mac:(k==='other'?!mac:false);
 if(k==='other'){a.textContent=mac?'Download for Windows':'Download for Mac';}
 if(k==='auto'){a.textContent=a.classList.contains('lg')?(mac?'Download for Mac':'Download for Windows'):'Download'}
 const url=(k==='auto'?mac:!mac)?m:w; if(url)a.href=url});
fetch('https://api.github.com/repos/voxelapp/voxel/releases/latest').then(r=>r.json()).then(j=>{const A=j.assets||[];const f=re=>(A.find(x=>re.test(x.name))||{}).browser_download_url;set(f(/_x64-setup\.exe$/),f(/_universal\.dmg$/))}).catch(()=>set())})();
})();
