(()=>{const D=document.getElementById('demo');if(D){const T='Read chapter 4 tomorrow 5pm !p1 #physics',ty=document.getElementById('dtype'),row=document.getElementById('drow'),ck=document.getElementById('dck'),dn=document.getElementById('dn')
const fin=()=>{ty.textContent=T;row.classList.add('on');ck.classList.add('on');dn.textContent='11'}
if(matchMedia('(prefers-reduced-motion:reduce)').matches)fin();else{const o=new IntersectionObserver(es=>{if(!es[0].isIntersecting)return;o.disconnect();let i=0;const t=setInterval(()=>{ty.textContent=T.slice(0,++i);if(i>=T.length){clearInterval(t);setTimeout(()=>{ty.textContent='';row.classList.add('on');setTimeout(()=>{ck.classList.add('on');dn.textContent='11'},700)},350)}},55)},{threshold:.6});o.observe(D)}}})()
;(()=>{const S=document.getElementById('lvs');if(!S)return;const q=i=>document.getElementById(i),pt=q('lvpt'),wait=ms=>new Promise(r=>setTimeout(r,ms))
const at=(id)=>{const r=q(id).querySelector('b').getBoundingClientRect(),s=S.getBoundingClientRect();pt.style.left=(r.left-s.left+r.width/2-4)+'px';pt.style.top=(r.top-s.top+r.height/2-3)+'px'}
const fin=()=>{['lvmk','lc1','lc2','lc3','lt1','lt2','lt3'].forEach(i=>q(i).classList.add('on'));q('lvn').textContent='11';pt.style.display='none'}
if(matchMedia('(prefers-reduced-motion:reduce)').matches){fin();return}
const click=async id=>{at(id);await wait(1300);pt.classList.add('dn');await wait(160);q(id).classList.add('on');await wait(140);pt.classList.remove('dn');await wait(500)}
const run=async()=>{pt.style.opacity=1;const m=q('lvmk');pt.style.left='46%';pt.style.top='47%';await wait(900);m.classList.add('on');await wait(1300)
await click('lc1');await click('lc2');await click('lc3');await click('lt1');await click('lt2');q('lvn').textContent='11';await wait(1200);pt.style.opacity=0}
const o=new IntersectionObserver(e=>{if(e[0].isIntersecting){o.disconnect();run()}},{threshold:.5});o.observe(S)})()
;(()=>{const S=document.getElementById('lvs');if(!S)return;const o=new IntersectionObserver(e=>{if(e[0].isIntersecting){S.classList.add('go');o.disconnect()}},{threshold:.4});o.observe(S)})()
