(()=>{
const NS="http://www.w3.org/2000/svg";
const K=.866;
function mk(u,ox,oy){
 const P=(x,y,z)=>[(ox+(x-y)*K*u).toFixed(1),(oy+(x+y)*.5*u-z*u).toFixed(1)].join(",");
 const poly=(c,pts)=>`<polygon class="${c}" points="${pts.map(p=>P(...p)).join(" ")}"/>`;
 return{
  P,
  box(x,y,z,w,d,h,o={}){
   return `<g class="bx${o.c?" c":""}" style="--d:${o.d||0}s">`+
    poly("l",[[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]])+
    poly("r",[[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]])+
    poly("t",[[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]])+`</g>`;
  },
  ground(x,y,w,d,z=0){return `<polygon class="ground" points="${[[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]].map(p=>P(...p)).join(" ")}"/>`}
 };
}
function paint(svg,items){ // items: [x,y,z,w,d,h,opts]
 const dp=a=>a[0]+a[3]/2+a[1]+a[4]/2+a[2]+a[5]/2;items.sort((a,b)=>dp(a)-dp(b));
 return items;
}
// seeded rng
function rng(s){return()=>(s=(s*16807)%2147483647)/2147483647}

// ---- hero
const hero=document.getElementById("heroIso");
{
 const g=mk(52,320,170);let s="",items=[];
 const H=[[3,2,1,2],[2,4,3,1],[1,3,5,2],[2,1,2,4]];
 let d=0;
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  const h=H[i][j];
  for(let k=0;k<h;k++){
   const top=(i===1&&j===2&&k===h-1)||(i===2&&j===2&&k===2);
   items.push([i,j,k,1,1,1,{c:top,d:(i+j)*.08+k*.1}]);
  }
 }
 paint(hero,items);
 s+=g.ground(-.7,-.7,5.4,5.4);
 s+=items.map(it=>g.box(...it)).join("");
 s+=`<g class="callouts"><path d="M500 140 L480 100 L632 100" /><circle cx="500" cy="140" r="3"/><text x="632" y="92" text-anchor="end">NEXT UP · ALGEBRA</text>
<path d="M150 360 L90 400 L10 400"/><circle cx="150" cy="360" r="3"/><text x="10" y="392" text-anchor="start">12 TOPICS DONE</text>
<path d="M470 400 L500 440 L632 440"/><circle cx="470" cy="400" r="3"/><text x="632" y="432" text-anchor="end">STREAK · 9 DAYS</text></g>`;
 hero.innerHTML=s;
}
// ---- stack
const stk=document.getElementById("stackIso");
const lay=[];
{
 const g=mk(52,320,300),names=["syllabus","planner","focus","tests"];
 let s="";
 for(let n=3;n>=0;n--){ // bottom layer = tests drawn first
  const z=(3-n)*2.1,inner=[];
  inner.push(g.box(0,0,z,5,5,.5,{d:0}));
  if(n===0){for(let i=0;i<3;i++)for(let j=0;j<3;j++)inner.push(g.box(.5+i*1.5,.5+j*1.5,z+.5,1.1,1.1,(i+j)%3===0?.6:.25,{c:i===1&&j===1}))}
  if(n===1){for(let i=0;i<5;i++)inner.push(g.box(.3+i*.92,.5,z+.5,.7,4,i===2?.7:.3,{c:i===2}))}
  if(n===2){inner.push(g.box(1,1,z+.5,3,3,.45),g.box(1.7,1.7,z+.95,1.6,1.6,.35,{c:true}))}
  if(n===3){for(let i=0;i<6;i++)inner.push(g.box(.4+i*.75,1.2,z+.5,.55,2.6,.3+i*.16,{c:i===5}))}
  s+=`<g class="lay${n===0?" on":""}" data-i="${n}">`+inner.join("")+`</g>`;
 }
 stk.innerHTML=s;
}
const lis=[...document.querySelectorAll(".layers li")],lays=[...stk.querySelectorAll(".lay")],cap=document.getElementById("stackCap");
function setLayer(i){
 lis.forEach((l,k)=>l.classList.toggle("on",k==i));
 lays.forEach(l=>l.classList.toggle("on",l.dataset.i==i));
 cap.textContent=lis[i].querySelector(".mono").textContent;
}
function stackScroll(){
 const mid=innerHeight*.5;let best=0,bd=1e9;
 lis.forEach((l,k)=>{const r=l.getBoundingClientRect(),d=Math.abs(r.top+r.height/2-mid);if(d<bd){bd=d;best=k}});
 setLayer(best);
}
// ---- bars
{
 const svg=document.getElementById("barIso"),g=mk(34,150,170);
 const v=[42,55,48,61,58,66,63,72,70,78,81,90];let items=[];
 v.forEach((m,i)=>items.push([i*1.15,i*.0,0,.85,.85,m/14,{c:i===11,d:i*.07}]));
 // diagonal row: shift along x only; rotate view by placing along x
 svg.innerHTML=g.ground(-.5,-.6,14.4,2)+items.map(it=>g.box(...it)).join("");
}
// ---- tile art
const art={
 syllabus(g){const a=[];for(let i=0;i<4;i++)for(let j=0;j<3;j++){const r=(i*3+j)%5;a.push([i*1.15,j*1.15,0,1,1,r===0?1.1:r===3?.6:.25,{c:i===2&&j===1,d:(i+j)*.05}])}return a},
 week(g){const h=[.5,1.3,.8,1.8,1.1,.4,.3],a=[];h.forEach((x,i)=>a.push([i*1.1,0,0,.9,2.4,x,{c:i===3,d:i*.06}]));return a},
 tests(g){const a=[];[.6,.9,.8,1.3,1.5,2.1].forEach((x,i)=>a.push([i*1.15,0,0,.9,.9,x,{c:i===5,d:i*.07}]));return a},
 streak(g){const r=rng(7),a=[];for(let i=0;i<7;i++)for(let j=0;j<4;j++){const h=r()>.35?.2+r()*.9:.12;a.push([i*.9,j*.9,0,.8,.8,h,{c:i>=5&&j===3,d:(i+j)*.04}])}return a},
 notes(g){const a=[];for(let k=0;k<5;k++)a.push([k*.15,k*.15,k*.5,3.2,2.4,.4,{c:k===4,d:k*.1}]);return a},
 palette(g){return [[0,0,0,4.2,2.6,.5,{}],[.6,.6,.5,3,1.4,.5,{c:true,d:.15}],[.6,2,.5,.6,.5,.3,{d:.3}],[1.5,2,.5,.6,.5,.3,{d:.35}],[2.4,2,.5,.6,.5,.3,{d:.4}]]},
 p1(){const a=[];for(let i=0;i<3;i++)for(let j=0;j<2;j++){const h=1+((i+j*2)%3)*.5;a.push([i*1.1,j*1.1,0,1,1,h,{c:i===2&&j===0,d:(i+j)*.06}])}return a},
 p2(){const a=[];for(let i=0;i<3;i++){const n=2+i;for(let k=0;k<n;k++)a.push([i*1.2,.5,k*.45,1,1,.45,{c:i===2&&k===n-1,d:i*.08+k*.05}])}return a},
 p3(){const a=[];for(let i=0;i<5;i++)a.push([i*.85,0,0,.7,2.2,.3+(i%3)*.4,{c:i===3,d:i*.06}]);return a},
 p4(){return [[0,0,0,2.6,2.6,.3,{}],[.9,.9,.3,.8,.8,.8,{c:true,d:.2}]]}
};
const cfg={syllabus:[20,150,70,4.3,3.5],week:[22,52,138,4,2.4],tests:[24,40,150,6,1],streak:[24,100,110,6.3,3.6],notes:[34,100,150,3.4,2.6],palette:[34,100,150,4.2,2.6],
 p1:[26,30,100,3.4,2.2],p2:[26,40,110,3.6,1.5],p3:[22,34,90,4.3,2.2],p4:[30,60,100,2.6,2.6]};
document.querySelectorAll("svg[data-art]").forEach(svg=>{
 const k=svg.dataset.art,[u,ox,oy]=cfg[k],g=mk(u,ox,oy);
 const items=paint(svg,art[k](g));
 // center roughly: compute bbox via P of corners
 svg.innerHTML=items.map(it=>g.box(...it)).join("");
 const bb=svg.getBBox(),vb=svg.viewBox.baseVal;
 const dx=vb.width/2-(bb.x+bb.width/2),dy=vb.height/2-(bb.y+bb.height/2);
 svg.firstChild&&svg.insertAdjacentHTML("afterbegin",`<g transform="translate(${dx.toFixed(1)} ${dy.toFixed(1)})" id="g${k}"></g>`);
 const grp=svg.querySelector("#g"+k);[...svg.querySelectorAll(":scope>.bx")].forEach(n=>grp.appendChild(n));
});
// reveal
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.25});
document.querySelectorAll("svg").forEach(s=>{s.classList.contains("in")||io.observe(s)});
// scroll lit
const lit=document.getElementById("lit");
lit.innerHTML=lit.textContent.split(" ").map(w=>`<span>${w}</span>`).join(" ");
const ws=[...lit.children];
function litScroll(){
 const r=lit.getBoundingClientRect(),p=Math.min(1,Math.max(0,(innerHeight*.85-r.top)/(r.height+innerHeight*.3)));
 const n=Math.round(p*ws.length);ws.forEach((w,i)=>w.classList.toggle("on",i<n));
}
addEventListener("scroll",()=>{stackScroll();litScroll()},{passive:true});stackScroll();litScroll();
// tabs
const img=document.getElementById("shotImg");
document.querySelectorAll(".tabs button").forEach(b=>b.addEventListener("click",()=>{
 document.querySelectorAll(".tabs button").forEach(x=>x.classList.toggle("on",x===b));
 img.style.opacity=.2;const n=new Image();n.onload=()=>{img.src=n.src;img.style.opacity=1};n.src="img/"+b.dataset.img+".png";
}));
})();

(()=>{const a=document.querySelector(".hero-art svg");if(!a||matchMedia("(prefers-reduced-motion:reduce)").matches)return;
document.querySelector(".hero").addEventListener("pointermove",e=>{const r=a.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;a.style.transform=`translate(${x*14}px,${y*10}px)`});a.style.transition="transform .3s ease-out"})();
