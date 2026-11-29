(()=>{const D=document.getElementById('demo');if(D){const T='Read chapter 4 tomorrow 5pm !p1 #physics',ty=document.getElementById('dtype'),row=document.getElementById('drow'),ck=document.getElementById('dck'),dn=document.getElementById('dn')
const fin=()=>{ty.textContent=T;row.classList.add('on');ck.classList.add('on');dn.textContent='11'}
if(matchMedia('(prefers-reduced-motion:reduce)').matches)fin();else{const o=new IntersectionObserver(es=>{if(!es[0].isIntersecting)return;o.disconnect();let i=0;const t=setInterval(()=>{ty.textContent=T.slice(0,++i);if(i>=T.length){clearInterval(t);setTimeout(()=>{ty.textContent='';row.classList.add('on');setTimeout(()=>{ck.classList.add('on');dn.textContent='11'},700)},350)}},55)},{threshold:.6});o.observe(D)}}})()
;(()=>{const S=document.getElementById('lvs');if(!S)return;const q=i=>document.getElementById(i),on=(i,d)=>setTimeout(()=>q(i).classList.add('on'),d),pt=q('lvpt')
const fin=()=>{['lvmk','lc1','lc2','lc3','lt1','lt2','lt3'].forEach(i=>q(i).classList.add('on'));q('lvn').textContent='11';pt.style.left='38%';pt.style.top='84%'}
if(matchMedia('(prefers-reduced-motion:reduce)').matches)return fin();
const o=new IntersectionObserver(es=>{if(!es[0].isIntersecting)return;o.disconnect()
on('lvmk',500);setTimeout(()=>{pt.style.left='14%';pt.style.top='76%'},1200);on('lc1',2600);setTimeout(()=>{pt.style.left='16%';pt.style.top='83%'},3000);on('lc2',4000);setTimeout(()=>{pt.style.left='16%';pt.style.top='90%'},4300);on('lc3',5300)
setTimeout(()=>{pt.style.left='80%';pt.style.top='108%'},5900);on('lt1',7000);on('lt2',7600);setTimeout(()=>q('lvn').textContent='11',8200);setTimeout(()=>{pt.style.left='60%';pt.style.top='70%'},9000)},{threshold:.5});o.observe(S)})()
;(()=>{const S=document.getElementById('lvs');if(!S)return;const o=new IntersectionObserver(e=>{if(e[0].isIntersecting){S.classList.add('go');o.disconnect()}},{threshold:.4});o.observe(S)})()
